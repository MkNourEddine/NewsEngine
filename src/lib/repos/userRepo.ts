import {ref, get, set, onValue, Unsubscribe, remove, update} from "firebase/database";
import type {User as FirebaseUser} from "firebase/auth";
import type User from "@/types/User.ts";
import {database} from "@/lib/firebase";
import {COLLECTIONS, USER} from "@/constants/dbSchema.ts";
import {updateLanguageStatistics} from "@/lib/repos/statisticsRepo.ts";
import {fetchDefaultSources, fetchSources} from "@/lib/repos/sourceRepo.ts";
import {currentLangMeta} from "@/i18n";
import md5 from "md5";

export async function initializeUserProfile(uid: string) {
    const defaultSources = await fetchDefaultSources();
    const language = currentLangMeta.name;

    let targetSources = Object.values(defaultSources).filter((src: any) => src.lang === language);

    // Fallback if no default sources found for the language
    if (targetSources.length === 0) {
        const allSources = await fetchSources();
        targetSources = Object.values(allSources).filter((src: any) => src.lang === language);
    }
    if (targetSources.length === 0) {
        targetSources = Object.values(defaultSources);
    }

    const userSources = targetSources.reduce((acc: any, src: any) => {
        acc[src.id] = {
            id: src.id,
            pushNotification: true
        };
        return acc;
    }, {});

    const userSourcesRef = ref(database, `${COLLECTIONS.USERS}/${uid}/${USER.SOURCES}`);
    await set(userSourcesRef, userSources);

    try {
        await updateLanguageStatistics(language);
    } catch (statErr) {
        console.warn("Could not update language statistics:", statErr);
    }
}

export async function updateUserData(firebaseUser: FirebaseUser) {

    const createdAtStr = firebaseUser.metadata.creationTime;
    const createdAt = createdAtStr ? new Date(createdAtStr).getTime() : null;

    const lastSignInStr = firebaseUser.metadata.lastSignInTime;
    const lastSignIn = lastSignInStr ? new Date(lastSignInStr).getTime() : null;

    const providerData = firebaseUser.providerData[0];

    const isAnonymous = firebaseUser.isAnonymous;
    const providerId = providerData ? providerData.providerId : null;
    const displayName = providerData ? providerData.displayName || firebaseUser.displayName || "Anonymous" : null;
    const email = providerData ? providerData.email || firebaseUser.email || null : null;
    const photoURL = providerData ? providerData.photoURL || firebaseUser.photoURL || null : null;
    const phoneNumber = providerData ? providerData.phoneNumber || null : null;
    const emailVerified = email ? firebaseUser.emailVerified : null;

    const userData = {
        createdAt,
        lastSignIn,
        isAnonymous,
        providerId,
        displayName,
        email,
        photoURL,
        phoneNumber,
        emailVerified
    };

    const userRef = ref(database, `${COLLECTIONS.USERS}/${firebaseUser.uid}`);

    await update(userRef, userData);
}

export async function resetUserData(userId: string) {
    try {
        await remove(ref(database, `${COLLECTIONS.USERS}/${userId}/${USER.SOURCES}`));
        await remove(ref(database, `${COLLECTIONS.USERS}/${userId}/${USER.KEYWORDS}`));

        return true;
    } catch (err) {
        console.error("Error resetting user data:", err);
        throw err;
    }
}

export async function userExists(uid: string): Promise<boolean> {
    const snap = await get(ref(database, `${COLLECTIONS.USERS}/${uid}`));
    return snap.exists();
}

export async function fetchUserData(uid: string): Promise<User | null> {
    const snap = await get(ref(database, `${COLLECTIONS.USERS}/${uid}`));
    return snap.exists() ? (snap.val() as User) : null;
}

export function subscribeToUserData(
    uid: string,
    callback: (u: User | null) => void
): Unsubscribe {
    const r = ref(database, `${COLLECTIONS.USERS}/${uid}`);
    return onValue(r, (snap) => callback(snap.exists() ? (snap.val() as User) : null));
}

export const saveUserSources = async (userId: string, sources: any) => {
    try {
        // Sanitize sources to ensure ONLY { id, pushNotification } is saved per source.
        // Strips any publisher metadata (name, url, host, icon, color, lang, priority)
        const sanitizedSources: Record<string, { id: string; pushNotification: boolean }> = {};
        if (sources && typeof sources === "object") {
            Object.entries(sources).forEach(([sourceId, val]: [string, any]) => {
                if (val !== undefined && val !== null && val !== false) {
                    const pushNotification = typeof val === "object" ? val.pushNotification !== false : true;
                    sanitizedSources[sourceId] = {
                        id: sourceId,
                        pushNotification,
                    };
                }
            });
        }

        const userSourcesRef = ref(database, `${COLLECTIONS.USERS}/${userId}/${USER.SOURCES}`);
        await set(userSourcesRef, sanitizedSources);
        return true;
    } catch (error) {
        console.error("Error saving user sources:", error);
        throw error;
    }
};

export const addUserKeyword = async (
    userId: string,
    keyword: string,
    pushNotification = true
) => {
    try {
        const keywordId = md5(keyword.toLowerCase().trim());

        const keywordRef = ref(
            database,
            `${COLLECTIONS.USERS}/${userId}/${USER.KEYWORDS}/${keywordId}`
        );

        const snapshot = await get(keywordRef);

        if (snapshot.exists()) {
            return;
        }

        const newKeyword = {
            keyword,
            pushNotification,
            createdAt: Date.now()
        };

        await set(keywordRef, newKeyword);
    } catch (error) {
        console.error("Error adding user keyword:", error);
        throw error;
    }
};

export const deleteUserKeyword = async (userId: string, keywordId: string) => {
    try {
        const keywordRef = ref(
            database,
            `${COLLECTIONS.USERS}/${userId}/${USER.KEYWORDS}/${keywordId}`
        );

        await remove(keywordRef);
    } catch (error) {
        console.error("Error deleting user keyword:", error);
        throw error;
    }
};

export const updateUserKeywordNotification = async (
    userId: string,
    keywordId: string,
    pushNotification: boolean
) => {
    try {
        const keywordRef = ref(
            database,
            `${COLLECTIONS.USERS}/${userId}/${USER.KEYWORDS}/${keywordId}`
        );

        await update(keywordRef, {pushNotification});
    } catch (error) {
        console.error("Error updating pushNotification for keyword:", error);
        throw error;
    }
};