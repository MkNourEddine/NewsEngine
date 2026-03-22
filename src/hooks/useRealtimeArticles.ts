import {useEffect, useRef, useCallback} from "react";
import {useDispatch, useSelector} from "react-redux";
import {
    ref,
    query,
    orderByChild,
    limitToLast,
    startAfter,
    endBefore,
    onChildAdded,
    get,
    off,
    Query,
    DataSnapshot,
} from "firebase/database";
import {database} from "@/lib/firebase";
import {ARTICLE, COLLECTIONS} from "@/constants/dbSchema";
import {upsertArticles} from "@/lib/repos/articlesSlice";
import {
    setInitialArticles,
    addRealtimeArticle,
    clearNewFlag,
    setListening,
    clearRealtimeArticles,
} from "@/lib/repos/realtimeSlice";
import type {AppDispatch, RootState} from "@/store";
import type Article from "@/types/Article";

const NEW_ARTICLE_GLOW_MS = 4000;

/** Max backward pages to avoid runaway loops. */
const MAX_PAGES = 5;

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface GlobalEntry {
    id: string;
    sourceId: string;
    dateReceived: number;
}

interface UseRealtimeArticlesOptions {
    sourceIds: string[];
    enabled: boolean;
    initialLimit?: number;
}

// ---------------------------------------------------------------------------
// Pure helpers
// ---------------------------------------------------------------------------

/**
 * Fetch a full article document from `articles/{sourceId}/{articleId}`,
 * falling back to `articles_archive`.
 */
async function fetchFullArticle(
    sourceId: string,
    articleId: string
): Promise<Article | null> {
    let snap = await get(
        ref(database, `${COLLECTIONS.ARTICLES}/${sourceId}/${articleId}`)
    );

    if (!snap.exists()) {
        snap = await get(
            ref(database, `${COLLECTIONS.ARTICLES_ARCHIVE}/${sourceId}/${articleId}`)
        );
    }

    if (!snap.exists()) return null;

    const data = snap.val() as Article;
    return {
        ...data,
        id: data.id ?? articleId,
        sourceId,
    } as Article;
}

/**
 * Parse a snapshot from `articles_global` into lightweight entries.
 */
function parseGlobalSnapshot(snap: DataSnapshot): GlobalEntry[] {
    const entries: GlobalEntry[] = [];
    snap.forEach((child) => {
        const data = child.val() as any;
        entries.push({
            id: child.key as string,
            sourceId: data.source as string,
            dateReceived: data.dateReceived as number,
        });
        return false;
    });
    return entries;
}

/**
 * Keep only entries whose sourceId is in the user's followed list.
 */
function filterByFollowedSources(
    entries: GlobalEntry[],
    sourceIds: string[]
): GlobalEntry[] {
    return entries.filter((e) => sourceIds.includes(e.sourceId));
}

/**
 * Fetch one page of entries from `articles_global`, paginating backward
 * using `endBefore(cursor)`. Returns raw entries (unfiltered).
 */
async function fetchGlobalPage(
    batchSize: number,
    cursor: number | null
): Promise<GlobalEntry[]> {
    const globalRef = ref(database, COLLECTIONS.ARTICLES_GLOBAL);
    const constraints = [
        orderByChild(ARTICLE.DATE_RECEIVED),
        limitToLast(batchSize),
    ];

    if (cursor !== null) {
        constraints.push(endBefore(cursor));
    }

    const snap = await get(query(globalRef, ...constraints));
    if (!snap.exists()) return [];

    return parseGlobalSnapshot(snap);
}

/**
 * Paginate backward through `articles_global` until we collect
 * `limit` entries matching the user's followed sources — or exhaust
 * the collection.
 */
async function collectFilteredEntries(
    sourceIds: string[],
    limit: number
): Promise<GlobalEntry[]> {
    const batchSize = limit * 2;
    const collected: GlobalEntry[] = [];
    let cursor: number | null = null;

    for (let page = 0; page < MAX_PAGES && collected.length < limit; page++) {
        const batch = await fetchGlobalPage(batchSize, cursor);
        if (batch.length === 0) break;

        const matched = filterByFollowedSources(batch, sourceIds);
        collected.push(...matched);

        // Move cursor to the oldest dateReceived in this batch
        cursor = Math.min(...batch.map((e) => e.dateReceived));
    }

    // Sort all collected entries newest-first BEFORE slicing
    // This ensures we keep the Absolute newest articles, rather than the oldest ones from the first batch
    collected.sort((a, b) => b.dateReceived - a.dateReceived);

    return collected.slice(0, limit);
}

