import {useCallback, useEffect, useState} from "react";
import {useAuth} from "@/contexts/AuthContext";
import {
    type CardStyle,
    type PageLayoutKey,
    getPageCardStyle,
    setPageCardStyle,
} from "@/lib/storage/preferences";

/**
 * Custom hook to get and update the card layout style for a specific page.
 * Keeps page-specific defaults (e.g. notifications & search default to 'list',
 * index & live default to 'masonry'), while persisting user choices in localStorage.
 */
export function usePageCardLayout(pageKey: PageLayoutKey): [
    CardStyle,
    (style: CardStyle) => void
] {
    const {preferences, updatePreferences} = useAuth();

    const [layout, setLocalLayout] = useState<CardStyle>(() =>
        getPageCardStyle(pageKey, preferences)
    );

    // Keep local state in sync when preferences change
    useEffect(() => {
        const effective = getPageCardStyle(pageKey, preferences);
        setLocalLayout(effective);
    }, [pageKey, preferences]);

    // Listen for custom change events dispatched anywhere in the window
    useEffect(() => {
        const handleEvent = (e: Event) => {
            const detail = (e as CustomEvent).detail;
            if (detail?.page === pageKey && detail?.style) {
                setLocalLayout(detail.style);
            }
        };

        window.addEventListener("cardStyleChange", handleEvent);
        return () => window.removeEventListener("cardStyleChange", handleEvent);
    }, [pageKey]);

    const setLayout = useCallback(
        (newStyle: CardStyle) => {
            setLocalLayout(newStyle);
            setPageCardStyle(pageKey, newStyle);

            const updatedPageLayouts = {
                ...(preferences.pageLayouts || {}),
                [pageKey]: newStyle,
            };

            if (pageKey === "index") {
                updatePreferences({
                    cardStyle: newStyle,
                    pageLayouts: updatedPageLayouts,
                });
            } else {
                updatePreferences({
                    pageLayouts: updatedPageLayouts,
                });
            }
        },
        [pageKey, preferences, updatePreferences]
    );

    return [layout, setLayout];
}

export default usePageCardLayout;
