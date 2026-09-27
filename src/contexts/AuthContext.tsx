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
    linkWithEmailPassword,
} from "@/lib/repos/authRepo";
import {
    updateUserData,
    fetchUserData,
    subscribeToUserData,
    initializeUserProfile, userExists,
} from "@/lib/repos/userRepo";
import {fetchCustomerData} from "@/lib/repos/customerRepo";
import {getPrefs, setPrefs, type UserPreferences} from "@/lib/storage/preferences";
import {trackEvent} from "@/lib/firebase.ts";
import {friendlyAuthMessage} from "@/lib/authErrorMessages";

interface AuthContextType {
    user: FirebaseUser | null;
    userData: User | null;
    customerData: Customer | null;
    isLoading: boolean;
    signInAnonymously: () => Promise<void>;
    googleContinue: () => Promise<void>;
    googleLinkGuest: () => Promise<void>;
    signOut: () => Promise<void>;
    refreshUserData: () => Promise<void>;
    emailSignIn: (email: string, password: string) => Promise<void>;
    emailSignUp: (email: string, password: string, displayName?: string) => Promise<void>;
    emailLinkGuest: (email: string, password: string, displayName?: string) => Promise<void>;
    sendVerification: () => Promise<void>;
    resetPassword: (email: string) => Promise<void>;
    lastAuthError?: string;
    popupBlocked?: boolean;
    lastInfo?: string;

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
    const [lastInfo, setLastInfo] = useState<string | undefined>();

    useEffect(() => {
        setPrefs(preferences);
        document.documentElement.classList.toggle("dark", !!preferences.darkMode);
        document.documentElement.style.fontSize = `${preferences.fontSize}px`;
    }, [preferences]);

