import {
    getAuth,
    signInAnonymously,
    signInWithPopup,
    onAuthStateChanged,
    GoogleAuthProvider,
    linkWithPopup,
    signOut,
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    sendEmailVerification,
    sendPasswordResetEmail,
    updateProfile,
    EmailAuthProvider,
    linkWithCredential,
} from "firebase/auth";
import {auth} from "@/lib/firebase";

export const signInAnon = () => signInAnonymously(auth);
export const onAuth = (cb: Parameters<typeof onAuthStateChanged>[1]) => onAuthStateChanged(auth, cb);

export async function linkWithGoogleAccount(user: ReturnType<typeof getAuth>["currentUser"]) {
    if (!user || !user.isAnonymous) return null;
    const provider = new GoogleAuthProvider();
    return linkWithPopup(user, provider);
}

export async function signInWithGoogleAccount() {
    const provider = new GoogleAuthProvider();
    return signInWithPopup(auth, provider);
}

export const signOutUser = () => signOut(auth);

export async function signUpWithEmail(email: string, password: string, displayName?: string) {
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    if (displayName) {
        await updateProfile(cred.user, {displayName});
    }
    await sendEmailVerification(cred.user);
    return cred;
}

export async function signInWithEmail(email: string, password: string) {
    return signInWithEmailAndPassword(auth, email, password);
}

export async function resendVerificationEmail() {
    if (!auth.currentUser) throw new Error("No current user");
    return sendEmailVerification(auth.currentUser);
}

export async function requestPasswordReset(email: string) {
    return sendPasswordResetEmail(auth, email);
}

export async function linkWithEmailPassword(
    user: ReturnType<typeof getAuth>["currentUser"],
    email: string,
    password: string,
    displayName?: string
) {
    if (!user || !user.isAnonymous) throw new Error("Link requires an anonymous user session.");
    const cred = EmailAuthProvider.credential(email, password);
    const cred2 = await linkWithCredential(user, cred);
    if (displayName) {
        await updateProfile(cred2.user, {displayName});
    }
    await sendEmailVerification(cred2.user);
    return cred2;
}