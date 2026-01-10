import {auth} from "@/lib/firebase";

const backendUrl = import.meta.env.VITE_BACKEND_URL;

export interface SemanticSearchResult {
    key: string;
    source: string;
    title: string;
    score: number;
    dateReceived: number;
}

export interface SemanticSearchResponse {
    results: SemanticSearchResult[];
}

/**
 * Performs a semantic search using the article title(s).
 * Requires authenticated user for Bearer token.
 *
 * @param queries - Array of search queries (article titles), max 5
 * @returns Array of semantic search results
 */
export async function performSemanticSearch(queries: string[]): Promise<SemanticSearchResult[]> {
    const user = auth.currentUser;

    if (!user) {
        console.warn("Semantic search: No authenticated user");
        return [];
    }

    try {
        const token = await user.getIdToken();

        const response = await fetch(`${backendUrl}/related-articles`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${token}`,
            },
            body: JSON.stringify({queries}),
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            console.error("Semantic search failed:", response.status, errorData);
            return [];
        }

        const data: SemanticSearchResponse = await response.json();

        return data.results || [];
    } catch (error) {
        console.error("Semantic search error:", error);
        return [];
    }
}

export interface ConfigurableSearchOptions {
    maxResults?: number;      // maps to top_k (1-50, default 10)
    recencyBoost?: number;    // maps to recency_weight (0-1, default 0.2)
}

/**
 * Performs a configurable semantic search.
 * Requires authenticated user for Bearer token.
 *
 * @param queries - Array of search queries, max 5
 * @param options - Optional configuration for maxResults and recencyBoost
 * @returns Array of semantic search results
 */
export async function performConfigurableSemanticSearch(
    queries: string[],
    options?: ConfigurableSearchOptions
): Promise<SemanticSearchResult[]> {
    const user = auth.currentUser;

    if (!user) {
        console.warn("Semantic search: No authenticated user");
        return [];
    }

    try {
        const token = await user.getIdToken();

        const body = {
            queries,
            top_k: options?.maxResults ?? 10,
            recency_weight: options?.recencyBoost ?? 0.2,
        };

        const response = await fetch(`${backendUrl}/semantic-search`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${token}`,
            },
            body: JSON.stringify(body),
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            console.error("Semantic search failed:", response.status, errorData);
            return [];
        }

        const data: SemanticSearchResponse = await response.json();

        return data.results || [];
    } catch (error) {
        console.error("Semantic search error:", error);
        return [];
    }
}
