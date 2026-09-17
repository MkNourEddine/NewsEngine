import {isMobile} from "react-device-detect";

export type CardStyle = "masonry" | "grid" | "list";

export type SearchMode = "classic" | "smart";

export type PageLayoutKey = "index" | "live" | "notifications" | "search" | "source";

export interface UserPreferences {
    darkMode: boolean;
    fontSize: number;
    cardStyle: CardStyle;
    searchMode: SearchMode;
    pageLayouts?: Partial<Record<PageLayoutKey, CardStyle>>;
}

export const DEFAULT_PAGE_LAYOUTS: Record<PageLayoutKey, CardStyle> = {
    index: isMobile ? "list" : "masonry",
    live: isMobile ? "list" : "masonry",
    notifications: "list",
    search: "list",
    source: isMobile ? "list" : "masonry",
};

export const DEFAULT_PREFERENCES = (): UserPreferences => ({
    darkMode: window.matchMedia?.("(prefers-color-scheme: dark)").matches ?? false,
    fontSize: 16,
    cardStyle: isMobile ? "list" : "masonry",
    searchMode: "classic",
    pageLayouts: {
        index: isMobile ? "list" : "masonry",
        live: isMobile ? "list" : "masonry",
        notifications: "list",
        search: "list",
        source: isMobile ? "list" : "masonry",
    },
});

export function getPrefs(): UserPreferences {
    try {
        const raw = localStorage.getItem("userPreferences");
        if (!raw) return DEFAULT_PREFERENCES();
        const parsed = JSON.parse(raw);

        // One-time migration: default grid to masonry for existing users
        const migrated = localStorage.getItem("cardStyleMigratedV2");
        if (!migrated) {
            if (parsed.cardStyle === "grid") {
                parsed.cardStyle = isMobile ? "list" : "masonry";
            }
            if (parsed.pageLayouts?.live === "grid") {
                parsed.pageLayouts.live = isMobile ? "list" : "masonry";
            }
            localStorage.setItem("cardStyleMigratedV2", "true");
            localStorage.setItem("userPreferences", JSON.stringify(parsed));
        }

        if (
            parsed.cardStyle !== "masonry" &&
            parsed.cardStyle !== "grid" &&
            parsed.cardStyle !== "list"
        ) {
            parsed.cardStyle = isMobile ? "list" : "masonry";
        }

        return parsed;
    } catch {
        return DEFAULT_PREFERENCES();
    }
}

export function setPrefs(p: UserPreferences) {
    localStorage.setItem("userPreferences", JSON.stringify(p));
}

export function getPageCardStyle(
    page: PageLayoutKey,
    prefs?: UserPreferences
): CardStyle {
    const userPrefs = prefs || getPrefs();
    if (userPrefs.pageLayouts?.[page]) {
        return userPrefs.pageLayouts[page]!;
    }
    if (page === "index") {
        return userPrefs.cardStyle || DEFAULT_PAGE_LAYOUTS.index;
    }
    return DEFAULT_PAGE_LAYOUTS[page];
}

export function setPageCardStyle(page: PageLayoutKey, style: CardStyle) {
    const prefs = getPrefs();
    const updated: UserPreferences = {
        ...prefs,
        pageLayouts: {
            ...prefs.pageLayouts,
            [page]: style,
        },
    };
    if (page === "index") {
        updated.cardStyle = style;
    }
    setPrefs(updated);
    window.dispatchEvent(
        new CustomEvent("cardStyleChange", {detail: {page, style}})
    );
}

// Session storage for search queries (persists only during browser session)
const CLASSIC_QUERY_KEY = "searchQuery_classic";
const SMART_QUERY_KEY = "searchQuery_smart";

export function getSearchQuery(mode: SearchMode): string {
    try {
        const key = mode === "classic" ? CLASSIC_QUERY_KEY : SMART_QUERY_KEY;
        return sessionStorage.getItem(key) || "";
    } catch {
        return "";
    }
}

export function setSearchQuery(mode: SearchMode, query: string) {
    const key = mode === "classic" ? CLASSIC_QUERY_KEY : SMART_QUERY_KEY;
    if (query) {
        sessionStorage.setItem(key, query);
    } else {
        sessionStorage.removeItem(key);
    }
}
