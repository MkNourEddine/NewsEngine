import React, {createContext, useContext, useEffect, useState} from 'react';
import {User} from 'firebase/auth';
import {
    signInAnonUser,
    subscribeToAuthChanges,
    subscribeToUserData,
    initializeUser
} from '@/lib/firebase';
import {
    getLocalStorage,
    setLocalStorage
} from '@/lib/utils';

interface UserPreferences {
    language: string;
    country: string;
    darkMode: boolean;
    fontSize: number;
    cardStyle: 'grid' | 'list' | 'masonry';
}

interface AuthContextType {
    user: User | null;
    userData: any;
    isLoading: boolean;
    userPreferences: UserPreferences;
    updateUserPreferences: (prefs: Partial<UserPreferences>) => void;
    initializeUserProfile: (language: string, country: string) => Promise<void>;
}

const defaultPreferences: UserPreferences = {
    language: 'English',
    country: 'United States',
    darkMode: window.matchMedia('(prefers-color-scheme: dark)').matches,
    fontSize: 16,
    cardStyle: 'grid'
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({children}) => {
    const [user, setUser] = useState<User | null>(null);
    const [userData, setUserData] = useState<any>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [userPreferences, setUserPreferences] = useState<UserPreferences>(
        getLocalStorage('userPreferences', defaultPreferences)
    );

    useEffect(() => {
        // Listen for auth state changes
        const unsubscribeAuth = subscribeToAuthChanges((user) => {
            setUser(user);
            if (!user) {
                // If not signed in, try to sign in anonymously
                signInAnonUser().catch(error => {
                    console.error("Error signing in anonymously:", error);
                    setIsLoading(false);
                });
            }
        });

        return () => {
            unsubscribeAuth();
        };
    }, []);

    useEffect(() => {
        let unsubscribeUserData: (() => void) | null = null;

        if (user) {
            // Subscribe to user data in the database
            unsubscribeUserData = subscribeToUserData(user.uid, (data) => {
                setUserData(data);
                setIsLoading(false);
            });
        }

        return () => {
            if (unsubscribeUserData) {
                unsubscribeUserData();
            }
        };
    }, [user]);

    // Save preferences to localStorage whenever they change
    useEffect(() => {
        setLocalStorage('userPreferences', userPreferences);

        // Apply dark mode to the document
        if (userPreferences.darkMode) {
            document.documentElement.classList.add('dark');
        } else {
            document.documentElement.classList.remove('dark');
        }

        // Apply font size to the document
        document.documentElement.style.fontSize = `${userPreferences.fontSize}px`;
    }, [userPreferences]);

    const updateUserPreferences = (prefs: Partial<UserPreferences>) => {
        setUserPreferences(prev => ({
            ...prev,
            ...prefs
        }));
    };

    const initializeUserProfile = async (language: string, country: string) => {
        if (user) {
            setIsLoading(true);
            try {
                await initializeUser(user.uid, language, country);
                updateUserPreferences({language, country});
                setIsLoading(false);
            } catch (error) {
                console.error("Error initializing user profile:", error);
                setIsLoading(false);
            }
        }
    };

    return (
        <AuthContext.Provider value={{
            user,
            userData,
            isLoading,
            userPreferences,
            updateUserPreferences,
            initializeUserProfile
        }}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => {
    const context = useContext(AuthContext);
    if (context === undefined) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
};
