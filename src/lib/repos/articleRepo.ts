import {createAsyncThunk} from "@reduxjs/toolkit";
import {RootState} from "@/store.ts";
import {upsertArticle, upsertArticles, articlesSelectors} from "./articlesSlice";
import {ref, get, query, orderByChild, limitToLast, endBefore, Query} from "firebase/database";
import {ARTICLE, COLLECTIONS} from "@/constants/dbSchema.ts";
import {database} from "@/lib/firebase.ts";
import ArticleGlobal from "@/types/ArticleGlobal.ts";
import Article from "@/types/Article.ts";

type LoadArgs = {
    sourceIds: string[];
    lastDateReceived?: number | null;
    limit?: number;
};

export const fetchArticles = createAsyncThunk<
    { articles: Article[]; lastDateReceived: number | null; reachedEnd: boolean },
    LoadArgs,
    { state: RootState }
>(
    "articles/fetchArticles",
    async ({sourceIds, lastDateReceived = null, limit = 20}, {getState, dispatch}) => {
        const aggregated = new Map<string, Article>();
        let cursor = lastDateReceived;
        let reachedEnd = false;
        let nextCursor: number | null = cursor;

        while (aggregated.size === 0 && !reachedEnd) {
            const q: Query =
                cursor !== null
                    ? query(
                        ref(database, COLLECTIONS.ARTICLES_GLOBAL),
                        orderByChild(ARTICLE.DATE_RECEIVED),
                        endBefore(cursor),
                        limitToLast(limit)
                    )
                    : query(
                        ref(database, COLLECTIONS.ARTICLES_GLOBAL),
                        orderByChild(ARTICLE.DATE_RECEIVED),
                        limitToLast(limit)
                    );

            const snap = await get(q);

            if (!snap.exists()) {
                reachedEnd = true;
                break;
            }

            // Build page & find oldest to move the cursor
            const page: Array<ArticleGlobal> = [];
            let oldestInPage: number | null = null;
            let count = 0;

            snap.forEach((child) => {
                count++;

                const id = child.key as string;
                const data = child.val() as any;
                const sourceId = data.source as string;
                const dateReceived = data.dateReceived as number;

                page.push({id, sourceId, dateReceived});

                if (oldestInPage === null || dateReceived < oldestInPage) {
                    oldestInPage = dateReceived;
                }
            });

            if (page.length === 0) {
                reachedEnd = true;
                break;
            }

            // Update cursor to page-older
            nextCursor = oldestInPage!;
            cursor = oldestInPage!;

            // Cache-first hydrate
            const state = getState();

            for (const {id, sourceId, dateReceived} of page) {
                if (!sourceIds.includes(sourceId)) continue;
                if (aggregated.has(id)) continue;

                const cached = articlesSelectors.selectById(state, id);

                if (cached) {
                    aggregated.set(id, cached);
                    continue;
                }

                const fullSnap = await get(ref(database, `${COLLECTIONS.ARTICLES}/${sourceId}/${id}`));

                const full = (fullSnap.exists() ? fullSnap.val() : {}) as Partial<Article>;
                const article: Article = {id, sourceId, dateReceived, ...(full as any)};
                dispatch(upsertArticle(article));
                aggregated.set(id, article);
            }

            // If still nothing from this page and it wasn't full, we've hit the beginning
            if (aggregated.size === 0 && count < limit) {
                reachedEnd = true;
            }
        }

        const list = [...aggregated.values()].sort((a, b) => b.dateReceived - a.dateReceived);

        if (list.length > 0) {
            dispatch(upsertArticles(list));
        }

        return {articles: list, lastDateReceived: nextCursor, reachedEnd};
    }
);
