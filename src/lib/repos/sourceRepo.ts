import {get, ref} from "firebase/database";
import {COLLECTIONS, Priority} from "@/constants/dbSchema.ts";
import {auth, database} from "@/lib/firebase.ts";
import type Source from "@/types/Source.ts";

/**
 * In-memory cache for all news sources to prevent repeated database queries.
 * Keyed by unique sourceId (e.g. "bbc-news", "20minutos").
 */
const sourcesCache = new Map<string, Source>();

/** Flag indicating whether the full /sources collection has been loaded into memory */
let hasFetchedAll = false;

/** In-flight promise to deduplicate concurrent requests for all sources */
let fetchAllPromise: Promise<Record<string, Source>> | null = null;

/**
 * Ensure Firebase Auth is ready and has an authenticated session before
 * querying nodes that enforce `.read: "auth.uid != null"`.
 */
export async function ensureAuthReady(timeoutMs = 7000): Promise<boolean> {
    if (auth.currentUser) return true;

    try {
        if (typeof auth.authStateReady === "function") {
            await auth.authStateReady();
            if (auth.currentUser) return true;
        }
    } catch {
        // Fallback to onAuthStateChanged listener below
    }

    return new Promise((resolve) => {
        let timer: ReturnType<typeof setTimeout> | null = null;

        const unsub = auth.onAuthStateChanged((user) => {
            if (user) {
                if (timer) clearTimeout(timer);
                unsub();
                resolve(true);
            }
        });

        timer = setTimeout(() => {
            unsub();
            resolve(!!auth.currentUser);
        }, timeoutMs);
    });
}

/**
 * Fetch all available sources from the /sources collection.
 * Uses in-memory cache to avoid repeated network roundtrips.
 *
 * @param forceRefresh If true, forces a network fetch to refresh the cache.
 * @returns Record of sourceId -> Source
 */
export const fetchSources = async (forceRefresh = false): Promise<Record<string, Source>> => {
    // Return cached sources if already loaded and refresh is not requested
    if (hasFetchedAll && !forceRefresh) {
        return getAllSourcesCached();
    }

    // Deduplicate concurrent fetch calls while a request is in flight
    if (fetchAllPromise) {
        return fetchAllPromise;
    }

    fetchAllPromise = (async () => {
        try {
            await ensureAuthReady();

            const sourcesRef = ref(database, COLLECTIONS.SOURCES);
            const snapshot = await get(sourcesRef);

            if (!snapshot.exists()) {
                hasFetchedAll = true;
                return {};
            }

            const data = snapshot.val() as Record<string, Source>;

            // Populate in-memory cache with all sources
            Object.entries(data).forEach(([id, source]) => {
                if (source && typeof source === "object") {
                    sourcesCache.set(id, {
                        ...source,
                        id: source.id || id,
                    });
                }
            });

            hasFetchedAll = true;
            return getAllSourcesCached();
        } catch (error) {
            console.error("Error fetching sources collection:", error);
            throw error;
        } finally {
            fetchAllPromise = null;
        }
    })();

    return fetchAllPromise;
};

/**
 * Fetch default sources (priority === Priority.DEFAULT) for newly registered users.
 * Leverages the in-memory cache so no redundant database query is executed.
 */
export const fetchDefaultSources = async (): Promise<Record<string, Source>> => {
    const all = await fetchSources();
    const defaults: Record<string, Source> = {};

    Object.entries(all).forEach(([id, src]) => {
        if (src.priority === Priority.DEFAULT) {
            defaults[id] = src;
        }
    });

    return defaults;
};

/**
 * Get a single source's metadata by its ID.
 * Returns from in-memory cache immediately if available, otherwise queries /sources/{sourceId}.
 */
export async function getSourceById(sourceId: string): Promise<Source | null> {
    if (!sourceId) return null;

    if (sourcesCache.has(sourceId)) {
        return sourcesCache.get(sourceId)!;
    }

    // If cache hasn't been warmed yet, warming all sources is the fastest and most comprehensive approach
    if (!hasFetchedAll) {
        try {
            await fetchSources();
            if (sourcesCache.has(sourceId)) {
                return sourcesCache.get(sourceId)!;
            }
        } catch (err) {
            console.warn("fetchSources failed when getting source by ID, falling back to individual lookup", err);
        }
    }

    // Fallback: fetch single source node directly if not found in full collection
    try {
        await ensureAuthReady();
        const sourceRef = ref(database, `${COLLECTIONS.SOURCES}/${sourceId}`);
        const snapshot = await get(sourceRef);

        if (!snapshot.exists()) return null;

        const val = snapshot.val() as Source;
        const normalized: Source = {
            ...val,
            id: val.id || sourceId,
        };

        sourcesCache.set(sourceId, normalized);
        return normalized;
    } catch (error) {
        console.error("Error fetching source info by ID:", {sourceId, error});
        throw error;
    }
}

/**
 * Synchronous in-memory lookup for a source.
 * Useful for render loops and memoized selectors where async isn't feasible.
 */
export function getSourceSync(sourceId: string): Source | null {
    if (!sourceId) return null;
    return sourcesCache.get(sourceId) || null;
}

/**
 * Batch fetch multiple sources by their IDs.
 * Returns a map of sourceId -> Source.
 */
export async function getSourcesBatch(sourceIds: string[]): Promise<Record<string, Source>> {
    const uniqueIds = Array.from(new Set(sourceIds.filter(Boolean)));
    const missing = uniqueIds.filter((id) => !sourcesCache.has(id));

    if (missing.length > 0) {
        if (!hasFetchedAll) {
            await fetchSources();
        } else {
            // Fetch any missing individual sources in parallel
            await Promise.all(
                missing.map(async (id) => {
                    try {
                        await getSourceById(id);
                    } catch {
                        // ignore missing individual source error
                    }
                })
            );
        }
    }

    const result: Record<string, Source> = {};
    uniqueIds.forEach((id) => {
        const cached = sourcesCache.get(id);
        if (cached) {
            result[id] = cached;
        }
    });

    return result;
}

/**
 * Return all currently cached sources synchronously as a Record<string, Source>.
 */
export function getAllSourcesCached(): Record<string, Source> {
    const result: Record<string, Source> = {};
    sourcesCache.forEach((source, id) => {
        result[id] = source;
    });
    return result;
}

/**
 * Clear the in-memory cache (primarily for tests or hard reloads).
 */
export function clearSourcesCache(): void {
    sourcesCache.clear();
    hasFetchedAll = false;
    fetchAllPromise = null;
}

/**
 * Legacy aliases for seamless backwards-compatibility across the codebase.
 */
export const getSourceInfoById = getSourceById;
export const getSourceInfoBatch = getSourcesBatch;