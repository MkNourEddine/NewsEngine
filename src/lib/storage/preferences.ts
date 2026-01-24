import {isMobile} from "react-device-detect";

export type CardStyle = "grid" | "list" | "masonry";

export type SearchMode = "classic" | "smart";

export interface UserPreferences {
    darkMode: boolean;
    fontSize: number;
    cardStyle: CardStyle;
    searchMode: SearchMode;
    lastSmartSearchQuery?: string;
    lastClassicSearchQuery?: string;
}

export const DEFAULT_PREFERENCES = (): UserPreferences => ({
    darkMode: window.matchMedia?.("(prefers-color-scheme: dark)").matches ?? false,
    fontSize: 16,
    cardStyle: isMobile ? "list" : "grid",
    searchMode: "classic",
    lastSmartSearchQuery: "",
    lastClassicSearchQuery: "",
});

export function getPrefs(): UserPreferences {
    try {
        const raw = localStorage.getItem("userPreferences");
        return raw ? JSON.parse(raw) : DEFAULT_PREFERENCES();
    } catch {
        return DEFAULT_PREFERENCES();
    }
}

export function setPrefs(p: UserPreferences) {
    localStorage.setItem("userPreferences", JSON.stringify(p));
}
