import {useState, useEffect, useCallback, useRef} from "react";
import {ref, onValue} from "firebase/database";
import {database} from "@/lib/firebase";

// ---------------------------------------------------------------------------
// Constants
// ---------------------------------------------------------------------------
const STORAGE_KEY = "_ne_rtg";
const AD_URL = import.meta.env.VITE_AD_URL;
const ACCESS_DURATION_MS = 60 * 60 * 1000; // 1 hour
const VALIDATION_INTERVAL_MS = 30_000; // re-validate every 30 s

// HMAC key – supplied at build time via env (never commit the real value).
// Note: any key shipped to the browser is extractable from the bundle; this
// only raises the bar. Move signing/verification server-side for real security.
const SECRET: string = import.meta.env.VITE_AD_HMAC_KEY || (() => {
    console.warn("VITE_AD_HMAC_KEY is not set – using a random per-session key.");
    return crypto.randomUUID();
})();

// ---------------------------------------------------------------------------
// Crypto helpers (Web Crypto API)
// ---------------------------------------------------------------------------
async function getHmacKey(): Promise<CryptoKey> {
    const enc = new TextEncoder();
    return crypto.subtle.importKey(
        "raw",
        enc.encode(SECRET),
        {name: "HMAC", hash: "SHA-256"},
        false,
        ["sign", "verify"]
    );
}

async function signToken(expiresAt: number, uid: string): Promise<string> {
    const key = await getHmacKey();
    const enc = new TextEncoder();
    const data = enc.encode(`${expiresAt}|${uid}`);
    const sig = await crypto.subtle.sign("HMAC", key, data);
    return Array.from(new Uint8Array(sig))
        .map((b) => b.toString(16).padStart(2, "0"))
        .join("");
}

async function verifyToken(
    expiresAt: number,
    uid: string,
    sig: string
): Promise<boolean> {
    const expected = await signToken(expiresAt, uid);
    // Constant-time-ish comparison (good enough for client-side)
    if (expected.length !== sig.length) return false;
    let diff = 0;
    for (let i = 0; i < expected.length; i++) {
        diff |= expected.charCodeAt(i) ^ sig.charCodeAt(i);
    }
    return diff === 0;
}

// ---------------------------------------------------------------------------
// Token persistence
// ---------------------------------------------------------------------------
interface StoredToken {
    expiresAt: number;
    uid: string;
    sig: string;
}

function readToken(): StoredToken | null {
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        if (
            typeof parsed.expiresAt === "number" &&
            typeof parsed.uid === "string" &&
            typeof parsed.sig === "string"
        ) {
            return parsed as StoredToken;
        }
        return null;
    } catch {
        return null;
    }
}

function writeToken(token: StoredToken) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(token));
}

function clearToken() {
    localStorage.removeItem(STORAGE_KEY);
}

// ---------------------------------------------------------------------------
// Hook
// ---------------------------------------------------------------------------
export interface AdAccessState {
    /** Whether the user currently has ad-granted access */
    hasAdAccess: boolean;
    /** Minutes remaining (0 if no access) */
    remainingMinutes: number;
    /** True while waiting for the user to return from the ad tab */
    isWaitingForReturn: boolean;
    /** Open the ad link & start the grant flow */
    openAdLink: () => void;
}

export function useAdAccess(
    uid: string | undefined,
    isPremium: boolean
): AdAccessState {
    const [hasAccess, setHasAccess] = useState(false);
    const [remainingMinutes, setRemainingMinutes] = useState(0);
    const [isWaitingForReturn, setIsWaitingForReturn] = useState(false);

    // Firebase server time offset
    const serverOffsetRef = useRef<number>(0);

    /** Returns best-effort server time */
    const serverNow = useCallback(
        () => Date.now() + serverOffsetRef.current,
        []
    );

    // -----------------------------------------------------------------------
    // 1. Subscribe to Firebase server time offset
    // -----------------------------------------------------------------------
    useEffect(() => {
        const offsetRef = ref(database, ".info/serverTimeOffset");
        const unsub = onValue(offsetRef, (snap) => {
            serverOffsetRef.current = (snap.val() as number) ?? 0;
        });
        return () => unsub();
    }, []);

    // -----------------------------------------------------------------------
    // 2. Validate token on mount + at an interval
    // -----------------------------------------------------------------------
    const validate = useCallback(async () => {
        // Premium users never need ad access
        if (isPremium || !uid) {
            setHasAccess(false);
            setRemainingMinutes(0);
            return;
        }

        const token = readToken();
        if (!token) {
            setHasAccess(false);
            setRemainingMinutes(0);
            return;
        }

        // UID mismatch
        if (token.uid !== uid) {
            clearToken();
            setHasAccess(false);
            setRemainingMinutes(0);
            return;
        }

        // Verify signature
        const valid = await verifyToken(token.expiresAt, token.uid, token.sig);
        if (!valid) {
            clearToken();
            setHasAccess(false);
            setRemainingMinutes(0);
            return;
        }

        // Check expiry using server time
        const now = serverNow();
        if (now >= token.expiresAt) {
            clearToken();
            setHasAccess(false);
            setRemainingMinutes(0);
            return;
        }

        const mins = Math.ceil((token.expiresAt - now) / 60_000);
        setHasAccess(true);
        setRemainingMinutes(mins);
    }, [uid, isPremium, serverNow]);

    // Run validation on mount and at an interval
    useEffect(() => {
        validate();
        const id = setInterval(validate, VALIDATION_INTERVAL_MS);
        return () => clearInterval(id);
    }, [validate]);

    // -----------------------------------------------------------------------
    // 3. Ad link flow
    // -----------------------------------------------------------------------
    const openAdLink = useCallback(() => {
        if (!uid) return;

        // Open ad in a new tab
        window.open(AD_URL, "_blank", "noopener,noreferrer");
        setIsWaitingForReturn(true);
    }, [uid]);

    // Listen for the user coming back to this tab after viewing the ad
    useEffect(() => {
        if (!isWaitingForReturn || !uid) return;

        const handleVisibility = async () => {
            if (document.visibilityState !== "visible") return;

            // Grant 1 hour of access using server time
            const expiresAt = serverNow() + ACCESS_DURATION_MS;
            const sig = await signToken(expiresAt, uid);

            writeToken({expiresAt, uid, sig});
            setIsWaitingForReturn(false);

            // Immediately validate to update state
            await validate();
        };

        document.addEventListener("visibilitychange", handleVisibility);
        return () =>
            document.removeEventListener("visibilitychange", handleVisibility);
    }, [isWaitingForReturn, uid, serverNow, validate]);

    return {
        hasAdAccess: hasAccess,
        remainingMinutes,
        isWaitingForReturn,
        openAdLink,
    };
}
