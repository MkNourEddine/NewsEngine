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
 * The headline is encoded into an embedding on the client side,
 * then sent to the API for FAISS similarity search.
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

    // Wait for the model if it's still loading
    if (!isModelReady() && !hasModelFailed()) {
        await waitForModel();
    }

    if (hasModelFailed()) {
        throw new Error('EMBEDDING_UNAVAILABLE');
    }

    try {
        const token = await user.getIdToken();
        const embedding = await encodeHeadline(headline);

        const response = await fetch(`${backendUrl}/related-articles`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${token}`,
            },
            body: JSON.stringify({embedding}),
        });

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            console.error("Semantic search failed:", response.status, errorData);
            return [];
        }

        const data: SemanticSearchResponse = await response.json();

        return data.results || [];
    } catch (error) {
        if (error instanceof Error && error.message === 'EMBEDDING_UNAVAILABLE') {
            throw error;
        }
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
 * The headline is encoded into an embedding on the client side,
 * then sent to the API with configurable search parameters.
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

    // Wait for the model if it's still loading
    if (!isModelReady() && !hasModelFailed()) {
        await waitForModel();
    }

    if (hasModelFailed()) {
        throw new Error('EMBEDDING_UNAVAILABLE');
    }

    try {
        const token = await user.getIdToken();
        const embedding = await encodeHeadline(headline);

        const body = {
            embedding,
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
        if (error instanceof Error && error.message === 'EMBEDDING_UNAVAILABLE') {
            throw error;
        }
        console.error("Semantic search error:", error);
        return [];
    }
}
