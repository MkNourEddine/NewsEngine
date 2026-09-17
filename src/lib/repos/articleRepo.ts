import {createAsyncThunk} from "@reduxjs/toolkit";
import {RootState} from "@/store.ts";
import {articlesSelectors, upsertArticles} from "./articlesSlice";
import {
    endBefore,
    get,
    limitToFirst,
    limitToLast,
    orderByChild,
    Query,
    query,
    ref,
    startAt,
} from "firebase/database";
import {ARTICLE, COLLECTIONS} from "@/constants/dbSchema.ts";
import {database} from "@/lib/firebase.ts";
import ArticleGlobal from "@/types/ArticleGlobal.ts";
import {articleContainsKeyword} from "@/lib/utils";
import type Article from "@/types/Article.ts";

type LoadArgs = {
    sourceIds: string[];
    lastDateReceived?: number | null;
    limit?: number; // initial page size
    keyword?: string | string[];
    selectedSourceId?: string | null;
};

// We only dispatch upsertArticles here, so this minimal type is enough.
type AppDispatch = (action: any) => void;

type FetchDirection = "newestFirst" | "oldestFirst";

interface DirectionConfig {
    direction: FetchDirection;
    buildQuery: (cursor: number | null, pageSize: number, sourceId?: string | null) => Query;
    updateBoundary: (currentBoundary: number | null, date: number) => number;
    sort: (a: Article, b: Article) => number;
}

interface PageLoadResult {
    page: ArticleGlobal[];
    boundary: number | null;
    count: number;
    reachedEnd: boolean;
}

/**
 * Build a keyword matcher once and reuse.
 */
function createKeywordMatcher(keyword?: string | string[]) {
    return (a: Article): boolean => {
        if (!keyword || (Array.isArray(keyword) && keyword.length === 0)) return true;

        return Array.isArray(keyword)
            ? keyword.some((k) => articleContainsKeyword(a, k))
            : articleContainsKeyword(a, keyword);
    };
}

/**
 * Direction configs for newest-first and oldest-first pagination.
 */
const newestFirstConfig: DirectionConfig = {
    direction: "newestFirst",
    buildQuery: (cursor, pageSize, sourceId) => {
        const path = sourceId ? `${COLLECTIONS.ARTICLES}/${sourceId}` : COLLECTIONS.ARTICLES_GLOBAL;
        const baseRef = ref(database, path);
        if (cursor !== null) {
            return query(
                baseRef,
                orderByChild(ARTICLE.DATE_RECEIVED),
                endBefore(cursor),
                limitToLast(pageSize),
            );
        }
        return query(
            baseRef,
            orderByChild(ARTICLE.DATE_RECEIVED),
            limitToLast(pageSize),
        );
    },
    // Keep track of the OLDEST item in the page
    updateBoundary: (currentBoundary, date) =>
        currentBoundary === null || date < currentBoundary ? date : currentBoundary,
    sort: (a, b) => b.dateReceived - a.dateReceived, // newest -> oldest
};

const oldestFirstConfig: DirectionConfig = {
    direction: "oldestFirst",
    buildQuery: (cursor, pageSize, sourceId) => {
        const path = sourceId ? `${COLLECTIONS.ARTICLES}/${sourceId}` : COLLECTIONS.ARTICLES_GLOBAL;
        const baseRef = ref(database, path);
        if (cursor !== null) {
            return query(
                baseRef,
                orderByChild(ARTICLE.DATE_RECEIVED),
                // move forward in time (oldest -> newer)
                startAt(cursor + 1),
                limitToFirst(pageSize),
            );
        }
        return query(
            baseRef,
            orderByChild(ARTICLE.DATE_RECEIVED),
            limitToFirst(pageSize),
        );
    },
    // Keep track of the NEWEST item in the page
    updateBoundary: (currentBoundary, date) =>
        currentBoundary === null || date > currentBoundary ? date : currentBoundary,
    sort: (a, b) => a.dateReceived - b.dateReceived, // oldest -> newest
};

/**
 * Fetch a single article document from the backend API,
 * which checks both `articles` and `articles_archive`.
 */
