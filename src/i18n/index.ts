/**
 * Build-time i18n core module.
 *
 * Reads VITE_LANG at build time and exports the matching translation
 * map plus helpers. Tree-shaking ensures only the active language's
 * strings end up in the final bundle.
 */
import type {Translations} from "./types";
import en from "./en";

// ── Resolve language from build-time env ────────────────────────────
export type SupportedLang = "en" | "fr" | "es" | "ar";

export const currentLang: SupportedLang =
    (import.meta.env.VITE_LANG as SupportedLang) || "en";

export const isRTL = currentLang === "ar";

// ── Language metadata ───────────────────────────────────────────────
// Country flag SVGs (inline data URIs – renders on all platforms incl. Windows)
const FLAGS: Record<string, string> = {
    // 🇺🇸 US flag (matches locale en-US)
    en: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 190 100"><rect width="190" height="100" fill="#B22234"/><g fill="#fff"><rect y="7.69" width="190" height="7.69"/><rect y="23.08" width="190" height="7.69"/><rect y="38.46" width="190" height="7.69"/><rect y="53.85" width="190" height="7.69"/><rect y="69.23" width="190" height="7.69"/><rect y="84.62" width="190" height="7.69"/></g><rect width="76" height="53.85" fill="#3C3B6E"/><g fill="#fff" font-size="4.5" font-family="serif"><text x="6" y="8">★</text><text x="19" y="8">★</text><text x="32" y="8">★</text><text x="45" y="8">★</text><text x="58" y="8">★</text><text x="71" y="8">★</text><text x="12.5" y="17">★</text><text x="25.5" y="17">★</text><text x="38.5" y="17">★</text><text x="51.5" y="17">★</text><text x="64.5" y="17">★</text><text x="6" y="26">★</text><text x="19" y="26">★</text><text x="32" y="26">★</text><text x="45" y="26">★</text><text x="58" y="26">★</text><text x="71" y="26">★</text><text x="12.5" y="35">★</text><text x="25.5" y="35">★</text><text x="38.5" y="35">★</text><text x="51.5" y="35">★</text><text x="64.5" y="35">★</text><text x="6" y="44">★</text><text x="19" y="44">★</text><text x="32" y="44">★</text><text x="45" y="44">★</text><text x="58" y="44">★</text><text x="71" y="44">★</text><text x="12.5" y="53">★</text><text x="25.5" y="53">★</text><text x="38.5" y="53">★</text><text x="51.5" y="53">★</text><text x="64.5" y="53">★</text></g></svg>`,
    // 🇫🇷 French tricolor
    fr: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 3 2"><rect width="1" height="2" fill="#002395"/><rect x="1" width="1" height="2" fill="#fff"/><rect x="2" width="1" height="2" fill="#ED2939"/></svg>`,
    // 🇪🇸 Spanish flag
    es: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 3 2"><rect width="3" height="2" fill="#c60b1e"/><rect y=".5" width="3" height="1" fill="#ffc400"/></svg>`,
    // 🇸🇦 Saudi Arabia flag (matches locale ar-SA)
    ar: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 120"><rect width="180" height="120" fill="#006C35"/><g fill="#fff" transform="translate(90,45)"><text text-anchor="middle" font-size="22" font-family="serif" dy=".35em">لا إله إلا الله</text></g><g fill="#fff" transform="translate(90,85)"><rect x="-30" y="-5" width="60" height="3" rx="1"/><rect x="-30" y="-5" width="3" height="14" rx="1"/><rect x="27" y="-5" width="3" height="14" rx="1"/><rect x="-20" y="2" width="3" height="7" rx="1"/><rect x="17" y="2" width="3" height="7" rx="1"/><path d="M-8 9 Q0 -5 8 9" fill="none" stroke="#fff" stroke-width="2"/></g></svg>`,
};

export function getFlagDataUri(code: string): string {
    const svg = FLAGS[code] || FLAGS.en;
    return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

export interface LangMeta {
    code: SupportedLang;
    name: string;        // native name
    flag: string;        // SVG data URI
    dir: "ltr" | "rtl";
    locale: string;      // BCP-47
    domain: string;      // full domain
}

export const languages: LangMeta[] = [
    {code: "en", name: "English", flag: getFlagDataUri("en"), dir: "ltr", locale: "en-US", domain: "newsengine.co"},
    {code: "fr", name: "Français", flag: getFlagDataUri("fr"), dir: "ltr", locale: "fr-FR", domain: "fr.newsengine.co"},
    {code: "es", name: "Español", flag: getFlagDataUri("es"), dir: "ltr", locale: "es-ES", domain: "es.newsengine.co"},
    {code: "ar", name: "العربية", flag: getFlagDataUri("ar"), dir: "rtl", locale: "ar-SA", domain: "ar.newsengine.co"},
];

export const currentLangMeta = languages.find(l => l.code === currentLang)!;

// ── Load translations (lazy, build-time resolved) ──────────────────
let _translations: Translations = en; // default fallback

// Dynamic import resolved at build-time by Vite
const loadTranslations = async (): Promise<Translations> => {
    switch (currentLang) {
        case "fr":
            return (await import("./fr")).default;
        case "es":
            return (await import("./es")).default;
        case "ar":
            return (await import("./ar")).default;
        default:
            return en;
    }
};

// Eagerly resolved — safe because Vite resolves the import statically
let _loaded = false;
const _loadPromise = loadTranslations().then(tr => {
    _translations = tr;
    _loaded = true;
});

/**
 * Synchronous translation lookup.
 * Falls back to English if key is missing or translations haven't loaded.
 */
export function t(key: keyof Translations): string {
    return _translations[key] ?? en[key] ?? key;
}

/**
 * Wait for translations to be ready (useful in main.tsx before render).
 */
export async function waitForTranslations(): Promise<void> {
    if (!_loaded) await _loadPromise;
}
