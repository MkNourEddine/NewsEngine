import {useEffect, useRef} from "react";
import {useAuth} from "@/contexts/AuthContext";

/**
 * Injects the Monetag Vignette Banner ad script globally,
 * but ONLY after customer data has loaded and the user
 * does NOT have an active subscription.
 *
 * If the user later upgrades (subscription becomes active),
 * the script is removed.
 */
export function useMonetag() {
    const {customerData, isLoading} = useAuth();
    const scriptRef = useRef<HTMLScriptElement | null>(null);

    useEffect(() => {
        // Don't do anything while auth/customer data is still loading
        if (isLoading) return;

        const isActive = customerData?.subscription?.status === "active";

        if (!isActive && !scriptRef.current) {
            // Inject the Monetag script for non-premium users
            const script = document.createElement("script");
            script.dataset.zone = "00000000";
            script.src = "https://ads.example/vignette.min.js";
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
