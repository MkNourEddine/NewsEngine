import {ref, get, set, onValue, Unsubscribe, remove, update} from "firebase/database";
import type {User as FirebaseUser} from "firebase/auth";
import type User from "@/types/User.ts";
import {database} from "@/lib/firebase";
import {COLLECTIONS, USER} from "@/constants/dbSchema.ts";
import {updateLanguageStatistics} from "@/lib/repos/statisticsRepo.ts";
import {fetchDefaultSources} from "@/lib/repos/sourceRepo.ts";
import {detectBrowserLanguage} from "@/lib/utils.ts";
import md5 from "md5";

export async function createUserData(firebaseUser: FirebaseUser) {
    const today = new Date().toISOString().split("T")[0];

    const user: User = {
        isAnonymous: firebaseUser.isAnonymous,
        dailyCount: {count: 0, date: today},
    };

    await set(ref(database, `${COLLECTIONS.USERS}/${firebaseUser.uid}`), user);
}

export async function initializeUserProfile(uid: string) {
    const defaultSources = await fetchDefaultSources();

    const language = detectBrowserLanguage();

    const userSources = Object.values(defaultSources)
        .filter((src: any) => src.lang === language)
        .reduce((acc: any, src: any) => {
            acc[src.id] = {
                ...src,
                pushNotification: true
            };
            return acc;
        }, {});

    const userSourcesRef = ref(database, `${COLLECTIONS.USERS}/${uid}/${USER.SOURCES}`);
    await set(userSourcesRef, userSources);

    await updateLanguageStatistics(language);
}

export async function updateUserData(firebaseUser: FirebaseUser) {

    const providerData = firebaseUser.providerData[0];

    if (!providerData) return;

    const userData = {
        isAnonymous: firebaseUser.isAnonymous,
        providerId: providerData.providerId,
        displayName: providerData.displayName || firebaseUser.displayName || "Anonymous",
        email: providerData.email || firebaseUser.email || null,
        photoURL: providerData.photoURL || firebaseUser.photoURL || null,
        phoneNumber: providerData.phoneNumber || null,
        emailVerified: firebaseUser.emailVerified,
        lastLogin: new Date().toISOString(),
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
        const userSourcesRef = ref(database, `${COLLECTIONS.USERS}/${userId}/${USER.SOURCES}`);
        await set(userSourcesRef, sources);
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