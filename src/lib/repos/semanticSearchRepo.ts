import {auth} from "@/lib/firebase";
import {encodeHeadline, isModelReady, hasModelFailed, waitForModel} from "@/lib/semanticEmbedding";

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
 * Performs a semantic search using a single article headline.
 * If the client NLP model is loaded and ready, it encodes the headline into an embedding locally.
 * If the model is still loading or unavailable, it falls back to text-based search.
 * Requires authenticated user for Bearer token.
 *
 * @param headline - The article headline to search for
 * @returns Array of semantic search results
 */
export async function performSemanticSearch(headline: string): Promise<SemanticSearchResult[]> {
    const user = auth.currentUser;

    if (!user) {
        console.warn("Semantic search: No authenticated user");
        return [];
    }

    try {
        const token = await user.getIdToken();
        let body: any;

        if (isModelReady()) {
            try {
                const embedding = await encodeHeadline(headline);
                body = { embedding };
            } catch (err) {
                console.warn("Client embedding failed, falling back to text-based search:", err);
                body = { text: headline };
            }
        } else {
            body = { text: headline };
        }

        const response = await fetch(`${backendUrl}/related-articles`, {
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

export interface ConfigurableSearchOptions {
    maxResults?: number;      // maps to top_k (1-50, default 10)
    recencyBoost?: number;    // maps to recency_weight (0-1, default 0.2)
}

/**
 * Performs a configurable semantic search using a single headline.
 * If the client NLP model is loaded and ready, it encodes the headline into an embedding locally.
 * If the model is still loading or unavailable, it falls back to text-based search.
 * Requires authenticated user for Bearer token.
 *
 * @param headline - The search query headline
 * @param options - Optional configuration for maxResults and recencyBoost
 * @returns Array of semantic search results
 */
export async function performConfigurableSemanticSearch(
    headline: string,
    options?: ConfigurableSearchOptions
): Promise<SemanticSearchResult[]> {
    const user = auth.currentUser;

    if (!user) {
        console.warn("Semantic search: No authenticated user");
        return [];
    }

    try {
        const token = await user.getIdToken();
        const top_k = options?.maxResults ?? 10;
        const recency_weight = options?.recencyBoost ?? 0.2;
        let body: any;

        if (isModelReady()) {
            try {
                const embedding = await encodeHeadline(headline);
                body = { embedding, top_k, recency_weight };
            } catch (err) {
                console.warn("Client embedding failed, falling back to text-based search:", err);
                body = { text: headline, top_k, recency_weight };
            }
        } else {
            body = { text: headline, top_k, recency_weight };
        }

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
