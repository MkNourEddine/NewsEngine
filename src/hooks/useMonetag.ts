import {useEffect, useRef} from "react";
import {useAuth} from "@/contexts/AuthContext";

const MONETAG_ZONE_ID = import.meta.env.VITE_MONETAG_ZONE_ID;
const MONETAG_SRC = import.meta.env.VITE_MONETAG_SRC;

/**
 * Injects the Monetag Vignette Banner ad script globally,
 * but ONLY after customer data has loaded, the user
 * does NOT have an active subscription, and Monetag env vars are configured.
 *
 * If the user later upgrades (subscription becomes active),
 * the script is removed.
 */
export function useMonetag() {
    const {customerData, isLoading} = useAuth();
    const scriptRef = useRef<HTMLScriptElement | null>(null);

    useEffect(() => {
        // Don't do anything while auth/customer data is still loading or unconfigured
        if (isLoading || !MONETAG_ZONE_ID || !MONETAG_SRC) return;

        const isActive = customerData?.subscription?.status === "active";

        if (!isActive && !scriptRef.current) {
            // Inject the Monetag script for non-premium users
            const script = document.createElement("script");
            script.dataset.zone = MONETAG_ZONE_ID;
            script.src = MONETAG_SRC;
            document.body.appendChild(script);
            scriptRef.current = script;
        } else if (isActive && scriptRef.current) {
            // User has an active subscription – remove the ad script
            scriptRef.current.remove();
            scriptRef.current = null;
        }

        return () => {
            // Cleanup on unmount
            if (scriptRef.current) {
                scriptRef.current.remove();
                scriptRef.current = null;
            }
        };
    }, [isLoading, customerData]);
}
