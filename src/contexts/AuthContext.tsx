import React, {createContext, useContext, useEffect, useMemo, useState} from "react";
import type {User as FirebaseUser} from "firebase/auth";
import type Customer from "@/types/Customer.ts";
import type User from "@/types/User.ts";
import {
    onAuth,
    signInAnon,
    linkWithGoogleAccount,
    signOutUser,
    signInWithGoogleAccount,
    signInWithEmail,
    signUpWithEmail,
    requestPasswordReset,
    resendVerificationEmail,
} from "@/lib/repos/authRepo";
import {
    createUserData,
    fetchUserData,
    subscribeToUserData,
    initializeUserProfile,
    updateUserData
} from "@/lib/repos/userRepo";
import {fetchCustomerData} from "@/lib/repos/customerRepo";
import {getPrefs, setPrefs, type UserPreferences} from "@/lib/storage/preferences";
import {trackEvent} from "@/lib/firebase.ts";

interface AuthContextType {
    user: FirebaseUser | null;
    userData: User | null;
    customerData: Customer | null;
    isLoading: boolean;

    signInAnonymously: () => Promise<void>;
    linkOrSignInWithGoogle: () => Promise<void>;
    signOut: () => Promise<void>;
    refreshUserData: () => Promise<void>;

    emailSignIn: (email: string, password: string) => Promise<void>;
    emailSignUp: (email: string, password: string, displayName?: string) => Promise<void>;
    sendVerification: () => Promise<void>;
    resetPassword: (email: string) => Promise<void>;
    lastAuthError?: string;
    popupBlocked?: boolean;

