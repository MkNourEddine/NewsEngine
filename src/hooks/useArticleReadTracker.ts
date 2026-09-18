import {useEffect, useRef} from "react";
import type Article from "@/types/Article";
import {trackArticleRead} from "@/lib/repos/articleTrackRepo";
import {trackEvent} from "@/lib/firebase";

// In-memory set to prevent duplicate track events for the same article in a session
const trackedArticlesInSession = new Set<string>();

export interface UseArticleReadTrackerOptions {
    /**
     * Minimum active reading time in milliseconds before marking as read.
     * Defaults to 10000 (10 seconds).
     */
    minReadTimeMs?: number;
    /**
     * Whether tracking is enabled. Defaults to true.
     */
    enabled?: boolean;
}

/**
 * Hook to track when an article is genuinely read (not just visited).
 *
 * Rules:
 * 1. Must have valid, non-empty article text.
 * 2. User must spend at least 10 seconds of active reading time on the article
 *    (pauses if the tab is hidden or minimized).
 * 3. Tracked only once per article per session.
 *
 * Upon reaching threshold:
 * - Dispatches authenticated POST /sitemap-track/:sourceId/:articleId to backend.
 * - Logs single-parameter Firebase Analytics event: trackEvent('article_read').
 */
export function useArticleReadTracker(
    article: Article | null | undefined,
    options?: UseArticleReadTrackerOptions
) {
    const minReadTimeMs = options?.minReadTimeMs ?? 10000;
    const enabled = options?.enabled ?? true;

    const activeTimeMsRef = useRef<number>(0);
    const intervalRef = useRef<NodeJS.Timeout | null>(null);
    const isCompletedRef = useRef<boolean>(false);

    useEffect(() => {
        // Reset tracking state for new/changed article
        activeTimeMsRef.current = 0;
        isCompletedRef.current = false;

        if (intervalRef.current) {
            clearInterval(intervalRef.current);
            intervalRef.current = null;
        }

        if (!enabled || !article) {
            return;
        }

        const {sourceId, id, text} = article;

        // Condition 1: Must have text to qualify as readable
        if (!text || text.trim().length === 0) {
            return;
        }

        if (!sourceId || !id) {
            return;
        }

        const articleKey = `${sourceId}_${id}`;

        // Deduplication: Only track once per article per session
        if (trackedArticlesInSession.has(articleKey)) {
            return;
        }

        const TICK_INTERVAL_MS = 500;

        const checkAndTrack = () => {
            if (isCompletedRef.current) return;

            // Condition 2: Only accumulate time when tab is actively visible
            if (document.visibilityState === "visible") {
                activeTimeMsRef.current += TICK_INTERVAL_MS;

                if (activeTimeMsRef.current >= minReadTimeMs) {
                    isCompletedRef.current = true;
                    trackedArticlesInSession.add(articleKey);

                    if (intervalRef.current) {
                        clearInterval(intervalRef.current);
                        intervalRef.current = null;
                    }

                    // 1. Send backend sitemap-track with token
                    trackArticleRead(sourceId, id);

                    // 2. Send analytics in one parameter
                    trackEvent("article_read");
                }
            }
        };

        intervalRef.current = setInterval(checkAndTrack, TICK_INTERVAL_MS);

        return () => {
            if (intervalRef.current) {
                clearInterval(intervalRef.current);
                intervalRef.current = null;
            }
        };
    }, [article?.id, article?.sourceId, article?.text, minReadTimeMs, enabled]);
}
