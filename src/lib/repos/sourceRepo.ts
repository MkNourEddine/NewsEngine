import {get, orderByChild, query, ref, equalTo, startAt} from "firebase/database";
import {COLLECTIONS, Priority, SOURCE} from "@/constants/dbSchema.ts";
import {database} from "@/lib/firebase.ts";

export const fetchSources = async () => {
    const q = query(
        ref(database, COLLECTIONS.SOURCES),
        orderByChild(SOURCE.PRIORITY),
        startAt(Priority.PUBLIC)
    );

    const snapshot = await get(q);
    return snapshot.exists() ? snapshot.val() : {};
};

export const fetchDefaultSources = async () => {
    const q = query(
        ref(database, COLLECTIONS.SOURCES),
        orderByChild(SOURCE.PRIORITY),
        equalTo(Priority.DEFAULT)
    );

    const snapshot = await get(q);
    return snapshot.exists() ? snapshot.val() : {};
};