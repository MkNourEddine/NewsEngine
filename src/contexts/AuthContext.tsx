import React, {createContext, useContext, useEffect, useMemo, useState} from "react";
import type {User as FirebaseUser} from "firebase/auth";
import type Customer from "@/types/Customer.ts";
import type User from "@/types/User.ts";
import {onAuth, signInAnon, linkWithGoogleAccount, signOutUser} from "@/lib/repos/authRepo";
import {createUserData, fetchUserData, subscribeToUserData, initializeUserProfile} from "@/lib/repos/userRepo";
import {fetchCustomerData} from "@/lib/repos/customerRepo";
import {getPrefs, setPrefs, type UserPreferences} from "@/lib/storage/preferences";
import {trackEvent} from "@/lib/firebase.ts";
import {browserName, deviceType} from "react-device-detect";

interface AuthContextType {
    user: FirebaseUser | null;
    userData: User | null;
    customerData: Customer | null;
    isLoading: boolean;

    signInAnonymously: () => Promise<void>;
    linkWithGoogle: () => Promise<void>;
    signOut: () => Promise<void>;
    refreshUserData: () => Promise<void>;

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

    useEffect(() => {
        setPrefs(preferences);
        document.documentElement.classList.toggle("dark", !!preferences.darkMode);
        document.documentElement.style.fontSize = `${preferences.fontSize}px`;
    }, [preferences]);

    useEffect(() => {
        const unsub = onAuth(async (fbUser) => {
            setUser(fbUser);

            if (fbUser) {
                const [u, c] = await Promise.all([
                    fetchUserData(fbUser.uid),
                    fetchCustomerData(fbUser.uid),
                ]);

                if (!u) {
                    await createUserData(fbUser);
                    await initializeUserProfile(fbUser.uid);

                    const userCreated = await fetchUserData(fbUser.uid);

                    setUserData(userCreated);

                    trackEvent('create_user', {
                        language: navigator.language,
                        deviceType,
                        browserName
                    });
                } else {
                    setUserData(u);
                }

                setCustomerData(c);
                setIsLoading(false);
            } else {
                setUserData(null);
                setCustomerData(null);
                setIsLoading(false);
            }
        });
        return () => unsub();
    }, []);

    useEffect(() => {
        if (!isLoading && !user) {
            signInAnon().catch((e) => console.error("Anon sign-in failed", e));
        }
    }, [isLoading, user]);

    useEffect(() => {
        if (!user) return;
        const unsubUser = subscribeToUserData(user.uid, (u) => setUserData(u));
        return () => unsubUser();
    }, [user]);

    const signInAnonymously = async () => {
        setIsLoading(true);
        try {
            await signInAnon();
        } finally {
            setIsLoading(false);
        }
    };

    const linkWithGoogle = async () => {
        if (!user || !user.isAnonymous) return;
        setIsLoading(true);
        try {
            const result = await linkWithGoogleAccount(user);

            if (result?.user) {
                const fresh = await fetchUserData(result.user.uid);
                setUserData(fresh);
            }
        } catch (e) {
            console.error("Link Google failed", e);
        } finally {
            setIsLoading(false);
        }
    };

    const signOut = async () => {
        await signOutUser();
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
            linkWithGoogle,
            signOut,
            refreshUserData,
            preferences,
            updatePreferences,
        }),
        [user, userData, customerData, isLoading, preferences]
    );

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export function useAuth() {
    const ctx = useContext(AuthContext);
    if (!ctx) throw new Error("useAuth must be used within an AuthProvider");
    return ctx;
}
