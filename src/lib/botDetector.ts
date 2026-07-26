/**
 * Bot / Crawler / Automated Browser / AI Agent Detector
 *
 * Five detection layers (cheapest → most expensive):
 *  1. User-Agent string matching (known bots, crawlers, AI agents)
 *  2. navigator.webdriver flag (Puppeteer, Playwright, Selenium)
 *  3. Missing browser APIs (headless Chrome, PhantomJS)
 *  4. Screen & window anomalies (headless environments)
 *  5. Interaction heuristic (no real human input within 10 s)
 *
 * Result is computed once, cached, and reused for the session.
 */

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type DetectionResult =
    | { isBot: false }
    | { isBot: true; name: string };

// ---------------------------------------------------------------------------
// 1. User-Agent bot patterns
//    Each entry is [regex, snake_case name used as the analytics event].
// ---------------------------------------------------------------------------

const UA_BOT_PATTERNS: [RegExp, string][] = [
    // ── Search engine crawlers ──────────────────────────────────────────
    [/Googlebot/i, 'googlebot'],
    [/Googlebot-Image/i, 'googlebot_image'],
    [/Googlebot-Video/i, 'googlebot_video'],
    [/Googlebot-News/i, 'googlebot_news'],
    [/Storebot-Google/i, 'storebot_google'],
    [/Google-InspectionTool/i, 'google_inspection_tool'],
    [/GoogleOther/i, 'google_other'],
    [/Google-Extended/i, 'google_extended'],
    [/APIs-Google/i, 'apis_google'],
    [/AdsBot-Google/i, 'adsbot_google'],
    [/Mediapartners-Google/i, 'mediapartners_google'],
    [/FeedFetcher-Google/i, 'feedfetcher_google'],
    [/Bingbot/i, 'bingbot'],
    [/BingPreview/i, 'bing_preview'],
    [/msnbot/i, 'msnbot'],
    [/Slurp/i, 'yahoo_slurp'],
    [/DuckDuckBot/i, 'duckduckbot'],
    [/Baiduspider/i, 'baiduspider'],
    [/YandexBot/i, 'yandexbot'],
    [/YandexImages/i, 'yandex_images'],
    [/Sogou/i, 'sogou'],
    [/Exabot/i, 'exabot'],
    [/ia_archiver/i, 'ia_archiver'],
    [/archive\.org_bot/i, 'archive_org_bot'],

    // ── AI / LLM bots ──────────────────────────────────────────────────
    [/ChatGPT-User/i, 'chatgpt_user'],
    [/GPTBot/i, 'gptbot'],
    [/OAI-SearchBot/i, 'oai_searchbot'],
    [/ClaudeBot/i, 'claudebot'],
    [/Claude-Web/i, 'claude_web'],
    [/Anthropic/i, 'anthropic'],
    [/PerplexityBot/i, 'perplexitybot'],
    [/Bytespider/i, 'bytespider'],
    [/Cohere-ai/i, 'cohere_ai'],
    [/YouBot/i, 'youbot'],
    [/Google-Extended/i, 'google_extended'],
    [/Meta-ExternalAgent/i, 'meta_external_agent'],
    [/Meta-ExternalFetcher/i, 'meta_external_fetcher'],
    [/FacebookBot/i, 'facebookbot'],
    [/Applebot/i, 'applebot'],
    [/Applebot-Extended/i, 'applebot_extended'],
    [/Diffbot/i, 'diffbot'],
    [/Timpibot/i, 'timpibot'],
    [/Omgilibot/i, 'omgilibot'],
    [/Omgili/i, 'omgili'],
    [/Amazonbot/i, 'amazonbot'],
    [/PetalBot/i, 'petalbot'],
    [/Kangaroo Bot/i, 'kangaroo_bot'],

    // ── SEO / marketing / monitoring tools ──────────────────────────────
    [/AhrefsBot/i, 'ahrefsbot'],
    [/SemrushBot/i, 'semrushbot'],
    [/MJ12bot/i, 'mj12bot'],
    [/DotBot/i, 'dotbot'],
    [/BLEXBot/i, 'blexbot'],
    [/DataForSeoBot/i, 'dataforseobot'],
    [/Screaming Frog/i, 'screaming_frog'],
    [/Rogerbot/i, 'rogerbot'],
    [/Uptimebot/i, 'uptimebot'],
    [/UptimeRobot/i, 'uptimerobot'],
    [/StatusCake/i, 'statuscake'],
    [/Pingdom/i, 'pingdom'],
    [/Site24x7/i, 'site24x7'],
    [/GTmetrix/i, 'gtmetrix'],
    [/PaperLiBot/i, 'paperlibot'],
    [/Embedly/i, 'embedly'],
    [/ZoominfoBot/i, 'zoominfobot'],
    [/IonCrawl/i, 'ioncrawl'],
    [/Grapeshot/i, 'grapeshot'],
    [/NetcraftSurveyAgent/i, 'netcraft'],
    [/CriteoBot/i, 'criteobot'],

    // ── Social / messaging previews ─────────────────────────────────────
    [/Twitterbot/i, 'twitterbot'],
    [/LinkedInBot/i, 'linkedinbot'],
    [/Slackbot/i, 'slackbot'],
    [/TelegramBot/i, 'telegrambot'],
    [/WhatsApp/i, 'whatsapp'],
    [/Discordbot/i, 'discordbot'],
    [/SkypeUriPreview/i, 'skype_preview'],
    [/vkShare/i, 'vk_share'],
    [/Pinterestbot/i, 'pinterestbot'],
    [/Snapchat/i, 'snapchat'],
    [/redditbot/i, 'redditbot'],

    // ── Headless browsers / automation frameworks ───────────────────────
    [/HeadlessChrome/i, 'headless_chrome'],
    [/PhantomJS/i, 'phantomjs'],
    [/Selenium/i, 'selenium'],
    [/Puppeteer/i, 'puppeteer'],
    [/Playwright/i, 'playwright'],
    [/Nightmare/i, 'nightmare'],
    [/CasperJS/i, 'casperjs'],
    [/SlimerJS/i, 'slimerjs'],

    // ── Generic scrapers / libraries ────────────────────────────────────
    [/python-requests/i, 'python_requests'],
    [/python-urllib/i, 'python_urllib'],
    [/aiohttp/i, 'aiohttp'],
    [/httpx/i, 'httpx'],
    [/scrapy/i, 'scrapy'],
    [/curl\//i, 'curl'],
    [/wget\//i, 'wget'],
    [/libwww-perl/i, 'libwww_perl'],
    [/Go-http-client/i, 'go_http_client'],
    [/Java\//i, 'java_http'],
    [/Apache-HttpClient/i, 'apache_http_client'],
    [/okhttp/i, 'okhttp'],
    [/axios/i, 'axios'],
    [/node-fetch/i, 'node_fetch'],
    [/undici/i, 'undici'],
    [/got\//i, 'got'],

    // ── Catch-all generic indicators ────────────────────────────────────
    [/bot\b/i, 'unknown_bot'],
    [/crawl/i, 'unknown_crawler'],
    [/spider/i, 'unknown_spider'],
    [/scraper/i, 'unknown_scraper'],
];

// ---------------------------------------------------------------------------
// 2–4. Synchronous environment checks
// ---------------------------------------------------------------------------

function checkUserAgent(): string | null {
    const ua = navigator.userAgent || '';
    for (const [pattern, name] of UA_BOT_PATTERNS) {
        if (pattern.test(ua)) return name;
    }
    return null;
}

function checkWebdriver(): boolean {
    return !!(navigator as any).webdriver;
}

function checkMissingApis(): boolean {
    try {
        // Real browsers have navigator.plugins (even if empty) and multiple languages
        if (navigator.plugins && navigator.plugins.length === 0 &&
            navigator.languages && navigator.languages.length === 0) {
            return true;
        }
        // Chrome-specific object missing in headless environments
        if (!(window as any).chrome && /Chrome/.test(navigator.userAgent)) {
            return true;
        }
    } catch {
        // Accessing these APIs threw — likely a restricted environment
        return true;
    }
    return false;
}

function checkScreenAnomalies(): boolean {
    try {
        if (window.outerWidth === 0 && window.outerHeight === 0) return true;
        if (screen.colorDepth === 0) return true;
    } catch {
        return true;
    }
    return false;
}

// ---------------------------------------------------------------------------
// 5. Interaction heuristic (async)
//    Resolves `true` if a real human event is detected, `false` after timeout.
// ---------------------------------------------------------------------------

function waitForInteraction(timeoutMs = 10_000): Promise<boolean> {
    return new Promise((resolve) => {
        const events = ['mousemove', 'touchstart', 'keydown', 'scroll', 'click', 'pointerdown'] as const;
        let settled = false;

        const cleanup = () => {
            for (const evt of events) {
                window.removeEventListener(evt, onInteraction, {capture: true});
            }
        };

        const onInteraction = () => {
            if (settled) return;
            settled = true;
            cleanup();
            resolve(true);
        };

        for (const evt of events) {
            window.addEventListener(evt, onInteraction, {capture: true, passive: true, once: true});
        }

        setTimeout(() => {
            if (settled) return;
            settled = true;
            cleanup();
            resolve(false);
        }, timeoutMs);
    });
}

// ---------------------------------------------------------------------------
// Cached result
// ---------------------------------------------------------------------------

let cachedResult: DetectionResult | null = null;
let detectionPromise: Promise<DetectionResult> | null = null;

/**
 * Detect whether the current visitor is a bot or a real human.
 * The result is computed once and cached for the lifetime of the page.
 */
export function detectVisitor(): Promise<DetectionResult> {
    if (cachedResult) return Promise.resolve(cachedResult);
    if (detectionPromise) return detectionPromise;

    detectionPromise = (async (): Promise<DetectionResult> => {
        // Layer 1: User-Agent
        const uaMatch = checkUserAgent();
        if (uaMatch) {
            cachedResult = {isBot: true, name: uaMatch};
            return cachedResult;
        }

        // Layer 2: Webdriver flag
        if (checkWebdriver()) {
            cachedResult = {isBot: true, name: 'automated_browser'};
            return cachedResult;
        }

        // Layer 3: Missing APIs
        if (checkMissingApis()) {
            cachedResult = {isBot: true, name: 'headless_browser'};
            return cachedResult;
        }

        // Layer 4: Screen anomalies
        if (checkScreenAnomalies()) {
            cachedResult = {isBot: true, name: 'headless_environment'};
            return cachedResult;
        }

        // Layer 5: Interaction heuristic
        const hadInteraction = await waitForInteraction(10_000);
        if (!hadInteraction) {
            cachedResult = {isBot: true, name: 'suspected_bot'};
            return cachedResult;
        }

        // All checks passed — real human
        cachedResult = {isBot: false};
        return cachedResult;
    })();

    return detectionPromise;
}