async function fetchArticleFromDb(
    sourceId: string,
    articleId: string,
): Promise<Article | null> {
    const backendUrl = import.meta.env.VITE_BACKEND_URL;
    const res = await fetch(`${backendUrl}/article-json/${sourceId}/${articleId}`);

    if (res.status === 404) return null;
    if (!res.ok) return null;

    const data = (await res.json()) as Article;

    return {
        ...data,
        id: data.id ?? articleId,
        sourceId,
    } as Article;
}

/**
 * Load one "page" from ARTICLES_GLOBAL or ARTICLES/{sourceId} using the given direction config.
 */
async function loadPageFromGlobal(
    config: DirectionConfig,
    cursor: number | null,
    pageSize: number,
    sourceId?: string | null,
    dispatch?: AppDispatch,
): Promise<PageLoadResult> {
    const q = config.buildQuery(cursor, pageSize, sourceId);
    const snap = await get(q);

    if (!snap.exists()) {
        return {
            page: [],
            boundary: cursor,
            count: 0,
            reachedEnd: true,
        };
    }

    const page: ArticleGlobal[] = [];
    let boundary: number | null = null;
    let count = 0;
    const directArticles: Article[] = [];

    snap.forEach((child) => {
        count++;

        const id = child.key as string;
        const data = child.val() as any;
        const itemSourceId = (data && data.source) ? data.source : (sourceId || "");
        const dateReceived = (data && typeof data.dateReceived === "number") ? data.dateReceived : 0;

        // When queried directly under articles/{sourceId}, the snapshot already contains article details
        if (sourceId && data && data.title) {
            directArticles.push({
                ...data,
                id: data.id || id,
                source: itemSourceId,
                sourceId: itemSourceId,
            } as Article);
        }

        page.push({id, sourceId: itemSourceId, dateReceived});
        boundary = config.updateBoundary(boundary, dateReceived);

        return false;
    });

    if (directArticles.length > 0 && dispatch) {
        dispatch(upsertArticles(directArticles));
    }

    if (page.length === 0) {
        return {
            page,
            boundary,
            count,
            reachedEnd: true,
        };
    }

    return {
        page,
        boundary: boundary!,
        count,
        reachedEnd: false,
    };
}

interface HydrateOptions {
    page: ArticleGlobal[];
    sourceIds: string[];
    aggregated: Map<string, Article>;
    matchesKeyword: (a: Article) => boolean;
    getState: () => RootState;
    dispatch: AppDispatch;
}

/**
 * For a given page:
 *  - Use Redux cache first
 *  - Fetch missing articles from DB (articles + articles_archive)
 *  - Upsert everything into Redux
 *  - Collect only keyword-matching articles into `aggregated`
 */
async function hydrateAndCollectArticlesFromPage({
                                                     page,
                                                     sourceIds,
                                                     aggregated,
                                                     matchesKeyword,
                                                     getState,
                                                     dispatch,
                                                 }: HydrateOptions): Promise<boolean> {
    const beforeSize = aggregated.size;
    const state = getState();

    // Only consider requested sources and avoid duplicates
    const toConsider = page.filter(
        (p) => sourceIds.includes(p.sourceId) && !aggregated.has(p.id),
    );

    const uncached: ArticleGlobal[] = [];

    for (const {id, sourceId, dateReceived} of toConsider) {
        const cached = articlesSelectors.selectById(state, id);
        if (cached) {
            if (matchesKeyword(cached as Article)) {
                aggregated.set(id, cached as Article);
            }
        } else {
            uncached.push({id, sourceId, dateReceived});
        }
    }

    if (uncached.length > 0) {
        const fetched = await Promise.all(
            uncached.map(({id, sourceId}) =>
                fetchArticleFromDb(sourceId, id),
            ),
        );

        const validFetched = fetched.filter(
            (a): a is Article => a !== null,
        );

        if (validFetched.length > 0) {
            // Warm the cache (includes archive hits)
            dispatch(upsertArticles(validFetched));

            for (const a of validFetched) {
                if (matchesKeyword(a)) {
                    aggregated.set(a.id, a);
                }
            }
        }
    }

    return aggregated.size > beforeSize;
}

/**
 * Shared core for both fetchArticles and fetchArticlesOldestFirst.
 */
