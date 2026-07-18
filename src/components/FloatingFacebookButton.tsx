import React, {useEffect, useState} from "react";
import {cn} from "@/lib/utils";

/**
 * Floating Facebook follow button — positioned on the left side of the screen
 * so it doesn't conflict with the existing FloatingActions (Go-to-Top / Refresh)
 * on the right side. Shows after a brief delay to avoid interrupting the initial
 * page load experience.
 *
 * Replace YOUR_PAGE_NAME below with your actual Facebook page username.
 */

const FACEBOOK_PAGE_URL = "https://web.facebook.com/profile.php?id=00000000000000";

const FloatingFacebookButton: React.FC = () => {
    const [visible, setVisible] = useState(false);
    const [dismissed, setDismissed] = useState(false);
    const [isHovered, setIsHovered] = useState(false);

    useEffect(() => {
        // Check if user previously dismissed the button
        const wasDismissed = sessionStorage.getItem("fb-follow-dismissed");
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
        sessionStorage.setItem("fb-follow-dismissed", "1");
    };

    if (dismissed || !visible) return null;

    return (
        <div
            className="fb-follow-container"
            style={{paddingBottom: "env(safe-area-inset-bottom, 0px)"}}
        >
            {/* Close / dismiss button */}
            <button
                onClick={handleDismiss}
                className="fb-follow-dismiss"
                aria-label="Dismiss Facebook follow button"
            >
                ✕
            </button>

            {/* Main follow link */}
            <a
                href={FACEBOOK_PAGE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className={cn("fb-follow-button", isHovered && "fb-follow-button--hovered")}
                onMouseEnter={() => setIsHovered(true)}
                onMouseLeave={() => setIsHovered(false)}
                aria-label="Follow us on Facebook"
            >
                {/* Animated glow ring */}
                <span className="fb-follow-glow" />

                {/* Facebook icon */}
                <span className="fb-follow-icon">
                    <svg
                        viewBox="0 0 24 24"
                        fill="currentColor"
                        width="22"
                        height="22"
                        aria-hidden="true"
                    >
                        <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                    </svg>
                </span>

                {/* Label (visible on larger screens, icon-only on mobile) */}
                <span className="fb-follow-label">Follow us</span>
            </a>
        </div>
    );
};

export default FloatingFacebookButton;
