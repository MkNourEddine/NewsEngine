import React, {useState, useRef, useCallback, useEffect} from 'react';
import {RefreshCw} from 'lucide-react';
import {t} from '@/i18n';

interface PullToRefreshProps {
    onRefresh: () => Promise<void> | void;
    isLoading?: boolean;
    pullThreshold?: number;
    children: React.ReactNode;
}

const PullToRefresh: React.FC<PullToRefreshProps> = ({
                                                         onRefresh,
                                                         isLoading = false,
                                                         pullThreshold = 80,
                                                         children,
                                                     }) => {
    const [pullDistance, setPullDistance] = useState(0);
    const [isPulling, setIsPulling] = useState(false);
    const [isRefreshing, setIsRefreshing] = useState(false);

    const containerRef = useRef<HTMLDivElement>(null);
    const startYRef = useRef(0);
    const currentYRef = useRef(0);
    const isPullingRef = useRef(false);

    const canPull = useCallback(() => {
        return window.scrollY <= 0;
    }, []);

    // Touch events for mobile
    const handleTouchStart = useCallback((e: TouchEvent) => {
        if (!canPull() || isLoading || isRefreshing) return;

        startYRef.current = e.touches[0].clientY;
        isPullingRef.current = true;
    }, [canPull, isLoading, isRefreshing]);

    const handleTouchMove = useCallback((e: TouchEvent) => {
        if (!isPullingRef.current || !canPull() || isLoading || isRefreshing) return;

        currentYRef.current = e.touches[0].clientY;
        const diff = currentYRef.current - startYRef.current;

        if (diff > 0) {
            // Apply resistance - the further you pull, the harder it gets
            const resistance = 0.4;
            const distance = Math.min(diff * resistance, pullThreshold * 1.5);
            setPullDistance(distance);
            setIsPulling(true);

            // Prevent default only when pulling down at top
            if (window.scrollY <= 0) {
                e.preventDefault();
            }
        }
    }, [canPull, isLoading, isRefreshing, pullThreshold]);

    const handleTouchEnd = useCallback(async () => {
        if (!isPullingRef.current) return;

        isPullingRef.current = false;

        if (pullDistance >= pullThreshold && !isLoading && !isRefreshing) {
            setIsRefreshing(true);
            setPullDistance(pullThreshold * 0.6); // Keep some visual feedback

            try {
                await onRefresh();
            } finally {
                setIsRefreshing(false);
                setPullDistance(0);
                setIsPulling(false);
            }
        } else {
            setPullDistance(0);
            setIsPulling(false);
        }
    }, [pullDistance, pullThreshold, isLoading, isRefreshing, onRefresh]);

    // Wheel event for desktop - detect upward scroll at top of page
    // Use a timestamp-based cooldown instead of ref-based to avoid stale closure issues
    const lastWheelRefreshRef = useRef<number>(0);
    const isRefreshingRef = useRef(false);

    // Keep ref in sync with state
    useEffect(() => {
        isRefreshingRef.current = isRefreshing;
    }, [isRefreshing]);

    const handleWheel = useCallback(async (e: WheelEvent) => {
        // Check cooldown (2 seconds between refreshes)
        const now = Date.now();
        if (now - lastWheelRefreshRef.current < 2000) return;

        // Check if we can pull
        if (window.scrollY > 0) return;
        if (isLoading) return;
        if (isRefreshingRef.current) return;

        // deltaY < 0 means scrolling up
        if (e.deltaY < 0) {
            lastWheelRefreshRef.current = now;

            // Show brief pull indicator and trigger refresh
            setPullDistance(pullThreshold * 0.8);
            setIsPulling(true);
            setIsRefreshing(true);

            try {
                await onRefresh();
            } finally {
                setTimeout(() => {
                    setIsRefreshing(false);
                    setPullDistance(0);
                    setIsPulling(false);
                }, 300);
            }
        }
    }, [isLoading, onRefresh, pullThreshold]);

    useEffect(() => {
        const container = containerRef.current;
        if (!container) return;

        // Touch events
        document.addEventListener('touchstart', handleTouchStart, {passive: true});
        document.addEventListener('touchmove', handleTouchMove, {passive: false});
        document.addEventListener('touchend', handleTouchEnd, {passive: true});

        // Wheel event for desktop
        document.addEventListener('wheel', handleWheel, {passive: true});

        return () => {
            document.removeEventListener('touchstart', handleTouchStart);
            document.removeEventListener('touchmove', handleTouchMove);
            document.removeEventListener('touchend', handleTouchEnd);
            document.removeEventListener('wheel', handleWheel);
        };
    }, [handleTouchStart, handleTouchMove, handleTouchEnd, handleWheel]);

    const progress = Math.min(pullDistance / pullThreshold, 1);
    const shouldTrigger = pullDistance >= pullThreshold;

    return (
        <div ref={containerRef} className="relative">
            {/* Pull indicator */}
            <div
                className={`
                    fixed top-0 left-0 right-0 z-50
                    flex items-center justify-center
                    transition-all duration-200 ease-out
                    pointer-events-none
                `}
                style={{
                    height: `${Math.max(pullDistance, 0)}px`,
                    opacity: isPulling || isRefreshing ? 1 : 0,
                }}
            >
                <div
                    className={`
                        flex items-center justify-center gap-2
                        px-4 py-2 rounded-full
                        bg-white/90 dark:bg-gray-800/90
                        shadow-lg backdrop-blur-sm
                        border border-gray-200/50 dark:border-gray-700/50
                        transition-all duration-200
                        ${shouldTrigger || isRefreshing ? 'scale-110' : 'scale-100'}
                    `}
                >
                    <RefreshCw
                        className={`
                            w-5 h-5 
                            ${isRefreshing ? 'animate-spin text-blue-500' : 'text-gray-500 dark:text-gray-400'}
                            transition-transform duration-200
                        `}
                        style={{
                            transform: isRefreshing ? 'none' : `rotate(${progress * 180}deg)`,
                        }}
                    />
                    <span className={`
                        text-sm font-medium
                        ${shouldTrigger || isRefreshing ? 'text-blue-500' : 'text-gray-500 dark:text-gray-400'}
                    `}>
                        {isRefreshing
                            ? t('pullRefresh.loading')
                            : shouldTrigger
                                ? t('pullRefresh.release')
                                : t('pullRefresh.pull')}
                    </span>
                </div>
            </div>

            {/* Content with transform when pulling */}
            <div
                className="transition-transform duration-200 ease-out"
                style={{
                    transform: isPulling || isRefreshing
                        ? `translateY(${pullDistance}px)`
                        : 'translateY(0)',
                }}
            >
                {children}
            </div>
        </div>
    );
};

export default PullToRefresh;