async function fetchArticlesBase(
    config: DirectionConfig,
    {sourceIds, lastDateReceived = null, limit = 20, keyword, selectedSourceId}: LoadArgs,
    getState: () => RootState,
    dispatch: AppDispatch,
): Promise<{ articles: Article[]; lastDateReceived: number | null; reachedEnd: boolean }> {
    const MAX_PAGE_SIZE = 200;
    const GROW_FACTOR = 2;

    const matchesKeyword = createKeywordMatcher(keyword);
    const aggregated = new Map<string, Article>();

    let cursor = lastDateReceived;
    let reachedEnd = false;
    let nextCursor: number | null = cursor;
    let pageSize = Math.max(1, limit);

    const effectiveSourceIds = selectedSourceId ? [selectedSourceId] : sourceIds;

    // Keep fetching pages until we find at least one matching article
    while (aggregated.size === 0 && !reachedEnd) {
        const {page, boundary, count, reachedEnd: pageEnd} =
            await loadPageFromGlobal(config, cursor, pageSize, selectedSourceId, dispatch);

        if (pageEnd || page.length === 0) {
            reachedEnd = true;
            break;
        }

        // Move cursor towards older/newer items depending on direction
        nextCursor = boundary!;
        cursor = boundary!;

        const addedAny = await hydrateAndCollectArticlesFromPage({
            page,
            sourceIds: effectiveSourceIds,
            aggregated,
            matchesKeyword,
            getState,
            dispatch,
        });

        // If this page yielded nothing, grow the page size unless we hit the start/end
        if (!addedAny) {
            if (count < pageSize) {
                reachedEnd = true;
            } else {
                pageSize = Math.min(pageSize * GROW_FACTOR, MAX_PAGE_SIZE);
            }
        }
    }

    const list = [...aggregated.values()].sort(config.sort);

    if (list.length > 0) {
        dispatch(upsertArticles(list));
    }

    return {articles: list, lastDateReceived: nextCursor, reachedEnd};
}

/**
 * Newest-first list load (same behavior as before, but shared logic).
 */
export const fetchArticles = createAsyncThunk<
    { articles: Article[]; lastDateReceived: number | null; reachedEnd: boolean },
    LoadArgs,
    { state: RootState }
>(
    "articles/fetchArticles",
    async (args, {getState, dispatch}) =>
        fetchArticlesBase(newestFirstConfig, args, getState, dispatch),
);

/**
 * Oldest-first list load (same behavior as before, but shared logic).
 */
export const fetchArticlesOldestFirst = createAsyncThunk<
    { articles: Article[]; lastDateReceived: number | null; reachedEnd: boolean },
    LoadArgs,
    { state: RootState }
>(
    "articles/fetchArticlesOldestFirst",
    async (args, {getState, dispatch}) =>
        fetchArticlesBase(oldestFirstConfig, args, getState, dispatch),
);

/**
 * Config for fetching NEWER articles (scroll up).
 * Fetches articles with dateReceived > cursor, sorted newest first.
 */
const newerArticlesConfig: DirectionConfig = {
    direction: "newestFirst",
    buildQuery: (cursor, pageSize, sourceId) => {
        const path = sourceId ? `${COLLECTIONS.ARTICLES}/${sourceId}` : COLLECTIONS.ARTICLES_GLOBAL;
        const baseRef = ref(database, path);
        if (cursor !== null) {

            return query(
                baseRef,
                orderByChild(ARTICLE.DATE_RECEIVED),
                startAt(cursor + 1),
                limitToFirst(pageSize),
            );
        }

        // If no cursor, get the newest items
        return query(
            baseRef,
            orderByChild(ARTICLE.DATE_RECEIVED),
            limitToLast(pageSize),
        );
    },
    // Track the NEWEST item for pagination
    updateBoundary: (currentBoundary, date) =>
        currentBoundary === null || date > currentBoundary ? date : currentBoundary,
    sort: (a, b) => b.dateReceived - a.dateReceived, // newest -> oldest
};

/**
 * Fetch articles NEWER than the given cursor (for scroll-up / pull-to-refresh).
 * Returns articles sorted newest first, and the new boundary is the newest article's date.
 */
export const fetchNewerArticles = createAsyncThunk<
    { articles: Article[]; firstDateReceived: number | null; reachedEnd: boolean },
    LoadArgs & { firstDateReceived?: number | null },
    { state: RootState }
