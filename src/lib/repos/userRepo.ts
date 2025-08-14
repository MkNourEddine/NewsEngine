import {ref, get, set, onValue, Unsubscribe} from "firebase/database";
import type {User as FirebaseUser} from "firebase/auth";
import type User from "@/types/User.ts";
import {database, fetchSources, saveUserSources, addUserKeyword, updateStatistics} from "@/lib/firebase";

export async function createUserData(firebaseUser: FirebaseUser): Promise<User> {
    const today = new Date().toISOString().split("T")[0];
    const u: User = {
        uid: firebaseUser.uid,
        isAnonymous: firebaseUser.isAnonymous,
        sources: {},
        keywords: {},
        dailyCount: {count: 0, date: today},
    };
    if (firebaseUser.email) u.email = firebaseUser.email;
    if (firebaseUser.displayName) u.displayName = firebaseUser.displayName;
    if (firebaseUser.photoURL) u.photoURL = firebaseUser.photoURL;

    await set(ref(database, `users/${firebaseUser.uid}`), u);
    return u;
}

export async function fetchUserData(uid: string): Promise<User | null> {
    const snap = await get(ref(database, `users/${uid}`));
    return snap.exists() ? (snap.val() as User) : null;
}

export function subscribeToUserData(
    uid: string,
    callback: (u: User | null) => void
): Unsubscribe {
    const r = ref(database, `users/${uid}`);
    return onValue(r, (snap) => callback(snap.exists() ? (snap.val() as User) : null));
}

export async function initializeUserProfile(uid: string, language: string, country: string) {
    const allSources = await fetchSources();
    const defaultSources = Object.values(allSources)
        .filter((s: any) => s.priority === 2 && s.lang === language)
        .reduce((acc: any, s: any) => {
            acc[s.id] = {
                ...s,
                pushNotification: true,
                clicks: 0,
                intColor: parseInt(s.color.replace("#", "0x")),
                transparentColor: parseInt(s.color.replace("#", "0xff")),
            };
            return acc;
        }, {});

    await saveUserSources(uid, defaultSources);
    await addUserKeyword(uid, country);
    await updateStatistics(language, country);
}
