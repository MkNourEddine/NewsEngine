import {initializeApp} from "firebase/app";
import {Analytics, getAnalytics, logEvent} from "firebase/analytics";
import {
    getDatabase
} from "firebase/database";
import {
    getAuth
} from "firebase/auth";
import {detectVisitor} from "./botDetector";
import {currentLang} from "@/i18n";

const firebaseConfig = {
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
    databaseURL: import.meta.env.VITE_FIREBASE_DATABASE_URL,
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
    storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
    appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

const analyticsConfig = {
    apiKey: import.meta.env.VITE_FIREBASE_ANALYTICS_API_KEY,
    authDomain: import.meta.env.VITE_FIREBASE_ANALYTICS_AUTH_DOMAIN,
    projectId: import.meta.env.VITE_FIREBASE_ANALYTICS_PROJECT_ID,
    storageBucket: import.meta.env.VITE_FIREBASE_ANALYTICS_STORAGE_BUCKET,
    messagingSenderId: import.meta.env.VITE_FIREBASE_ANALYTICS_MESSAGING_SENDER_ID,
    appId: import.meta.env.VITE_FIREBASE_ANALYTICS_APP_ID,
    measurementId: import.meta.env.VITE_FIREBASE_ANALYTICS_MEASUREMENT_ID,
};

const app = initializeApp(firebaseConfig);
const database = getDatabase(app);
const auth = getAuth(app);

let analytics: Analytics | null = null;
if (analyticsConfig.apiKey && analyticsConfig.measurementId) {
    const analyticsApp = initializeApp(analyticsConfig, "analytics-app");
    analytics = getAnalytics(analyticsApp);
}

/**
 * Send an analytics event as a single snake_case string.
 * All events are prefixed with the language code (e.g. en_, fr_, es_, ar_).
 * - Real users → {lang}_{eventName}       e.g. "en_article_read"
 * - Bots/crawlers/AI → {lang}_{botName}_{eventName}  e.g. "en_googlebot_article_read"
 */
export const trackEvent = async (eventName: string): Promise<void> => {
    if (!analytics) return;
    const lang = currentLang;
    const result = await detectVisitor();
    if (result.isBot) {
        logEvent(analytics, `${lang}_${result.name}_${eventName}`);
    } else {
        logEvent(analytics, `${lang}_${eventName}`);
    }
};

export {
    database,
    auth
};