    // Primary auth listener: create/init profile for new users, ensure anonymous guest sessions
    useEffect(() => {
        const unsub = onAuth(async (fbUser) => {
            if (fbUser) {
                setIsLoading(true);
                try {
                    const userNotExists = !(await userExists(fbUser.uid));

                    if (userNotExists) {
                        await initializeUserProfile(fbUser.uid);
                        trackEvent('create_user');
                    }

                    await updateUserData(fbUser);

                    const [u, c] = await Promise.all([fetchUserData(fbUser.uid), fetchCustomerData(fbUser.uid)]);

                    setUserData(u);
                    setCustomerData(c);
                    setUser(fbUser);
                } catch (err) {
                    console.error("Error setting up user session:", err);
                    setUser(fbUser);
                } finally {
                    setIsLoading(false);
                }
            } else {
                setUser(null);
                setUserData(null);
                setCustomerData(null);
                setIsLoading(true);

                try {
                    await signInAnon();
                    // onAuth will trigger with the new user and complete the profile setup
                } catch (e) {
                    console.error("Anon sign-in failed", e);
                    setIsLoading(false);
                }
            }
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
            await signInAnon();
        } catch (e) {
            console.error("Anon sign-in failed", e);
            setIsLoading(false);
        }
    };

    const googleContinue = async () => {
        setIsLoading(true);
        setLastAuthError(undefined);
        setPopupBlocked(false);
        setLastInfo(undefined);
        try {
            const result = await signInWithGoogleAccount();
            if (result?.user) {
                await updateUserData(result.user);
                trackEvent("google_sign_in");
            }
        } catch (error: any) {
            if (error?.code === "auth/popup-blocked") setPopupBlocked(true);
            setLastAuthError(friendlyAuthMessage(error?.code, "We couldn’t sign you in with Google."));
            console.error("Google sign-in error:", error);
        } finally {
            setIsLoading(false);
        }
    };

    const googleLinkGuest = async () => {
        if (!user || !user.isAnonymous) return googleContinue();
        setIsLoading(true);
        setLastAuthError(undefined);
        setPopupBlocked(false);
        setLastInfo(undefined);
        try {
            const result = await linkWithGoogleAccount(user);
            if (result?.user) {
                await updateUserData(result.user);
                trackEvent("google_link");
                setLastInfo("Your guest data is now linked to your Google account.");
            }
        } catch (error: any) {
            if (error?.code === "auth/popup-blocked") setPopupBlocked(true);
            setLastAuthError(friendlyAuthMessage(error?.code, "We couldn’t link to Google."));
            console.warn("Google link error:", error);
        } finally {
            setIsLoading(false);
        }
    };

    const emailLinkGuest = async (email: string, password: string, displayName?: string) => {
        if (!user || !user.isAnonymous) {
            return emailSignIn(email, password);
        }
        setIsLoading(true);
        setLastAuthError(undefined);
        setLastInfo(undefined);
        try {
            const result = await linkWithEmailPassword(user, email, password, displayName);
            if (result?.user) {
                await updateUserData(result.user);
                trackEvent("email_link");
                setLastInfo("Your data is now saved to your email.\nWe’ve sent a verification email. Please check your inbox.");
            }
        } catch (e: any) {
            // Important guidance when the email already belongs to another account
            // Firebase typically throws "auth/credential-already-in-use" here.
            console.warn("Email link error:", e);
            setLastAuthError(
                friendlyAuthMessage(
                    e?.code,
                    "We couldn’t link this email. If this email already has an account, try signing in instead."
                )
            );
        } finally {
            setIsLoading(false);
        }
    };

    const emailSignIn = async (email: string, password: string) => {
        setIsLoading(true);
        setLastAuthError(undefined);
        setLastInfo(undefined);
        try {
            const cred = await signInWithEmail(email, password);
            if (cred?.user) await updateUserData(cred.user);
            trackEvent("email_sign_in");
        } catch (e: any) {
            console.error("Sign-in failed", e);
            setLastAuthError(friendlyAuthMessage(e?.code, "Sign-in failed. Please try again."));
        } finally {
            setIsLoading(false);
        }
    };

    const emailSignUp = async (email: string, password: string, displayName?: string) => {
        setIsLoading(true);
        setLastAuthError(undefined);
        setLastInfo(undefined);
        try {
            const cred = await signUpWithEmail(email, password, displayName);
            if (cred?.user) await updateUserData(cred.user);
            trackEvent("email_sign_up");
            setLastInfo("We’ve sent a verification email. Please check your inbox.");
        } catch (e: any) {
            console.error("Sign-up failed", e);
            setLastAuthError(friendlyAuthMessage(e?.code, "Sign-up failed. Please try again."));
        } finally {
            setIsLoading(false);
        }
    };

    const sendVerification = async () => {
        try {
            await resendVerificationEmail();
            trackEvent("email_verification_sent");
            setLastInfo("Verification email sent.");
        } catch (e: any) {
            console.error("Failed to send verification email", e);
            setLastAuthError("We couldn’t send the verification email. Please try again.");
        }
    };

    const resetPassword = async (email: string) => {
        try {
            await requestPasswordReset(email);
            trackEvent("password_reset_requested");
            setLastInfo("We’ve sent a reset link.");
        } catch (e: any) {
            console.error("Failed to send reset email", e);
            setLastAuthError("We couldn’t send the reset email. Please try again.");
        }
    };

    const signOut = async () => {
        setIsLoading(true);
        setLastAuthError(undefined);
        setLastInfo(undefined);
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
            googleContinue,
            googleLinkGuest,
            emailLinkGuest,
            signOut,
            refreshUserData,
            emailSignIn,
            emailSignUp,
            sendVerification,
            resetPassword,
            lastAuthError,
            popupBlocked,
            lastInfo,
            preferences,
            updatePreferences,
        }),
        [user, userData, customerData, isLoading, lastAuthError, popupBlocked, lastInfo, preferences]
    );

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export function useAuth() {
    const ctx = useContext(AuthContext);
    if (!ctx) throw new Error("useAuth must be used within an AuthProvider");
    return ctx;
}