/**
 * Hydrate a list of lightweight entries into full `Article` objects,
 * discarding any that could not be found.
 */
async function hydrateArticles(entries: GlobalEntry[]): Promise<Article[]> {
    const results = await Promise.all(
        entries.map((e) => fetchFullArticle(e.sourceId, e.id))
    );
    return results.filter((a): a is Article => a !== null);
}

// ---------------------------------------------------------------------------
// Hook
// ---------------------------------------------------------------------------

export function useRealtimeArticles({
                                        sourceIds,
                                        enabled,
                                        initialLimit = 30,
                                    }: UseRealtimeArticlesOptions) {
    const dispatch = useDispatch<AppDispatch>();
    const newestDateRef = useRef<number | null>(null);
    const listenerRef = useRef<Query | null>(null);
    const articles = useSelector(
        (state: RootState) => state.realtimeArticles.articles
    );
    const isListening = useSelector(
        (state: RootState) => state.realtimeArticles.isListening
    );

    // Attach realtime listener for articles newer than the cursor
    const attachListener = useCallback(() => {
        // Detach previous listener if any
        if (listenerRef.current) {
            off(listenerRef.current);
            listenerRef.current = null;
        }

        const globalRef = ref(database, COLLECTIONS.ARTICLES_GLOBAL);
        const cursor = newestDateRef.current ?? Date.now();

        const listenerQuery = query(
            globalRef,
            orderByChild(ARTICLE.DATE_RECEIVED),
            startAfter(cursor)
        );

        listenerRef.current = listenerQuery;

        onChildAdded(listenerQuery, async (childSnap) => {
            const data = childSnap.val() as any;
            const articleId = childSnap.key as string;
            const sourceId = data.source as string;
            const dateReceived = data.dateReceived as number;

            // Only process user's sources
            if (!sourceIds.includes(sourceId)) return;

            // Update cursor
            if (
                newestDateRef.current === null ||
                dateReceived > newestDateRef.current
            ) {
                newestDateRef.current = dateReceived;
            }

            // Hydrate full article
            const fullArticle = await fetchFullArticle(sourceId, articleId);
            if (!fullArticle) return;

            dispatch(upsertArticles([fullArticle]));
            dispatch(addRealtimeArticle(fullArticle));

            // Remove the "new" glow after a few seconds
            setTimeout(() => {
                dispatch(clearNewFlag(articleId));
            }, NEW_ARTICLE_GLOW_MS);
        });

        dispatch(setListening(true));
    }, [sourceIds.join(","), dispatch]);

    // Load initial batch of articles, then attach realtime listener
    const init = useCallback(async () => {
        if (!enabled || sourceIds.length === 0) return;

        dispatch(clearRealtimeArticles());

        try {
            // Paginate backward until we have enough matching articles
            const entries = await collectFilteredEntries(sourceIds, initialLimit);
            if (entries.length === 0) {
                dispatch(setListening(true));
                attachListener();
                return;
            }

            // Hydrate full article documents
            const valid = await hydrateArticles(entries);

            if (valid.length > 0) {
                dispatch(upsertArticles(valid));
                dispatch(setInitialArticles(valid));
                newestDateRef.current = Math.max(
                    ...valid.map((a) => a.dateReceived)
                );
            }

            // Now attach the realtime listener for NEW articles
            attachListener();
        } catch (e) {
            console.error("[useRealtimeArticles] init error:", e);
        }
    }, [enabled, sourceIds.join(","), initialLimit]);

    useEffect(() => {
        init();

        return () => {
            if (listenerRef.current) {
                off(listenerRef.current);
                listenerRef.current = null;
            }
            dispatch(setListening(false));
        };
    }, [init]);

    return {articles, isListening};
}
