import {initializeApp} from "firebase/app";
import {getAnalytics, logEvent} from "firebase/analytics";
import {
    getDatabase
} from "firebase/database";
import {
    getAuth
} from "firebase/auth";
import {detectVisitor} from "./botDetector";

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
 * - Real users → logs the provided eventName
 * - Bots/crawlers/AI → logs the detected bot name instead
 */
export const trackEvent = async (eventName: string): Promise<void> => {
    const result = await detectVisitor();
    if (result.isBot) {
        logEvent(analytics, result.name);
    } else {
        logEvent(analytics, eventName);
    }
};

export {
    database,
    auth
};
