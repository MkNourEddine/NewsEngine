import {useEffect, useRef, useCallback} from "react";
import {useDispatch} from "react-redux";
import type {AppDispatch} from "@/store";
import {setScrollPosition, setListState} from "@/lib/repos/listStateSlice";

interface UseScrollPositionOptions {
    pageKey: string;
    enabled: boolean;
    debounceMs?: number;
}

/**
 * Hook to track scroll position and save it to Redux.
 * Also provides a function to save full list state before navigation.
 */
export function useScrollPosition({
                                      pageKey,
                                      enabled,
                                      debounceMs = 150,
                                  }: UseScrollPositionOptions) {
    const dispatch = useDispatch<AppDispatch>();
    const timeoutRef = useRef<NodeJS.Timeout | null>(null);
    const lastSavedPosition = useRef<number>(0);

    // Debounced scroll position saver
    useEffect(() => {
        if (!enabled) return;

        const handleScroll = () => {
            if (timeoutRef.current) {
                clearTimeout(timeoutRef.current);
            }

            timeoutRef.current = setTimeout(() => {
                const position = window.scrollY;
                // Only dispatch if position changed significantly (> 50px)
                if (Math.abs(position - lastSavedPosition.current) > 50) {
                    lastSavedPosition.current = position;
                    dispatch(setScrollPosition({pageKey, scrollPosition: position}));
                }
            }, debounceMs);
        };

        window.addEventListener("scroll", handleScroll, {passive: true});

        return () => {
            window.removeEventListener("scroll", handleScroll);
            if (timeoutRef.current) {
                clearTimeout(timeoutRef.current);
            }
        };
    }, [pageKey, enabled, debounceMs, dispatch]);

    // Function to save full list state before navigation
    const saveListState = useCallback(
        (state: {
            articleIds: string[];
            lastDateReceived: number | null;
            firstDateReceived?: number | null;
            hasMore: boolean;
            isSmartSearch?: boolean;
            smartSearchQuery?: string;
            smartSearchSettings?: {
                maxResults: number;
                recencyIndex: number;
            };
        }) => {
            if (!enabled) return;

            dispatch(
                setListState({
                    pageKey,
                    listState: {
                        ...state,
                        firstDateReceived: state.firstDateReceived ?? null,
                        scrollPosition: lastSavedPosition.current,
                    },
                })
            );
        },
        [pageKey, enabled, dispatch]
    );

    // Function to save current scroll position immediately (for navigation)
    const saveScrollPositionNow = useCallback(() => {
        if (!enabled) return;
        dispatch(setScrollPosition({pageKey, scrollPosition: window.scrollY}));
    }, [pageKey, enabled, dispatch]);

    return {saveListState, saveScrollPositionNow};
}
