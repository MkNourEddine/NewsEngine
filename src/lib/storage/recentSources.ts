const RECENT_SOURCES_KEY = "news_engine_recent_sources";
const MAX_RECENT = 20;

export function getRecentSourceIds(): string[] {
    try {
        const raw = localStorage.getItem(RECENT_SOURCES_KEY);
        if (!raw) return [];
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [];
    } catch {
        return [];
    }
}

export function recordRecentSourceId(sourceId: string): string[] {
    if (!sourceId) return getRecentSourceIds();
    try {
        const current = getRecentSourceIds();
        const next = [sourceId, ...current.filter((id) => id !== sourceId)].slice(0, MAX_RECENT);
        localStorage.setItem(RECENT_SOURCES_KEY, JSON.stringify(next));
        return next;
    } catch {
        return [];
    }
}
