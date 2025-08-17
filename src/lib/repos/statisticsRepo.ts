import {get, ref, set} from "firebase/database";
import {COLLECTIONS, STATISTICS} from "@/constants/dbSchema.ts";
import {database} from "@/lib/firebase.ts";

export const updateLanguageStatistics = async (language: string) => {
    const statsRef = ref(database, `${COLLECTIONS.STATISTICS}/${STATISTICS.LANGUAGE}`);
    const snapshot = await get(statsRef);
    const languageStats = snapshot.exists() ? snapshot.val() : {};

    languageStats[language] = (languageStats[language] || 0) + 1;

    await set(statsRef, languageStats);
};