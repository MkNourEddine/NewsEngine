export type CardStyle = "grid" | "list" | "masonry";

export interface UserPreferences {
    language: string;
    country: string;
    darkMode: boolean;
    fontSize: number;
    cardStyle: CardStyle;
}

export const DEFAULT_PREFERENCES = (): UserPreferences => ({
    language: "English",
    country: "United States",
    darkMode: window.matchMedia?.("(prefers-color-scheme: dark)").matches ?? false,
    fontSize: 16,
    cardStyle: "grid",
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
