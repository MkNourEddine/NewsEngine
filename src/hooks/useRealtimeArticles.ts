import {useEffect, useRef, useCallback} from "react";
import {useDispatch, useSelector} from "react-redux";
import {
    ref,
    query,
    orderByChild,
    limitToLast,
    startAfter,
    onChildAdded,
    get,
    off,
    Query,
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

interface UseRealtimeArticlesOptions {
    sourceIds: string[];
    enabled: boolean;
    initialLimit?: number;
}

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

    // Load initial batch of articles, then attach realtime listener
    const init = useCallback(async () => {
        if (!enabled || sourceIds.length === 0) return;

        dispatch(clearRealtimeArticles());

        try {
            // Fetch latest articles from articles_global
            const globalRef = ref(database, COLLECTIONS.ARTICLES_GLOBAL);
            const initialQuery = query(
                globalRef,
                orderByChild(ARTICLE.DATE_RECEIVED),
                limitToLast(initialLimit)
            );

            const snap = await get(initialQuery);

            if (!snap.exists()) {
                dispatch(setListening(true));
                return;
            }

            const entries: { id: string; sourceId: string; dateReceived: number }[] =
                [];
            snap.forEach((child) => {
                const data = child.val() as any;
                entries.push({
                    id: child.key as string,
                    sourceId: data.source as string,
                    dateReceived: data.dateReceived as number,
                });
                return false;
            });

            // Filter to user's sources
            const filtered = entries.filter((e) =>
                sourceIds.includes(e.sourceId)
            );

            // Sort newest first
            filtered.sort((a, b) => b.dateReceived - a.dateReceived);

            // Hydrate full articles
            const fullArticles = await Promise.all(
                filtered.map((e) => fetchFullArticle(e.sourceId, e.id))
            );
            const valid = fullArticles.filter(
                (a): a is Article => a !== null
            );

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
