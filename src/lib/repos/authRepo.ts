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
    // Trigger verification immediately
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
