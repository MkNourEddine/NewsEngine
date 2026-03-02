import React, {useEffect, useRef, useState} from 'react';

interface AdsterraAdProps {
    className?: string;
}

const SCRIPT_SRC = 'https://ads.example/00000000000000000000000000000000/invoke.js';
const CONTAINER_ID = 'container-00000000000000000000000000000000';

const AdsterraAd: React.FC<AdsterraAdProps> = ({className = ''}) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const loadedRef = useRef(false);
    const [visible, setVisible] = useState(false);

    useEffect(() => {
        const container = containerRef.current;
        if (!container || loadedRef.current) return;
        loadedRef.current = true;

        // Create the ad container div with the EXACT ID Adsterra expects
        const adDiv = document.createElement('div');
        adDiv.id = CONTAINER_ID;
        container.appendChild(adDiv);

        // Inject the Adsterra script
        const script = document.createElement('script');
        script.async = true;
        script.setAttribute('data-cfasync', 'false');
        script.src = SCRIPT_SRC;
        container.appendChild(script);

        // Fade in after a short delay
        const timer = setTimeout(() => setVisible(true), 100);

        return () => {
            clearTimeout(timer);
            if (container) {
                container.innerHTML = '';
            }
            loadedRef.current = false;
        };
    }, []);

    return (
        <div
            className={`adsterra-ad-wrapper ${className}`}
            style={{
                opacity: visible ? 1 : 0,
                transition: 'opacity 0.5s ease-in-out',
            }}
        >
            <div
                style={{
                    position: 'relative',
                    borderRadius: '12px',
                    border: '1px solid rgba(148, 163, 184, 0.2)',
                    overflow: 'hidden',
                    background: 'linear-gradient(135deg, rgba(148,163,184,0.04) 0%, rgba(100,116,139,0.06) 100%)',
                }}
            >
                {/* Sponsored label */}
                <div
                    style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: '6px',
                        padding: '6px 0',
                        fontSize: '11px',
                        fontWeight: 500,
                        letterSpacing: '0.05em',
                        textTransform: 'uppercase' as const,
                        color: 'rgba(148, 163, 184, 0.7)',
                        borderBottom: '1px solid rgba(148, 163, 184, 0.1)',
                    }}
                >
                    <span>Sponsored</span>
                </div>
                {/* Ad content */}
                <div ref={containerRef} style={{padding: '12px'}}/>
            </div>
        </div>
    );
};

export default AdsterraAd;
