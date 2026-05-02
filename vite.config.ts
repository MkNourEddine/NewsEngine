import {defineConfig} from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import type {Plugin} from "vite";

// ── i18n HTML transform plugin ────────────────────────────────────────
// Replaces placeholders in index.html at build/dev time so the correct
// lang, dir, SEO metadata, and language-detection script are injected.
function i18nHtmlPlugin(): Plugin {
    const lang = process.env.VITE_LANG || "en";
    const isRTL = lang === "ar";
    const dir = isRTL ? "rtl" : "ltr";

    const domainMap: Record<string, string> = {
        en: "newsengine.co",
        fr: "fr.newsengine.co",
        es: "es.newsengine.co",
        ar: "ar.newsengine.co",
    };

    const siteUrl = `https://${domainMap[lang] || domainMap.en}`;

    // ── Per-language SEO metadata ───────────────────────────────────
    const metaByLang: Record<string, {
        title: string;
        desc: string;
        keywords: string;
        ogLocale: string;
        ogImageAlt: string;
        noscript: string;
    }> = {
        en: {
            title: "News Engine - Global News Aggregator",
            desc: "News Engine is a modern news aggregator bringing you the latest global news from diverse sources, personalized to your interests.",
            keywords: "news aggregator, global news aggregator, real-time news, live news updates, personalized news app, multilingual news, world news today, breaking news alerts, news from multiple sources, customizable news feed, AI news search, semantic news search, news app with push notifications, international news in English, best news aggregator app 2026",
            ogLocale: "en_US",
            ogImageAlt: "News Engine — latest global headlines",
            noscript: "News Engine works best with JavaScript enabled. Explore the latest headlines across World, Business, Technology, Sports, and more.",
        },
        fr: {
            title: "News Engine - Agrégateur d'actualités mondial",
            desc: "News Engine est un agrégateur d'actualités moderne qui vous apporte les dernières nouvelles du monde entier, personnalisées selon vos centres d'intérêt.",
            keywords: "agrégateur d'actualités, actualités mondiales, news en temps réel, alertes infos, application de news personnalisée, actualités multilingues, nouvelles du monde, fil d'actualités personnalisable, recherche d'actualités par IA, notifications push, agrégateur de presse en ligne 2026",
            ogLocale: "fr_FR",
            ogImageAlt: "News Engine — les dernières actualités mondiales",
            noscript: "News Engine fonctionne mieux avec JavaScript activé. Explorez les derniers titres dans les rubriques Monde, Économie, Technologie, Sport et plus encore.",
        },
        es: {
            title: "News Engine - Agregador de noticias global",
            desc: "News Engine es un agregador de noticias moderno que te trae las últimas noticias del mundo de diversas fuentes, personalizadas según tus intereses.",
            keywords: "agregador de noticias, noticias globales, noticias en tiempo real, alertas de noticias, app de noticias personalizada, noticias multilingüe, noticias del mundo hoy, noticias de última hora, noticias de múltiples fuentes, feed de noticias personalizable, búsqueda de noticias con IA, notificaciones push, mejor agregador de noticias 2026",
            ogLocale: "es_ES",
            ogImageAlt: "News Engine — los últimos titulares del mundo",
            noscript: "News Engine funciona mejor con JavaScript habilitado. Explora los últimos titulares en Mundo, Economía, Tecnología, Deportes y más.",
        },
        ar: {
            title: "News Engine - مُجمِّع الأخبار العالمي",
            desc: "News Engine هو مُجمِّع أخبار حديث يقدم لك آخر الأخبار العالمية من مصادر متنوعة، مخصصة حسب اهتماماتك.",
            keywords: "مجمع أخبار, أخبار عالمية, أخبار فورية, تنبيهات أخبار, تطبيق أخبار مخصص, أخبار متعددة اللغات, أخبار العالم اليوم, أخبار عاجلة, أخبار من مصادر متعددة, خلاصة أخبار قابلة للتخصيص, بحث أخبار بالذكاء الاصطناعي, إشعارات فورية, أفضل مجمع أخبار 2026",
            ogLocale: "ar_SA",
            ogImageAlt: "News Engine — آخر العناوين الإخبارية العالمية",
            noscript: "يعمل News Engine بشكل أفضل مع تفعيل JavaScript. استعرض آخر العناوين في أقسام العالم والاقتصاد والتكنولوجيا والرياضة والمزيد.",
        },
    };

    const meta = metaByLang[lang] || metaByLang.en;

    // hreflang alternate links for SEO
    const hreflangTags = Object.entries(domainMap)
        .map(([code, domain]) =>
            `<link rel="alternate" hreflang="${code}" href="https://${domain}/" />`
        )
        .join("\n    ");

    // Language detection + redirect script (only on English / root domain)
    const langDetectScript = lang === "en"
        ? `<script>
    (function(){
      var p = new URLSearchParams(window.location.search);
      var l = p.get('setLang');
      if (l) {
        localStorage.setItem('news_engine_lang', l);
        p.delete('setLang');
        var ns = p.toString() ? '?' + p.toString() : '';
        window.history.replaceState({}, document.title, window.location.pathname + ns + window.location.hash);
      }
      var s=localStorage.getItem('news_engine_lang');
      var m={fr:'fr.newsengine.co',es:'es.newsengine.co',ar:'ar.newsengine.co'};
      if(s&&s!=='en'&&m[s]){window.location.replace('https://'+m[s]+window.location.pathname+window.location.search+window.location.hash);return;}
      if(!s){
        var b=(navigator.language||'').slice(0,2).toLowerCase();
        if(m[b]){localStorage.setItem('news_engine_lang',b);window.location.replace('https://'+m[b]+window.location.pathname+window.location.search+window.location.hash);return;}
        localStorage.setItem('news_engine_lang','en');
      }
    })();
    </script>`
        : `<script>
    (function(){
      var p = new URLSearchParams(window.location.search);
      var l = p.get('setLang');
      if (l) {
        localStorage.setItem('news_engine_lang', l);
        p.delete('setLang');
        var ns = p.toString() ? '?' + p.toString() : '';
        window.history.replaceState({}, document.title, window.location.pathname + ns + window.location.hash);
      } else {
        localStorage.setItem('news_engine_lang','${lang}');
      }
    })();
    </script>`;

    return {
        name: "i18n-html-transform",
        transformIndexHtml: {
            order: "pre",
            handler(html) {
                return html
                    .replace(/%VITE_LANG%/g, lang)
                    .replace(/%VITE_DIR%/g, dir)
                    .replace(/%SITE_URL%/g, siteUrl)
                    .replace(/%CANONICAL_URL%/g, `${siteUrl}/`)
                    .replace(/%META_TITLE%/g, meta.title)
                    .replace(/%META_DESC%/g, meta.desc)
                    .replace(/%META_KEYWORDS%/g, meta.keywords)
                    .replace(/%OG_LOCALE%/g, meta.ogLocale)
                    .replace(/%OG_IMAGE_ALT%/g, meta.ogImageAlt)
                    .replace(/%NOSCRIPT_TEXT%/g, meta.noscript)
                    .replace("<!-- %HREFLANG_TAGS% -->", hreflangTags)
                    .replace("<!-- %LANG_DETECT_SCRIPT% -->", langDetectScript);
            },
        },
    };
}

// https://vitejs.dev/config/
export default defineConfig(() => ({
    server: {
        host: "::",
        port: 8080,
    },
    plugins: [
        i18nHtmlPlugin(),
        react(),
    ],
    resolve: {
        alias: {
            "@": path.resolve(__dirname, "./src"),
        },
    },
    define: {
        global: {},
    },
    optimizeDeps: {
        include: ['buffer'],
    }
}));