>(
    "articles/fetchNewerArticles",
    async ({sourceIds, firstDateReceived = null, limit = 20, keyword, selectedSourceId}, {getState, dispatch}) => {
        const MAX_PAGE_SIZE = 200;
        const GROW_FACTOR = 2;

        const matchesKeyword = createKeywordMatcher(keyword);
        const aggregated = new Map<string, Article>();
        const effectiveSourceIds = selectedSourceId ? [selectedSourceId] : sourceIds;

        let cursor = firstDateReceived;
        let reachedEnd = false;
        let newestDate: number | null = cursor;
        let pageSize = Math.max(1, limit);

        while (aggregated.size === 0 && !reachedEnd) {
            const q = newerArticlesConfig.buildQuery(cursor, pageSize, selectedSourceId);
            const snap = await get(q);

            if (!snap.exists()) {
                reachedEnd = true;
                break;
            }

            const page: ArticleGlobal[] = [];
            let count = 0;
            const directArticles: Article[] = [];

            snap.forEach((child) => {
                count++;
                const id = child.key as string;
                const data = child.val() as any;
                const itemSourceId = (data && data.source) ? data.source : (selectedSourceId || "");
                const dateReceived = (data && typeof data.dateReceived === "number") ? data.dateReceived : 0;

                if (selectedSourceId && data && data.title) {
                    directArticles.push({
                        ...data,
                        id: data.id || id,
                        source: itemSourceId,
                        sourceId: itemSourceId,
                    } as Article);
                }

                page.push({id, sourceId: itemSourceId, dateReceived});

                // Track the newest date
                if (newestDate === null || dateReceived > newestDate) {
                    newestDate = dateReceived;
                }

                return false;
            });

            if (directArticles.length > 0) {
                dispatch(upsertArticles(directArticles));
            }

            if (page.length === 0) {
                reachedEnd = true;
                break;
            }

            // Move cursor to the newest item we've seen
            cursor = newestDate;

            const addedAny = await hydrateAndCollectArticlesFromPage({
                page,
                sourceIds: effectiveSourceIds,
                aggregated,
                matchesKeyword,
                getState,
                dispatch,
            });

            if (!addedAny) {
                if (count < pageSize) {
                    reachedEnd = true;
                } else {
                    pageSize = Math.min(pageSize * GROW_FACTOR, MAX_PAGE_SIZE);
                }
            }
        }

        const list = [...aggregated.values()].sort((a, b) => b.dateReceived - a.dateReceived);

        if (list.length > 0) {
            dispatch(upsertArticles(list));
        }

        return {articles: list, firstDateReceived: newestDate, reachedEnd};
    },
);

/**
 * Thunk version for fetching a single article:
 *  - checks Redux cache
 *  - if missing, hits `articles` then `articles_archive`
 *  - caches the result in Redux
 */
export const fetchArticleById = createAsyncThunk<
    Article | null,
    { sourceId: string; articleId: string },
    { state: RootState }
>(
    "articles/fetchArticleById",
    async ({sourceId, articleId}, {getState, dispatch}) => {
        const state = getState();
        const cached = articlesSelectors.selectById(state, articleId);

        if (cached) {
            return cached as Article;
        }

        const article = await fetchArticleFromDb(sourceId, articleId);
        if (article) {
            dispatch(upsertArticles([article]));
        }

        return article;
    },
);

/**
 * Hydrate a list of article IDs from the Redux cache, re-fetching any
 * that were evicted by the FIFO cap.  Returns articles in the same order
 * as the input `articleIds` (missing / unfetchable entries are omitted).
 */
export const hydrateArticlesByIds = createAsyncThunk<
    Article[],
    { articleIds: string[] },
    { state: RootState }