    preferences: UserPreferences;
    updatePreferences: (p: Partial<UserPreferences>) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({children}) => {
    const [user, setUser] = useState<FirebaseUser | null>(null);
    const [userData, setUserData] = useState<User | null>(null);
    const [customerData, setCustomerData] = useState<Customer | null>(null);
    const [isLoading, setIsLoading] = useState(true);

    const [preferences, setPreferences] = useState<UserPreferences>(getPrefs());
    const [lastAuthError, setLastAuthError] = useState<string | undefined>();
    const [popupBlocked, setPopupBlocked] = useState(false);

    useEffect(() => {
        setPrefs(preferences);
        document.documentElement.classList.toggle("dark", !!preferences.darkMode);
        document.documentElement.style.fontSize = `${preferences.fontSize}px`;
    }, [preferences]);

    // Primary auth listener: create/init profile for new users, ensure anonymous guest sessions
    useEffect(() => {
        const unsub = onAuth(async (fbUser) => {
            setIsLoading(true);

            if (fbUser) {
                const [u, c] = await Promise.all([fetchUserData(fbUser.uid), fetchCustomerData(fbUser.uid)]);

                if (!u) {
                    await createUserData(fbUser);
                    await initializeUserProfile(fbUser.uid);

                    const userCreated = await fetchUserData(fbUser.uid);

                    setUserData(userCreated);

                    trackEvent('create_user');
                } else {
                    setUserData(u);
                }

                setCustomerData(c);
                setUser(fbUser);
            } else {
                setUser(null);
                setUserData(null);
                setCustomerData(null);

                await signInAnonymously();
            }

            setIsLoading(false);
        });
        return () => unsub();
    }, []);

    // Live-sync user data
    useEffect(() => {
        if (!user) return;
        const unsubUser = subscribeToUserData(user.uid, (u) => setUserData(u));
        return () => unsubUser();
    }, [user]);

    const signInAnonymously = async () => {
        setIsLoading(true);
        try {
            await signInAnon().catch((e) => console.error("Anon sign-in failed", e));
        } finally {
            setIsLoading(false);
        }
    };

    const linkOrSignInWithGoogle = async () => {
        if (!user || !user.isAnonymous) return;
        setIsLoading(true);
        setLastAuthError(undefined);
        setPopupBlocked(false);

        try {
            const result = await linkWithGoogleAccount(user);

            if (result?.user) {
                await updateUserData(result.user);
                trackEvent("google_link");
            }
        } catch (error: any) {
            if (error?.code === "auth/credential-already-in-use") {
                console.warn("⚠️ Google account already linked elsewhere");

                try {

                    await signOutUser();

                    const result = await signInWithGoogleAccount();

                    if (result?.user) {
                        await updateUserData(result.user);
                        trackEvent("google_signIn");
                    }
                } catch (error2: any) {
                    if (error2?.code === "auth/popup-blocked") {
                        // Surface hint so UI can nudge user to allow popups
                        setPopupBlocked(true);
                        setLastAuthError("Popup was blocked. Please allow popups and try again.");
                    } else {
                        console.error("❌ Unexpected error during Google sign-in:", error2);
                        setLastAuthError("Unexpected Google sign-in error");
                    }
                }
            } else if (error?.code === "auth/popup-blocked") {
                // Surface hint so UI can nudge user to allow popups
                setPopupBlocked(true);
                setLastAuthError("Popup was blocked. Please allow popups and try again.");
            } else {
                console.error("❌ Unexpected error linking Google:", error);
                setLastAuthError("Unexpected error linking Google");
            }
        } finally {
            setIsLoading(false);
        }
    };

    const emailSignIn = async (email: string, password: string) => {
        setIsLoading(true);
        setLastAuthError(undefined);
        try {
            const cred = await signInWithEmail(email, password);
            if (cred?.user) await updateUserData(cred.user);
            trackEvent("email_sign_in");
        } catch (e: any) {
            console.error("❌ Sign-in failed", e);
            setLastAuthError("Sign-in failed");
        } finally {
            setIsLoading(false);
        }
    };

    const emailSignUp = async (email: string, password: string, displayName?: string) => {
        setIsLoading(true);
        setLastAuthError(undefined);
        try {
            const cred = await signUpWithEmail(email, password, displayName);
            if (cred?.user) await updateUserData(cred.user);
            trackEvent("email_sign_up");
            // Note: verification email is sent in signUpWithEmail
        } catch (e: any) {
            console.error("❌ Sign-up failed", e);
            setLastAuthError("Sign-up failed");
        } finally {
            setIsLoading(false);
        }
    };

    const sendVerification = async () => {
        try {
            await resendVerificationEmail();
            trackEvent("email_verification_sent");
        } catch (e: any) {
            console.error("❌ Failed to send verification email", e);
            setLastAuthError("Failed to send verification email");
        }
    };

    const resetPassword = async (email: string) => {
        try {
            await requestPasswordReset(email);
            trackEvent("password_reset_requested");
        } catch (e: any) {
            console.error("❌ Failed to send reset email", e);
            setLastAuthError("Failed to send reset email");
        }
    };

    const signOut = async () => {
        setIsLoading(true);
        await signOutUser();
        trackEvent("sign_out");
    };

    const refreshUserData = async () => {
        if (!user) return;
        const [u, c] = await Promise.all([fetchUserData(user.uid), fetchCustomerData(user.uid)]);
        setUserData(u);
        setCustomerData(c);
    };

    const updatePreferences = (p: Partial<UserPreferences>) => {
        setPreferences((prev) => ({...prev, ...p}));
    };

    const value = useMemo<AuthContextType>(
        () => ({
            user,
            userData,
            customerData,
            isLoading,
            signInAnonymously,
            linkOrSignInWithGoogle,
            signOut,
            refreshUserData,
            emailSignIn,
            emailSignUp,
            sendVerification,
            resetPassword,
            lastAuthError,
            popupBlocked,
            preferences,
            updatePreferences,
        }),
        [user, userData, customerData, isLoading, lastAuthError, popupBlocked, preferences]
    );

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export function useAuth() {
    const ctx = useContext(AuthContext);
    if (!ctx) throw new Error("useAuth must be used within an AuthProvider");
    return ctx;
}
