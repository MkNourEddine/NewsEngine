import {initializeApp} from "firebase/app";
import {getAnalytics, logEvent} from "firebase/analytics";
import {
    getDatabase,
    ref,
    set,
    get,
    onValue,
    query,
    limitToLast,
    orderByChild,
    update,
    endBefore,
    Query
} from "firebase/database";
import {
    getAuth,
    signInAnonymously,
    onAuthStateChanged,
    User
} from "firebase/auth";
import {ARTICLE, COLLECTIONS, USER} from "@/constants/dbSchema.ts";

const firebaseConfig = {
    apiKey: "AIzaSyXXXXXXXXXXXXXXXXXXXXXXXXXXXX",
    authDomain: "your-firebase-project.firebaseapp.com",
    databaseURL: "https://your-project-default-rtdb.firebaseio.com",
    projectId: "your-firebase-project",
    storageBucket: "your-firebase-project.appspot.com",
    messagingSenderId: "000000000000",
    appId: "1:000000000000:web:0000000000000000000000"
};

const analyticsConfig = {
    apiKey: "AIzaSyYYYYYYYYYYYYYYYYYYYYYYYYYYYY",
    authDomain: "your-analytics-project.firebaseapp.com",
    projectId: "your-analytics-project",
    storageBucket: "your-analytics-project.firebasestorage.app",
    messagingSenderId: "111111111111",
    appId: "1:111111111111:web:1111111111111111111111",
    measurementId: "G-XXXXXXXXXX"
};

const app = initializeApp(firebaseConfig);
const database = getDatabase(app);
const auth = getAuth(app);

const analyticsApp = initializeApp(analyticsConfig, "analytics-app");
const analytics = getAnalytics(analyticsApp);

export const trackEvent = (eventName: string, params?: object) => {
    logEvent(analytics, eventName, params);
};

export const signInAnonUser = async () => {
    try {
        return await signInAnonymously(auth);
    } catch (error) {
        console.error("Error signing in anonymously:", error);
        throw error;
    }
};

export const subscribeToAuthChanges = (callback: (user: User | null) => void) => {
    return onAuthStateChanged(auth, callback);
};

export const fetchSources = async () => {
    try {
        const sourcesRef = ref(database, COLLECTIONS.SOURCES);
        const snapshot = await get(sourcesRef);
        if (snapshot.exists()) {
            return snapshot.val();
        }
        return {};
    } catch (error) {
        console.error("Error fetching sources:", error);
        throw error;
    }
};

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
        filtered.map(async ({id, sourceId, dateReceived}) => {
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

export const subscribeToUserData = (userId: string, callback: (data: any) => void) => {
    const userRef = ref(database, `${COLLECTIONS.USERS}/${userId}`);
    return onValue(userRef, (snapshot) => {
        if (snapshot.exists()) {
            callback(snapshot.val());
        } else {
            callback(null);
        }
    });
};

export const saveUserSources = async (userId: string, sources: any) => {
    try {
        const userSourcesRef = ref(database, `${COLLECTIONS.USERS}/${userId}/${USER.SOURCES}`);
        await set(userSourcesRef, sources);
        return true;
    } catch (error) {
        console.error("Error saving user sources:", error);
        throw error;
    }
};

export const saveUserKeywords = async (userId: string, keywords: any) => {
    try {
        const userKeywordsRef = ref(database, `${COLLECTIONS.USERS}/${userId}/${USER.KEYWORDS}`);
        await set(userKeywordsRef, keywords);
        return true;
    } catch (error) {
        console.error("Error saving user keywords:", error);
        throw error;
    }
};

export const addUserKeyword = async (userId: string, keyword: string, pushNotification = true) => {
    try {
        const keywordsRef = ref(database, `${COLLECTIONS.USERS}/${userId}/${USER.KEYWORDS}`);
        const snapshot = await get(keywordsRef);

        const newKeyword = {
            keyword,
            pushNotification
        };

        if (snapshot.exists()) {
            const keywordId = `-${Date.now()}`;
            await update(keywordsRef, {
                [keywordId]: newKeyword
            });
            return keywordId;
        } else {
            const keywordId = `-${Date.now()}`;
            await set(keywordsRef, {
                [keywordId]: newKeyword
            });
            return keywordId;
        }
    } catch (error) {
        console.error("Error adding user keyword:", error);
        throw error;
    }
};

export const updateStatistics = async (language: string, country: string) => {
    try {
        const statsRef = ref(database, COLLECTIONS.STATISTICS);
        const snapshot = await get(statsRef);
        const stats = snapshot.exists() ? snapshot.val() : {language: {}, country: {}};

        if (!stats.language) stats.language = {};
        stats.language[language] = (stats.language[language] || 0) + 1;

        if (!stats.country) stats.country = {};
        if (!stats.country[language]) stats.country[language] = {};
        stats.country[language][country] = (stats.country[language][country] || 0) + 1;

        await set(statsRef, stats);
        return true;
    } catch (error) {
        console.error("Error updating statistics:", error);
        throw error;
    }
};

export const initializeUser = async (userId: string, language: string, country: string) => {
    try {
        const allSources = await fetchSources();
        const defaultSources = Object.values(allSources)
            .filter((source: any) => source.priority === 2 && source.lang === language)
            .reduce((acc: any, source: any) => {
                acc[source.id] = {
                    ...source,
                    pushNotification: true,
                    clicks: 0,
                    intColor: parseInt(source.color.replace('#', '0x')),
                    transparentColor: parseInt(source.color.replace('#', '0xff'))
                };
                return acc;
            }, {});

        await saveUserSources(userId, defaultSources);

        await addUserKeyword(userId, country);

        await updateStatistics(language, country);

        return true;
    } catch (error) {
        console.error("Error initializing user:", error);
        throw error;
    }
};

export {
    app,
    analytics,
    database,
    auth
};
