import {initializeApp} from "firebase/app";
import {getAnalytics, logEvent} from "firebase/analytics";
import {
    getDatabase
} from "firebase/database";
import {
    getAuth
} from "firebase/auth";
import {detectVisitor} from "./botDetector";
import {currentLang} from "@/i18n";

const firebaseConfig = {
    apiKey: "AIzaSyXXXXXXXXXXXXXXXXXXXXXXXXXXXX",
    authDomain: "auth.newsengine.co",
    databaseURL: "https://your-project-default-rtdb.firebaseio.com",
    projectId: "your-firebase-project",
    storageBucket: "your-firebase-project.appspot.com",
    messagingSenderId: "000000000000",
    appId: "1:000000000000:web:0000000000000000000000"
};

const analyticsConfig = {
    apiKey: "AIzaSyYYYYYYYYYYYYYYYYYYYYYYYYYYYY",
    authDomain: "your-analytics-project.firebaseapp.com",
    projectId: "your-analytics-project",
    storageBucket: "your-analytics-project.firebasestorage.app",
    messagingSenderId: "111111111111",
    appId: "1:111111111111:web:1111111111111111111111",
    measurementId: "G-XXXXXXXXXX"
};

const app = initializeApp(firebaseConfig);
const database = getDatabase(app);
const auth = getAuth(app);

const analyticsApp = initializeApp(analyticsConfig, "analytics-app");
const analytics = getAnalytics(analyticsApp);

/**
 * Send an analytics event as a single snake_case string.
 * All events are prefixed with the language code (e.g. en_, fr_, es_, ar_).
 * - Real users → {lang}_{eventName}       e.g. "en_article_read"
 * - Bots/crawlers/AI → {lang}_{botName}_{eventName}  e.g. "en_googlebot_article_read"
 */
export const trackEvent = async (eventName: string): Promise<void> => {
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
