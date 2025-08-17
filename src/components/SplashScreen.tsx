import React from "react";


const SplashScreen: React.FC = () => {

    return (
        <div
            className={`splash-screen transition-opacity duration-300`}
            aria-label="Loading News Engine"
        >
            <img src="/logo.png" alt="News Engine" className="splash-logo"/>
        </div>
    );
};

export default SplashScreen;
