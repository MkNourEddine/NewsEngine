import {useEffect, useRef} from 'react';

const PROPELLER_ZONE = '00000000';
const PROPELLER_SRC = 'https://ads.example/vignette.min.js';

/**
 * Injects the Propeller Ads vignette script once per mount.
 * Renders nothing visible — the vignette is a full-page overlay managed by the ad network.
 * Should only be rendered for non-premium users (caller is responsible for the gate).
 */
const PropellerAd = () => {
    const injectedRef = useRef(false);

    useEffect(() => {
        if (injectedRef.current) return;
        injectedRef.current = true;

        const target = [document.documentElement, document.body].filter(Boolean).pop()!;
        const script = document.createElement('script');
        script.dataset.zone = PROPELLER_ZONE;
        script.src = PROPELLER_SRC;
        target.appendChild(script);

        return () => {
            try {
                target.removeChild(script);
            } catch {
                // already removed
            }
            injectedRef.current = false;
        };
    }, []);

    return null;
};

export default PropellerAd;
