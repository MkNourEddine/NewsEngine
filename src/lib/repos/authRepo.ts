import {
    getAuth,
    signInAnonymously,
    onAuthStateChanged,
    GoogleAuthProvider,
    linkWithPopup,
    signOut
} from "firebase/auth";
import {auth} from "@/lib/firebase";

export const signInAnon = () => signInAnonymously(auth);
export const onAuth = (cb: Parameters<typeof onAuthStateChanged>[1]) => onAuthStateChanged(auth, cb);

export async function linkWithGoogleAccount(user: ReturnType<typeof getAuth>["currentUser"]) {
    if (!user || !user.isAnonymous) return null;
    const provider = new GoogleAuthProvider();
    return linkWithPopup(user, provider);
}

export const signOutUser = () => signOut(auth);
