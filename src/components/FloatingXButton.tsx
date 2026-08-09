import React, {useEffect, useState} from "react";
import {cn} from "@/lib/utils";

/**
 * Floating X (Twitter) follow button — positioned on the left side of the screen
 * along with FloatingFacebookButton.
 */

const X_ACCOUNT_URL = "https://x.com/NewsEngine_";

const FloatingXButton: React.FC = () => {
    const [visible, setVisible] = useState(false);
    const [dismissed, setDismissed] = useState(false);
    const [isHovered, setIsHovered] = useState(false);

    useEffect(() => {
        // Check if user previously dismissed the button
        const wasDismissed = sessionStorage.getItem("x-follow-dismissed");
        if (wasDismissed) {
            setDismissed(true);
            return;
        }

        // Show the button after a 2-second delay
        const timer = setTimeout(() => setVisible(true), 2000);
        return () => clearTimeout(timer);
    }, []);

    const handleDismiss = (e: React.MouseEvent) => {
        e.stopPropagation();
        e.preventDefault();
        setDismissed(true);
        sessionStorage.setItem("x-follow-dismissed", "1");
    };

    if (dismissed || !visible) return null;

    return (
        <div
            className="x-follow-container"
            style={{paddingBottom: "env(safe-area-inset-bottom, 0px)"}}
        >
            {/* Close / dismiss button */}
            <button
                onClick={handleDismiss}
                className="x-follow-dismiss"
                aria-label="Dismiss X follow button"
            >
                ✕
            </button>

            {/* Main follow link */}
            <a
                href={X_ACCOUNT_URL}
                target="_blank"
                rel="noopener noreferrer"
                className={cn("x-follow-button", isHovered && "x-follow-button--hovered")}
                onMouseEnter={() => setIsHovered(true)}
                onMouseLeave={() => setIsHovered(false)}
                aria-label="Follow us on X"
            >
                {/* Animated glow ring */}
                <span className="x-follow-glow" />

                {/* X icon */}
                <span className="x-follow-icon">
                    <svg
                        viewBox="0 0 24 24"
                        fill="currentColor"
                        width="18"
                        height="18"
                        aria-hidden="true"
                    >
                        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                    </svg>
                </span>

                {/* Label (visible on larger screens, icon-only on mobile) */}
                <span className="x-follow-label">Follow on 𝕏</span>
            </a>
        </div>
    );
};

export default FloatingXButton;
