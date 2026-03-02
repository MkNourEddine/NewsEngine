import React, {useEffect, useRef} from 'react';

interface AdsterraAdProps {
    className?: string;
}

const SCRIPT_SRC = 'https://ads.example/00000000000000000000000000000000/invoke.js';
const CONTAINER_ID = 'container-00000000000000000000000000000000';


const AdsterraAd: React.FC<AdsterraAdProps> = ({className = ''}) => {
    const containerRef = useRef<HTMLDivElement>(null);
    const loadedRef = useRef(false);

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

        return () => {
            if (container) {
                container.innerHTML = '';
            }
            loadedRef.current = false;
        };
    }, []);

    return (
        <div className={`adsterra-ad-wrapper ${className}`}>
            <div ref={containerRef}/>
        </div>
    );
};

export default AdsterraAd;
