import React, {useEffect, useState} from "react";
import {ArrowUp, RefreshCw} from "lucide-react";
import {useRefresh} from "@/contexts/RefreshContext";
import {cn} from "@/lib/utils";

/**
 * Global floating action buttons:
 *  - Go-to-Top: appears on ALL pages after scrolling 300px
 *  - Refresh: appears ONLY when a page has registered a refresh handler via RefreshContext
 */
const FloatingActions: React.FC = () => {
    const {onRefresh, isLoading} = useRefresh();
    const [showGoTop, setShowGoTop] = useState(false);

    useEffect(() => {
        const handleScroll = () => {
            setShowGoTop(window.scrollY > 300);
        };

        handleScroll(); // check initial state
        window.addEventListener("scroll", handleScroll, {passive: true});
        return () => window.removeEventListener("scroll", handleScroll);
    }, []);

    const scrollToTop = () => {
        window.scrollTo({top: 0, behavior: "smooth"});
    };

    const handleRefresh = () => {
        if (isLoading || !onRefresh) return;
        onRefresh();
    };

    const hasRefresh = !!onRefresh;

    // Don't render anything if neither button should show
    if (!hasRefresh && !showGoTop) return null;

    return (
        <div
            className="fixed bottom-6 right-4 z-50 flex flex-col items-center gap-3"
            style={{paddingBottom: "env(safe-area-inset-bottom, 0px)"}}
        >
            {/* Go to Top */}
            {showGoTop && (
                <button
                    onClick={scrollToTop}
                    aria-label="Go to top"
                    className={cn(
                        "fab-button fab-slide-in",
                        "group relative",
                    )}
                >
                    {/* Gradient ring on hover */}
                    <span className="fab-ring"/>
                    <ArrowUp className="fab-icon"/>
                </button>
            )}

            {/* Refresh */}
            {hasRefresh && (
                <button
                    onClick={handleRefresh}
                    disabled={isLoading}
                    aria-label="Refresh content"
                    className={cn(
                        "fab-button",
                        "group relative",
                        isLoading && "fab-button-loading",
                    )}
                >
                    <span className="fab-ring"/>
                    <RefreshCw
                        className={cn(
                            "fab-icon",
                            isLoading && "animate-spin",
                        )}
                    />
                </button>
            )}
        </div>
    );
};

export default FloatingActions;
