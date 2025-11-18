import {createAsyncThunk} from "@reduxjs/toolkit";
import {RootState} from "@/store.ts";
import {upsertArticles, articlesSelectors} from "./articlesSlice";
import {
    ref,
    get
} from "firebase/database";
import {COLLECTIONS} from "@/constants/dbSchema.ts";
import {database} from "@/lib/firebase.ts";
import Article from "@/types/Article.ts";

// 🔧 Change this to wherever your JSON actually lives
const ARTICLE_IDS_JSON_URL = "/related_articles.json";

type FetchArticlesByIdsResult = {
    articles: Article[];
    lastDateReceived?: number | null;
    reachedEnd?: boolean
};

export const fetchArticlesForTest = createAsyncThunk<
    FetchArticlesByIdsResult,
    void,
    { state: RootState }
>(
    "articles/fetchArticlesByIds",
    async (_, {getState, dispatch}) => {
        // 1) Fetch JSON file that contains your mapping
        // {
        //   "<id1>": ["<related1>", "<related2>"],
        //   "<id2>": ["<related3>"],
        //   ...
        // }
        const response = await fetch(ARTICLE_IDS_JSON_URL);

        if (!response.ok) {
            throw new Error(`Failed to fetch article IDs JSON: ${response.status} ${response.statusText}`);
        }

        const map = await response.json() as Record<string, string[]>;

        // 2) Collect all IDs: keys + values in arrays
        const idsSet = new Set<string>();

        for (const [key, related] of Object.entries(map)) {
            idsSet.add(key);
            if (Array.isArray(related)) {
                for (const rel of related) {
                    idsSet.add(rel);
                }
            }
        }

        const allIds = Array.from(idsSet);

        if (allIds.length === 0) {
            return {articles: []};
        }

        const state = getState();

        const cached: Article[] = [];
        const missingIds: string[] = [];

        // 3) Split into already cached vs missing
        for (const id of allIds) {
            const cachedArticle = articlesSelectors.selectById(state, id);
            if (cachedArticle) {
                cached.push(cachedArticle as Article);
            } else {
                missingIds.push(id);
            }
        }

        // 4) For missing IDs, first get metadata from ARTICLES_GLOBAL
        const metas = await Promise.all(
            missingIds.map(async (id) => {
                const metaSnap = await get(
                    ref(database, `${COLLECTIONS.ARTICLES_GLOBAL}/${id}`)
                );

                if (!metaSnap.exists()) return null;

                const data = metaSnap.val() as any;
                const sourceId = data.source as string;
                const dateReceived = data.dateReceived as number;

                return {id, sourceId, dateReceived};
            })
        );

        const validMetas = metas.filter(
            (m): m is { id: string; sourceId: string; dateReceived: number } => m !== null
        );

        // 5) Load full article documents from /ARTICLES/{sourceId}/{id}
        const fetched = await Promise.all(
            validMetas.map(async ({id, sourceId, dateReceived}) => {
                const fullSnap = await get(
                    ref(database, `${COLLECTIONS.ARTICLES}/${sourceId}/${id}`)
                );

                const full = (fullSnap.exists() ? fullSnap.val() : {}) as Partial<Article>;

                return {id, sourceId, dateReceived, ...(full as any)} as Article;
            })
        );

        // 6) Put fresh ones into the store
        if (fetched.length > 0) {
            dispatch(upsertArticles(fetched));
        }

        // 7) Merge cached + fetched and sort (newest first — change if you want)
        const allArticles = [...cached, ...fetched].sort(
            (a, b) => b.dateReceived - a.dateReceived
        );

        return {articles: allArticles};
    }
);
