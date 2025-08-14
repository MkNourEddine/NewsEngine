import {ref, get, onValue, Unsubscribe} from "firebase/database";
import {database} from "@/lib/firebase";
import type Customer from "@/types/Customer.ts";

export async function fetchCustomerData(uid: string): Promise<Customer | null> {
    const r = ref(database, `customers/${uid}`);
    const snap = await get(r);
    return snap.exists() ? (snap.val() as Customer) : null;
}

export function subscribeToCustomerData(
    uid: string,
    cb: (c: Customer | null) => void
): Unsubscribe {
    const r = ref(database, `customers/${uid}`);
    return onValue(r, (snap) => cb(snap.exists() ? (snap.val() as Customer) : null));
}
