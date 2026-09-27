import React, {createContext, useContext, useEffect, useMemo, useState, useCallback} from "react";
import type Source from "@/types/Source";
import {fetchSources, getSourceSync} from "@/lib/repos/sourceRepo";
import {useAuth} from "@/contexts/AuthContext";

interface SourcesContextType {
    /** All news sources from the /sources collection, cached in memory */
    sources: Record<string, Source>;
    /** User's followed sources enriched with full publisher metadata from cached sources */
    userSources: Record<string, Source>;
    /** Quick synchronous lookup for a source by ID */
    getSource: (sourceId: string) => Source | undefined;
    /** Loading indicator for initial sources fetch */
    isLoading: boolean;
    /** Force refresh the in-memory sources cache from the database */
    refreshSources: () => Promise<void>;
}

const SourcesContext = createContext<SourcesContextType | undefined>(undefined);

export const SourcesProvider: React.FC<{ children: React.ReactNode }> = ({children}) => {
    const {user, userData, isLoading: isAuthLoading} = useAuth();
    const [sources, setSources] = useState<Record<string, Source>>({});
    const [isLoading, setIsLoading] = useState<boolean>(true);

    const loadSources = useCallback(async (forceRefresh = false) => {
        try {
            const data = await fetchSources(forceRefresh);
            setSources(data);
        } catch (error) {
            console.error("Error loading sources collection:", error);
        } finally {
            setIsLoading(false);
        }
    }, []);

    // Load sources: as soon as auth resolves or user becomes available
    useEffect(() => {
        if (!isAuthLoading && user) {
            loadSources();
        } else if (!isAuthLoading && !user) {
            setIsLoading(false);
        }
    }, [isAuthLoading, user, loadSources]);

    const refreshSources = useCallback(async () => {
        setIsLoading(true);
        await loadSources(true);
    }, [loadSources]);

    const getSource = useCallback(
        (sourceId: string): Source | undefined => {
            if (!sourceId) return undefined;
            return sources[sourceId] || getSourceSync(sourceId) || undefined;
        },
        [sources]
    );

    // Compute userSources by combining user's followed source IDs with full metadata from /sources
    const userSources = useMemo(() => {
        const rawUserSources = userData?.sources;
        if (!rawUserSources || typeof rawUserSources !== "object") {
            return {};
        }

        const enriched: Record<string, Source> = {};

        Object.entries(rawUserSources).forEach(([sourceId, userPref]) => {
            if (userPref === undefined || userPref === null || userPref === false) return;

            const baseSource = sources[sourceId] || getSourceSync(sourceId);
            const pushNotification = typeof userPref === "object" ? userPref.pushNotification !== false : true;

            if (baseSource) {
                enriched[sourceId] = {
                    ...baseSource,
                    pushNotification,
                };
            } else {
                // Fallback while sources collection is loading or for custom IDs
                enriched[sourceId] = {
                    id: sourceId,
                    name: typeof userPref === "object" && userPref.name ? userPref.name : sourceId,
                    url: typeof userPref === "object" && userPref.url ? userPref.url : "",
                    host: typeof userPref === "object" && userPref.host ? userPref.host : "",
                    icon: typeof userPref === "object" && userPref.icon ? userPref.icon : "",
                    color: typeof userPref === "object" && userPref.color ? userPref.color : "#3366CC",
                    priority: typeof userPref === "object" && userPref.priority ? userPref.priority : 1,
                    pushNotification,
                };
            }
        });

        return enriched;
    }, [userData?.sources, sources]);

    const value = useMemo(
        () => ({
            sources,
            userSources,
            getSource,
            isLoading,
            refreshSources,
        }),
        [sources, userSources, getSource, isLoading, refreshSources]
    );

    return <SourcesContext.Provider value={value}>{children}</SourcesContext.Provider>;
};

export const useSources = (): SourcesContextType => {
    const context = useContext(SourcesContext);
    if (!context) {
        throw new Error("useSources must be used within a SourcesProvider");
    }
    return context;
};
