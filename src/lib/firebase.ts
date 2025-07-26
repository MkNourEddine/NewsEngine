import { initializeApp } from "firebase/app";
import { getAnalytics, logEvent } from "firebase/analytics";
import { 
  getDatabase, 
  ref, 
  set, 
  get, 
  onValue, 
  query, 
  limitToLast, 
  orderByChild,
  update,
  orderByKey
} from "firebase/database";
import { 
  getAuth, 
  signInAnonymously, 
  onAuthStateChanged,
  User
} from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyXXXXXXXXXXXXXXXXXXXXXXXXXXXX",
  authDomain: "your-firebase-project.firebaseapp.com",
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

export const trackEvent = (eventName: string, params?: object) => {
  logEvent(analytics, eventName, params);
};

export const signInAnonUser = async () => {
  try {
    return await signInAnonymously(auth);
  } catch (error) {
    console.error("Error signing in anonymously:", error);
    throw error;
  }
};

export const subscribeToAuthChanges = (callback: (user: User | null) => void) => {
  return onAuthStateChanged(auth, callback);
};

export const fetchSources = async () => {
  try {
    const sourcesRef = ref(database, 'sources');
    const snapshot = await get(sourcesRef);
    if (snapshot.exists()) {
      return snapshot.val();
    }
    return {};
  } catch (error) {
    console.error("Error fetching sources:", error);
    throw error;
  }
};

export const fetchDefaultSources = async () => {
  try {
    const sourcesData = await fetchSources();
    return Object.values(sourcesData)
      .filter((source: any) => source.priority === 2);
  } catch (error) {
    console.error("Error fetching default sources:", error);
    throw error;
  }
};

export const fetchArticles = async (sourceIds: string[], limit = 20) => {
  try {
    const articles: any[] = [];
    
    for (const sourceId of sourceIds) {
      try {
        const articlesRef = ref(database, `articles/${sourceId}`);
        
        try {
          const articlesQuery = query(articlesRef, orderByChild('dateReceived'), limitToLast(limit));
          const snapshot = await get(articlesQuery);
          
          if (snapshot.exists()) {
            const sourceArticles = snapshot.val();
            Object.entries(sourceArticles).forEach(([id, article]: [string, any]) => {
              articles.push({ 
                id, 
                ...article,
                sourceId
              });
            });
          }
        } catch (indexError) {
          console.warn(`Index error for ${sourceId}, falling back to orderByKey:`, indexError);
          const fallbackQuery = query(articlesRef, orderByKey(), limitToLast(limit));
          const snapshot = await get(fallbackQuery);
          
          if (snapshot.exists()) {
            const sourceArticles = snapshot.val();
            Object.entries(sourceArticles).forEach(([id, article]: [string, any]) => {
              articles.push({ 
                id, 
                ...article,
                sourceId
              });
            });
          }
        }
      } catch (sourceError) {
        console.warn(`Error fetching articles for source ${sourceId}:`, sourceError);
      }
    }
       
    return articles.sort((a, b) => {
      const dateA = a.dateReceived || 0;
      const dateB = b.dateReceived || 0;
      return dateB - dateA;
    });
  } catch (error) {
    console.error("Error fetching articles:", error);
    throw error;
  }
};

export const subscribeToUserData = (userId: string, callback: (data: any) => void) => {
  const userRef = ref(database, `users/${userId}`);
  return onValue(userRef, (snapshot) => {
    if (snapshot.exists()) {
      callback(snapshot.val());
    } else {
      callback(null);
    }
  });
};

export const saveUserSources = async (userId: string, sources: any) => {
  try {
    const userSourcesRef = ref(database, `users/${userId}/sources`);
    await set(userSourcesRef, sources);
    return true;
  } catch (error) {
    console.error("Error saving user sources:", error);
    throw error;
  }
};

export const saveUserKeywords = async (userId: string, keywords: any) => {
  try {
    const userKeywordsRef = ref(database, `users/${userId}/keywords`);
    await set(userKeywordsRef, keywords);
    return true;
  } catch (error) {
    console.error("Error saving user keywords:", error);
    throw error;
  }
};

export const addUserKeyword = async (userId: string, keyword: string, pushNotification = true) => {
  try {
    const keywordsRef = ref(database, `users/${userId}/keywords`);
    const snapshot = await get(keywordsRef);
    
    const newKeyword = {
      keyword,
      pushNotification
    };
    
    if (snapshot.exists()) {
      const keywordId = `-${Date.now()}`;
      await update(keywordsRef, {
        [keywordId]: newKeyword
      });
      return keywordId;
    } else {
      const keywordId = `-${Date.now()}`;
      await set(keywordsRef, {
        [keywordId]: newKeyword
      });
      return keywordId;
    }
  } catch (error) {
    console.error("Error adding user keyword:", error);
    throw error;
  }
};

export const updateStatistics = async (language: string, country: string) => {
  try {
    const statsRef = ref(database, 'statistics');
    const snapshot = await get(statsRef);
    let stats = snapshot.exists() ? snapshot.val() : { language: {}, country: {} };
    
    if (!stats.language) stats.language = {};
    stats.language[language] = (stats.language[language] || 0) + 1;
    
    if (!stats.country) stats.country = {};
    if (!stats.country[language]) stats.country[language] = {};
    stats.country[language][country] = (stats.country[language][country] || 0) + 1;
    
    await set(statsRef, stats);
    return true;
  } catch (error) {
    console.error("Error updating statistics:", error);
    throw error;
  }
};

export const initializeUser = async (userId: string, language: string, country: string) => {
  try {
    const allSources = await fetchSources();
    const defaultSources = Object.values(allSources)
      .filter((source: any) => source.priority === 2 && source.lang === language)
      .reduce((acc: any, source: any) => {
        acc[source.id] = {
          ...source,
          pushNotification: true,
          clicks: 0,
          intColor: parseInt(source.color.replace('#', '0x')),
          transparentColor: parseInt(source.color.replace('#', '0xff'))
        };
        return acc;
      }, {});
    
    await saveUserSources(userId, defaultSources);
    
    await addUserKeyword(userId, country);
    
    await updateStatistics(language, country);
    
    return true;
  } catch (error) {
    console.error("Error initializing user:", error);
    throw error;
  }
};

export {
  app,
  analytics,
  database,
  auth
};
