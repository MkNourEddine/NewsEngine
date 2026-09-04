import {isMobile} from "react-device-detect";

export type CardStyle = "grid" | "list";

export type SearchMode = "classic" | "smart";

export interface UserPreferences {
    darkMode: boolean;
    fontSize: number;
    cardStyle: CardStyle;
    searchMode: SearchMode;
}

export const DEFAULT_PREFERENCES = (): UserPreferences => ({
    darkMode: window.matchMedia?.("(prefers-color-scheme: dark)").matches ?? false,
    fontSize: 16,
    cardStyle: isMobile ? "list" : "grid",
    searchMode: "classic",
});

export function getPrefs(): UserPreferences {
    try {
        const raw = localStorage.getItem("userPreferences");
        if (!raw) return DEFAULT_PREFERENCES();
        const parsed = JSON.parse(raw);
        if (parsed.cardStyle !== "grid" && parsed.cardStyle !== "list") {
            parsed.cardStyle = isMobile ? "list" : "grid";
        }
        return parsed;
    } catch {
        return DEFAULT_PREFERENCES();
    }
}

export function setPrefs(p: UserPreferences) {
    localStorage.setItem("userPreferences", JSON.stringify(p));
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
