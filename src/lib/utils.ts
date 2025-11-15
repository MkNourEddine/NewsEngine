import {clsx, type ClassValue} from "clsx";
import {twMerge} from "tailwind-merge";
import {LANGUAGE, LANGUAGE_MAP} from "@/constants/dbSchema.ts";
import Article from "@/types/Article.ts";
import dayjs from "dayjs";

export function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs));
}

// Format date for display
type DateString = string | null | undefined;

export function formatDate(primary?: DateString, fallback?: DateString): string {
    const locale = navigator.language || "en-US";

    const formatOptions: Intl.DateTimeFormatOptions = {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    };

    // Try to format the primary date (e.g. datePub)
    if (primary) {
        const trimmed = primary.trim();
        if (trimmed) {
            const parsed = new Date(trimmed);

            if (!Number.isNaN(parsed.getTime())) {
                if (parsed.getFullYear() > 2000) {
                    return new Intl.DateTimeFormat(locale, formatOptions).format(parsed);
                }
            }
        }
    }

    // If primary is invalid/sentinel/missing → return fallback AS-IS (no conversion)
    return fallback?.trim();
}

// Generate a readable relative time (e.g., "yesterday", "2 hours ago")
export function getRelativeTime(dateInput: number | string | null | undefined): string | null {

    if (dateInput == null) return null;

    const numeric = typeof dateInput === "string" ? Number(dateInput) : dateInput;

    if (!Number.isFinite(numeric)) {
        return null;
    }

    // Let dayjs try to parse the input
    const date = dayjs(numeric);

    // If not parseable, return original value
    if (!date.isValid()) {
        return null;
    }

    const now = dayjs();

    // We only expect past times, but guard against future just in case.
    let diffInSeconds = now.diff(date, 'second');
    if (diffInSeconds < 0) diffInSeconds = 0;

    const rtf = new Intl.RelativeTimeFormat(navigator.language, {
        numeric: 'auto', // this is what gives you "yesterday", "last year", etc.
    });

    if (diffInSeconds < 60) {
        return rtf.format(-diffInSeconds, 'second');
    }

    const diffInMinutes = now.diff(date, 'minute');
    if (diffInMinutes < 60) {
        return rtf.format(-diffInMinutes, 'minute');
    }

    const diffInHours = now.diff(date, 'hour');
    if (diffInHours < 24) {
        return rtf.format(-diffInHours, 'hour');
    }

    const diffInDays = now.diff(date, 'day');
    if (diffInDays < 30) {
        // For 1 day difference, this becomes -1 'day' -> "yesterday" in most locales
        return rtf.format(-diffInDays, 'day');
    }

    const diffInMonths = now.diff(date, 'month');
    if (diffInMonths < 12) {
        return rtf.format(-diffInMonths, 'month');
    }

    const diffInYears = now.diff(date, 'year');
    return rtf.format(-diffInYears, 'year');
}

// Check if an article contains a keyword
export function articleContainsKeyword(article: Article, keyword: string): boolean {
    const searchText = keyword.toLowerCase();

    // Check title
    if (article.title && article.title.toLowerCase().includes(searchText)) {
        return true;
    }

    // Check section
    if (article.section && article.section.toLowerCase().includes(searchText)) {
        return true;
    }

    // Check author
    if (article.author && article.author.toLowerCase().includes(searchText)) {
        return true;
    }

    // Check text content
    if (article.trailText && article.trailText.toLowerCase().includes(searchText)) {
        return true;
    }

    // Check text content
    if (article.text && article.text.toLowerCase().includes(searchText)) {
        return true;
    }

    return false;
}

// Generate a hex color with specific opacity
export function hexToRgba(hex: string, opacity: number = 1): string {
    // Remove the hash if it exists
    hex = hex.replace('#', '');

    // Parse the hex values
    const r = parseInt(hex.substring(0, 2), 16);
    const g = parseInt(hex.substring(2, 4), 16);
    const b = parseInt(hex.substring(4, 6), 16);

    // Return as rgba
    return `rgba(${r}, ${g}, ${b}, ${opacity})`;
}

export const detectBrowserLanguage = (): string => {
    const browserLang = navigator.language.split("-")[0].toLowerCase();
    return LANGUAGE_MAP[browserLang] || LANGUAGE.English;
};
