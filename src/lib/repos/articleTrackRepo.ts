import {auth} from "@/lib/firebase";

const backendUrl = import.meta.env.VITE_BACKEND_URL;

/**
 * Tracks an article read event to the backend API.
 * Sends sourceId and articleId to /sitemap-track/:sourceId/:articleId
 * Requires an authenticated Firebase user for Bearer token authorization,
 * matching the semantic search pattern.
 *
 * @param sourceId - The source ID of the article
 * @param articleId - The article ID
 * @returns Promise<boolean> indicating whether tracking succeeded
 */
export async function trackArticleRead(
    sourceId: string,
    articleId: string
): Promise<boolean> {
    if (!sourceId || !articleId) {
        console.warn("trackArticleRead: Missing sourceId or articleId", {
            sourceId,
            articleId,
        });
        return false;
    }

    let user = auth.currentUser;

    // If Firebase auth state is still resolving, wait for it
    if (!user && typeof auth.authStateReady === "function") {
        try {
            await auth.authStateReady();
            user = auth.currentUser;
        } catch {
            // ignore
        }
    }

    if (!user) {
        console.warn("trackArticleRead: No authenticated user");
        return false;
    }

    try {
        const token = await user.getIdToken();

        const response = await fetch(
            `${backendUrl}/sitemap-track/${encodeURIComponent(sourceId)}/${encodeURIComponent(articleId)}`,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
            }
        );

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            console.error("trackArticleRead failed:", response.status, errorData);
            return false;
        }

        const data = await response.json().catch(() => ({}));
        return Boolean(data?.success);
    } catch (error) {
        console.error("trackArticleRead error:", error);
        return false;
    }
}