>(
    "articles/hydrateArticlesByIds",
    async ({articleIds}, {getState, dispatch}) => {
        const state = getState();
        const results: (Article | null)[] = new Array(articleIds.length).fill(null);
        const missingIndices: number[] = [];

        // 1. Collect cached hits & identify misses
        for (let i = 0; i < articleIds.length; i++) {
            const cached = articlesSelectors.selectById(state, articleIds[i]);
            if (cached) {
                results[i] = cached as Article;
            } else {
                missingIndices.push(i);
            }
        }

        // 2. Nothing to re-fetch
        if (missingIndices.length === 0) {
            return results.filter((a): a is Article => a !== null);
        }

        // 3. Look up sourceIds from articles_global for each missing ID
        const fetched = await Promise.all(
            missingIndices.map(async (idx) => {
                const articleId = articleIds[idx];
                try {
                    const globalSnap = await get(
                        ref(database, `${COLLECTIONS.ARTICLES_GLOBAL}/${articleId}`),
                    );
                    if (!globalSnap.exists()) return null;

                    const globalData = globalSnap.val() as { source: string };
                    return fetchArticleFromDb(globalData.source, articleId);
                } catch {
                    return null;
                }
            }),
        );

        // 4. Upsert all successfully fetched articles back into Redux
        const validFetched = fetched.filter((a): a is Article => a !== null);
        if (validFetched.length > 0) {
            dispatch(upsertArticles(validFetched));
        }

        // 5. Merge fetched articles back into results in order
        for (let j = 0; j < missingIndices.length; j++) {
            if (fetched[j]) {
                results[missingIndices[j]] = fetched[j];
            }
        }

        return results.filter((a): a is Article => a !== null);
    },
);

// In-memory cache for dynamically fetched sources to avoid repeated network calls
const sourceCache = new Map<string, any>();

/**
 * Fetch a single source's info from `sources/{sourceId}`.
 * Cached in-memory to prevent repeated Firebase network roundtrips.
 */
export async function getSourceInfoById(sourceId: string): Promise<any | null> {
    if (sourceCache.has(sourceId)) {
        return sourceCache.get(sourceId);
    }

    try {
        const sourceRef = ref(database, `${COLLECTIONS.SOURCES}/${sourceId}`);
        const snapshot = await get(sourceRef);

        if (!snapshot.exists()) return null;

        const val = snapshot.val();
        sourceCache.set(sourceId, val);
        return val;
    } catch (error) {
        console.error("Error fetching source info", {sourceId, error});
        throw error;
    }
}

/**
 * Batch fetch multiple sources. Returns a map of sourceId -> sourceInfo.
 */
export async function getSourceInfoBatch(
    sourceIds: string[]
): Promise<Record<string, any>> {
    const unique = Array.from(new Set(sourceIds));
    const result: Record<string, any> = {};

    await Promise.all(
        unique.map(async (sid) => {
            const info = await getSourceInfoById(sid);
            if (info) {
                result[sid] = info;
            }
        })
    );

    return result;
}

/**
 * Check if *any* related article exists for (sourceId, articleId).
 * This is a lightweight "existence" helper you can call *before*
 * fetching full relatedRefs.
 */
export async function hasRelatedArticles(
    sourceId: string,
    articleId: string
): Promise<boolean> {
    try {
        const relatedRef = ref(
            database,
            `${COLLECTIONS.ARTICLES_RELATED}/${sourceId}/${articleId}`
        );
        const snap = await get(relatedRef);

        return snap.exists();
    } catch (error) {
        console.error("Error checking related articles", {
            sourceId,
            articleId,
            error,
        });
        // On error, just say "no related" so UI can safely hide sidebar
        return false;
    }
}

export interface RelatedRef {
    sid: string;
    relArticleId: string;
}

/**
 * Fetch related references from `articles_related/{sourceId}/{articleId}` and
 * parse them into `{ sid, relArticleId }` objects.
 */
export async function getRelatedRefs(
    sourceId: string,
    articleId: string
): Promise<RelatedRef[]> {
    try {
        const relatedRef = ref(database, `${COLLECTIONS.ARTICLES_RELATED}/${sourceId}/${articleId}`);
        const snap = await get(relatedRef);

        if (!snap.exists()) return [];

        const raw = snap.val();
        let relatedKeys: string[] = [];

        if (Array.isArray(raw)) {
            relatedKeys = raw;
        } else if (raw && typeof raw === "object") {
            // Object format { "sid/articleId": true, ... }
            relatedKeys = Object.keys(raw);
        }

        return relatedKeys
            .map((key) => {
                if (typeof key !== "string") return null;

                const idx = key.indexOf("/");
                if (idx <= 0) return null;

                const sid = key.slice(0, idx);
                const relArticleId = key.slice(idx + 1);

                if (!sid || !relArticleId) return null;

                // Avoid self-reference
                if (sid === sourceId && relArticleId === articleId) return null;

                return {sid, relArticleId};
            })
            .filter((x): x is RelatedRef => !!x);
    } catch (error) {
        console.error("Error fetching related refs", {sourceId, articleId, error});
        throw error;
    }
}
