import type Source from "@/types/Source";
import {getFlagDataUri} from "@/i18n";

/**
 * Single source of truth for supported languages.
 * To add a new language, simply add a key-value pair here:
 *   Key: The exact string stored in the database for `source.lang` (e.g., "English", "Español", "Français", "العربية")
 *   Value: The corresponding language code used in the `articles_lang/{code}` collection (e.g., "en", "es", "fr", "ar")
 */
export const SUPPORTED_LANGUAGES = {
    "English": "en",
    "Español": "es",
    "Français": "fr",
    "العربية": "ar",
} as const;

export type SupportedLanguageName = keyof typeof SUPPORTED_LANGUAGES;
export type SupportedLanguageCode = typeof SUPPORTED_LANGUAGES[SupportedLanguageName];

export interface LanguageConfig {
    name: SupportedLanguageName;
    code: SupportedLanguageCode;
    flag: string;
    dir?: "ltr" | "rtl";
}

/**
 * Precomputed list of language configurations derived automatically from SUPPORTED_LANGUAGES.
 */
export const LANGUAGE_CONFIGS: LanguageConfig[] = (
    Object.entries(SUPPORTED_LANGUAGES) as [SupportedLanguageName, SupportedLanguageCode][]
).map(([name, code]) => ({
    name,
    code,
    flag: getFlagDataUri(code),
    dir: (code === "ar" || code === "he" || code === "fa" || code === "ur") ? "rtl" : "ltr",
}));

export const FILTER_LANGUAGES = LANGUAGE_CONFIGS;

/**
 * Array of all supported language codes: ["en", "es", "fr", "ar", ...]
 */
export const VALID_LANGUAGE_CODES: string[] = Object.values(SUPPORTED_LANGUAGES);

/**
 * Fast lookup map from code -> source language name ("en" -> "English", "ar" -> "العربية")
 */
export const CODE_TO_NAME_MAP: Record<string, SupportedLanguageName> = (
    Object.entries(SUPPORTED_LANGUAGES) as [SupportedLanguageName, SupportedLanguageCode][]
).reduce((acc, [name, code]) => {
    acc[code] = name;
    return acc;
}, {} as Record<string, SupportedLanguageName>);

/**
 * Checks if a given language code is valid.
 */
export function isValidLanguageCode(code: string | null | undefined): boolean {
    if (!code) return false;
    return VALID_LANGUAGE_CODES.includes(code.toLowerCase());
}

/**
 * Determines whether a source matches the selected language filter.
 *
 * Rules:
 * 1. If targetLangCode is null (or "All"), all sources match.
 * 2. If targetLangCode is selected, source.lang (which always matches a key in SUPPORTED_LANGUAGES)
 *    is mapped to its code and checked against targetLangCode.
 */
export function isSourceMatchingLanguage(
    source: Source | null | undefined,
    targetLangCode: string | null
): boolean {
    if (!targetLangCode) return true;
    if (!source || !source.lang) return false;

    const sourceLangRaw = source.lang.trim();

    // 1. Direct exact lookup in SUPPORTED_LANGUAGES (e.g. "English" -> "en")
    const mappedCode = (SUPPORTED_LANGUAGES as Record<string, string>)[sourceLangRaw];
    if (mappedCode) {
        return mappedCode === targetLangCode;
    }

    // 2. Direct match fallback in case source.lang is already the code (e.g. "en")
    const trimmedLower = sourceLangRaw.toLowerCase();
    if (trimmedLower === targetLangCode.toLowerCase()) {
        return true;
    }

    // 3. Case-insensitive lookup against SUPPORTED_LANGUAGES keys (e.g. "english" -> "en")
    for (const [name, code] of Object.entries(SUPPORTED_LANGUAGES)) {
        if (name.toLowerCase() === trimmedLower) {
            return code === targetLangCode;
        }
    }

    return false;
}

/**
 * Get display label for a language code (e.g., "en" -> "English", "ar" -> "العربية").
 */
export function getLanguageLabel(code: string | null | undefined): string {
    if (!code) return "All";
    return CODE_TO_NAME_MAP[code] || code;
}
