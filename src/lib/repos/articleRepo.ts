import {endBefore, get, limitToLast, orderByChild, query, Query, ref} from "firebase/database";
import {ARTICLE, COLLECTIONS} from "@/constants/dbSchema.ts";
import {database} from "@/lib/firebase.ts";

export const fetchArticles = async (
    sourceIds: string[],
    lastDateReceived: number | null = null
) => {
    const limit = 20;
    let q: Query;

    if (lastDateReceived !== null) {
        q = query(
            ref(database, COLLECTIONS.ARTICLES_GLOBAL),
            orderByChild(ARTICLE.DATE_RECEIVED),
            endBefore(lastDateReceived),
            limitToLast(limit)
        );
    } else {
        q = query(
            ref(database, COLLECTIONS.ARTICLES_GLOBAL),
            orderByChild(ARTICLE.DATE_RECEIVED),
            limitToLast(limit)
        );
    }

    const snapshot = await get(q);

    if (!snapshot.exists()) {
        return {
            articles: [],
            lastDateReceived
        };
    }

    // Collect minimal items from articles_global (id, source, dateReceived)
    const batch: Array<{ id: string; sourceId: string; dateReceived: number }> = [];
    let oldest: number | null = null;

    snapshot.forEach(child => {
        const data = child.val();
        const id = child.key as string;
        const sourceId = data.source as string;
        const dateReceived = data.dateReceived as number;

        batch.push({id, sourceId, dateReceived});

        if (oldest === null || dateReceived < oldest) oldest = dateReceived;
    });

    // Filter by the user’s enabled sources
    const filtered = batch.filter(a => sourceIds.includes(a.sourceId));

    // Hydrate each article from articles/{sourceId}/{articleId}
    const fullArticles = await Promise.all(
        filtered.map(async ({id, sourceId}) => {
            const fullSnap = await get(ref(database, `${COLLECTIONS.ARTICLES}/${sourceId}/${id}`));
            const full = fullSnap.val() || {};

            return {id, ...full};
        })
    );

    if (fullArticles.length > 0) {

        fullArticles.sort((a, b) => b.dateReceived - a.dateReceived);

        return {
            articles: fullArticles,
            lastDateReceived: oldest
        };
    }

    // If this batch yielded nothing after filtering, keep paging back
    return fetchArticles(sourceIds, oldest);
};