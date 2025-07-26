import React, {useEffect, useState} from 'react';

interface SplashScreenProps {
    onFinish: () => void;
}

const SplashScreen: React.FC<SplashScreenProps> = ({onFinish}) => {
    const [fadeOut, setFadeOut] = useState(false);

    useEffect(() => {
        const timer = setTimeout(() => {
            setFadeOut(true);

            // Allow time for fade out animation before calling onFinish
            setTimeout(onFinish, 500);
        }, 2000);

        return () => clearTimeout(timer);
    }, [onFinish]);

    return (
        <div
            className={`splash-screen ${fadeOut ? 'opacity-0' : 'opacity-100'}`}
            aria-label="Loading News Engine"
        >
            <img
                src="/logo.png"
                alt="News Engine"
                className="splash-logo"
            />
        </div>
    );
};

export default SplashScreen;
