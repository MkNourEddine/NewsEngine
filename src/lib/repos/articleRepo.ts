import {createAsyncThunk} from "@reduxjs/toolkit";
import {RootState} from "@/store.ts";
import {upsertArticles, articlesSelectors} from "./articlesSlice";
import {
    ref,
    get,
    query,
    orderByChild,
    limitToLast,
    endBefore,
    Query,
    startAt,
    limitToFirst
} from "firebase/database";
import {ARTICLE, COLLECTIONS} from "@/constants/dbSchema.ts";
import {database} from "@/lib/firebase.ts";
import ArticleGlobal from "@/types/ArticleGlobal.ts";
import Article from "@/types/Article.ts";
import {articleContainsKeyword} from '@/lib/utils';

type LoadArgs = {
    sourceIds: string[];
    lastDateReceived?: number | null;
    limit?: number; // initial page size
    keyword?: string | string[];
};

export const fetchArticles = createAsyncThunk<
    { articles: Article[]; lastDateReceived: number | null; reachedEnd: boolean },
    LoadArgs,
    { state: RootState }
>(
    "articles/fetchArticles",
    async ({sourceIds, lastDateReceived = null, limit = 20, keyword}, {getState, dispatch}) => {
        const MAX_PAGE_SIZE = 200;
        const GROW_FACTOR = 2;

        // helper to test keyword(s); if none provided, always true
        const matchesKeyword = (a: Article): boolean => {
            if (!keyword || (Array.isArray(keyword) && keyword.length === 0)) return true;
            return Array.isArray(keyword)
                ? keyword.some(k => articleContainsKeyword(a, k))
                : articleContainsKeyword(a, keyword);
        };

        const aggregated = new Map<string, Article>();
        let cursor = lastDateReceived;
        let reachedEnd = false;
        let nextCursor: number | null = cursor;
        let pageSize = Math.max(1, limit);

        while (aggregated.size === 0 && !reachedEnd) {
            const q: Query =
                cursor !== null
                    ? query(
                        ref(database, COLLECTIONS.ARTICLES_GLOBAL),
                        orderByChild(ARTICLE.DATE_RECEIVED),
                        endBefore(cursor),
                        limitToLast(pageSize)
                    )
                    : query(
                        ref(database, COLLECTIONS.ARTICLES_GLOBAL),
                        orderByChild(ARTICLE.DATE_RECEIVED),
                        limitToLast(pageSize)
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

            // Move cursor towards older items
            nextCursor = oldestInPage!;
            cursor = oldestInPage!;

            // Cache-first hydrate (concurrent for speed)
            const state = getState();

            const toConsider = page.filter((p) => sourceIds.includes(p.sourceId) && !aggregated.has(p.id));

            const uncached: Array<ArticleGlobal> = [];

            for (const {id, sourceId, dateReceived} of toConsider) {
                const cached = articlesSelectors.selectById(state, id);
                if (cached) {
                    // Only collect if it matches keyword(s)
                    if (matchesKeyword(cached as Article)) {
                        aggregated.set(id, cached as Article);
                    }
                } else {
                    uncached.push({id, sourceId, dateReceived});
                }
            }

            if (uncached.length > 0) {
                const fetched = await Promise.all(
                    uncached.map(async ({id, sourceId, dateReceived}) => {
                        const fullSnap = await get(ref(database, `${COLLECTIONS.ARTICLES}/${sourceId}/${id}`));
                        const full = (fullSnap.exists() ? fullSnap.val() : {}) as Partial<Article>;

                        return {id, sourceId, dateReceived, ...(full as any)} as Article;
                    })
                );

                if (fetched.length > 0) {
                    // Keep cache warmed
                    dispatch(upsertArticles(fetched));

                    // Only aggregate *matching* results
                    for (const a of fetched) {
                        if (matchesKeyword(a)) {
                            aggregated.set(a.id, a);
                        }
                    }
                }
            }

            // If still nothing from this page:
            // - If page wasn't full, we've reached the beginning.
            // - Otherwise, grow the page size for the next loop to skip faster.
            if (aggregated.size === 0) {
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

        return {articles: list, lastDateReceived: nextCursor, reachedEnd};
    }
);

export const fetchArticlesOldestFirst = createAsyncThunk<
    { articles: Article[]; lastDateReceived: number | null; reachedEnd: boolean },
    LoadArgs,
    { state: RootState }
>(
    "articles/fetchArticlesOldestFirst",
    async ({sourceIds, lastDateReceived = null, limit = 20, keyword}, {getState, dispatch}) => {
        const MAX_PAGE_SIZE = 200;
        const GROW_FACTOR = 2;

        const matchesKeyword = (a: Article): boolean => {
            if (!keyword || (Array.isArray(keyword) && keyword.length === 0)) return true;
            return Array.isArray(keyword)
                ? keyword.some((k) => articleContainsKeyword(a, k))
                : articleContainsKeyword(a, keyword);
        };

        const aggregated = new Map<string, Article>();
        let cursor = lastDateReceived;
        let reachedEnd = false;
        let nextCursor: number | null = cursor;
        let pageSize = Math.max(1, limit);

        while (aggregated.size === 0 && !reachedEnd) {
            const q: Query =
                cursor !== null
                    ? query(
                        ref(database, COLLECTIONS.ARTICLES_GLOBAL),
                        orderByChild(ARTICLE.DATE_RECEIVED),
                        // move forward in time (oldest -> newest)
                        startAt(cursor + 1),
                        limitToFirst(pageSize)
                    )
                    : query(
                        ref(database, COLLECTIONS.ARTICLES_GLOBAL),
                        orderByChild(ARTICLE.DATE_RECEIVED),
                        limitToFirst(pageSize)
                    );

            const snap = await get(q);

            if (!snap.exists()) {
                reachedEnd = true;
                break;
            }

            const page: Array<ArticleGlobal> = [];
            let newestInPage: number | null = null;
            let count = 0;

            snap.forEach((child) => {
                count++;

                const id = child.key as string;
                const data = child.val() as any;
                const sourceId = data.source as string;
                const dateReceived = data.dateReceived as number;

                page.push({id, sourceId, dateReceived});

                if (newestInPage === null || dateReceived > newestInPage) {
                    newestInPage = dateReceived;
                }
            });

            if (page.length === 0) {
                reachedEnd = true;
                break;
            }

            // Move cursor towards newer items
            nextCursor = newestInPage!;
            cursor = newestInPage!;

            const state = getState();

            const toConsider = page.filter(
                (p) => sourceIds.includes(p.sourceId) && !aggregated.has(p.id)
            );

            const uncached: Array<ArticleGlobal> = [];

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
                    uncached.map(async ({id, sourceId, dateReceived}) => {
                        const fullSnap = await get(
                            ref(database, `${COLLECTIONS.ARTICLES}/${sourceId}/${id}`)
                        );
                        const full = (fullSnap.exists() ? fullSnap.val() : {}) as Partial<Article>;
                        return {id, sourceId, dateReceived, ...(full as any)} as Article;
                    })
                );

                if (fetched.length > 0) {
                    dispatch(upsertArticles(fetched));

                    for (const a of fetched) {
                        if (matchesKeyword(a)) {
                            aggregated.set(a.id, a);
                        }
                    }
                }
            }

            // Same growth logic as your original thunk
            if (aggregated.size === 0) {
                if (count < pageSize) {
                    reachedEnd = true;
                } else {
                    pageSize = Math.min(pageSize * GROW_FACTOR, MAX_PAGE_SIZE);
                }
            }
        }

        // ⬅️ sort oldest -> newest
        const list = [...aggregated.values()].sort(
            (a, b) => a.dateReceived - b.dateReceived
        );

        if (list.length > 0) {
            dispatch(upsertArticles(list));
        }

        return {articles: list, lastDateReceived: nextCursor, reachedEnd};
    }
);