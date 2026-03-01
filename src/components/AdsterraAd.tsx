import React, { useEffect, useRef } from 'react';

interface AdsterraAdProps {
    className?: string;
}

const SCRIPT_SRC = 'https://ads.example/00000000000000000000000000000000/invoke.js';
const CONTAINER_ID_PREFIX = 'container-00000000000000000000000000000000';

const AdsterraAd: React.FC<AdsterraAdProps> = ({ className = '' }) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const instanceId = useRef(`${CONTAINER_ID_PREFIX}-${Math.random().toString(36).slice(2, 9)}`);

    useEffect(() => {
        const container = containerRef.current;
        if (!container) return;

        // Create the ad container div
        const adDiv = document.createElement('div');
        adDiv.id = instanceId.current;
        container.appendChild(adDiv);

        // Inject the Adsterra script
        const script = document.createElement('script');
        script.async = true;
        script.setAttribute('data-cfasync', 'false');
        script.src = SCRIPT_SRC;
        container.appendChild(script);

        return () => {
            // Cleanup on unmount
            if (container) {
                container.innerHTML = '';
            }
        };
    }, []);

    return (
        <div
            className={`adsterra-ad-wrapper overflow-hidden rounded-2xl bg-white/95 dark:bg-slate-950/95 backdrop-blur-sm border border-slate-200/70 dark:border-slate-800 shadow-sm ${className}`}
        >
            <div className="px-3 py-1.5 flex items-center gap-1.5 border-b border-slate-100 dark:border-slate-800/80">
                <span className="text-[10px] font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500">
                    Sponsored
                </span>
            </div>
            <div ref={containerRef} className="min-h-[60px]" />
        </div>
    );
};

export default AdsterraAd;
