import React, {useEffect, useState} from "react";
import {useLocation, useNavigate} from "react-router-dom";
import {Smartphone} from "lucide-react";
import {cn} from "@/lib/utils";
import {t} from "@/i18n";

/**
 * Floating "Get the App" button — positioned on the left side of the screen
 * stacked nicely above the X and Facebook buttons (at bottom: 8rem).
 * Navigates to the About page's mobile app section (#mobile-app).
 * Hidden on the About page itself.
 */
const FloatingAppButton: React.FC = () => {
    const [visible, setVisible] = useState(false);
    const [dismissed, setDismissed] = useState(false);
    const [isHovered, setIsHovered] = useState(false);
    const location = useLocation();
    const navigate = useNavigate();

    const isAboutPage = location.pathname === "/about";

    useEffect(() => {
        const wasDismissed = sessionStorage.getItem("app-promo-dismissed");
        if (wasDismissed) {
            setDismissed(true);
            return;
        }
        const timer = setTimeout(() => setVisible(true), 2000);
        return () => clearTimeout(timer);
    }, []);

    const handleClick = (e: React.MouseEvent) => {
        e.preventDefault();
        navigate("/about#mobile-app");
        setTimeout(() => {
            const el = document.getElementById("mobile-app");
            if (el) el.scrollIntoView({behavior: "smooth", block: "start"});
        }, 100);
    };

    const handleDismiss = (e: React.MouseEvent) => {
        e.stopPropagation();
        e.preventDefault();
        setDismissed(true);
        sessionStorage.setItem("app-promo-dismissed", "1");
    };

    if (dismissed || !visible || isAboutPage) return null;

    return (
        <div
            className="app-promo-container"
            style={{paddingBottom: "env(safe-area-inset-bottom, 0px)"}}
        >
            {/* Close / dismiss button */}
            <button
                onClick={handleDismiss}
                className="app-promo-dismiss"
                aria-label="Dismiss app promo button"
            >
                ✕
            </button>

            {/* Main promo button */}
            <button
                onClick={handleClick}
                className={cn("app-promo-button", isHovered && "app-promo-button--hovered")}
                onMouseEnter={() => setIsHovered(true)}
                onMouseLeave={() => setIsHovered(false)}
                aria-label={t('appPromo.floatingButton')}
            >
                {/* Animated glow ring */}
                <span className="app-promo-glow" />

                {/* Smartphone icon */}
                <span className="app-promo-icon">
                    <Smartphone size={18} />
                </span>

                {/* Label */}
                <span className="app-promo-label">{t('appPromo.floatingButton')}</span>

                {/* Status indicator badge */}
                <span className="app-promo-badge-dot" />
            </button>
        </div>
    );
};

export default FloatingAppButton;
