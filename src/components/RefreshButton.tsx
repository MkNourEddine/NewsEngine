import React, {useState, useEffect} from "react";
import {RefreshCw} from "lucide-react";
import {cn} from "@/lib/utils";

interface RefreshButtonProps {
    onRefresh: () => void;
    isLoading?: boolean;
    className?: string;
    showAfterScroll?: number; // Show after scrolling this many pixels (default: 200)
}

/**
 * Floating action button for manual refresh.
 * Appears after user scrolls down, works on both mobile and desktop.
 */
export const RefreshButton: React.FC<RefreshButtonProps> = ({
                                                                onRefresh,
                                                                isLoading = false,
                                                                className,
                                                                showAfterScroll = 200,
                                                            }) => {
    const [isVisible, setIsVisible] = useState(false);

    useEffect(() => {
        const handleScroll = () => {
            setIsVisible(window.scrollY > showAfterScroll);
        };

        // Check initial state
        handleScroll();

        window.addEventListener("scroll", handleScroll, {passive: true});
        return () => window.removeEventListener("scroll", handleScroll);
    }, [showAfterScroll]);

    const handleClick = () => {
        if (isLoading) return;
        onRefresh();
        // Scroll to top smoothly
        window.scrollTo({top: 0, behavior: "smooth"});
    };

    if (!isVisible) return null;

    return (
        <button
            onClick={handleClick}
            disabled={isLoading}
            aria-label="Refresh content"
            className={cn(
                // Fixed position, bottom-right corner
                "fixed bottom-20 right-4 z-50",
                // Sizing
                "h-12 w-12 md:h-14 md:w-14",
                // Shape and shadow
                "rounded-full shadow-lg",
                // Colors - primary with good contrast
                "bg-primary text-primary-foreground",
                // Hover and active states
                "hover:bg-primary/90 active:scale-95",
                // Transitions
                "transition-all duration-200 ease-out",
                // Focus states for accessibility
                "focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2",
                // Disabled state
                "disabled:opacity-70 disabled:cursor-not-allowed",
                // Flex for centering icon
                "flex items-center justify-center",
                // Entry animation
                "animate-in fade-in slide-in-from-bottom-4",
                className
            )}
        >
            <RefreshCw
                className={cn(
                    "h-5 w-5 md:h-6 md:w-6",
                    isLoading && "animate-spin"
                )}
            />
        </button>
    );
};

export default RefreshButton;
