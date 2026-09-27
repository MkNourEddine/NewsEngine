import React, {useCallback, useEffect, useMemo, useRef, useState} from "react";
import {useAuth} from "@/contexts/AuthContext";
import {useSources} from "@/contexts/SourcesContext";
import Layout from "@/components/Layout";
import RealtimeCard from "@/components/RealtimeCard";
import MasonryLayout from "@/components/MasonryLayout";
import CardLayoutToggle from "@/components/CardLayoutToggle";
import {usePageCardLayout} from "@/hooks/usePageCardLayout";
import {useRealtimeArticles} from "@/hooks/useRealtimeArticles";
import {useAdAccess} from "@/hooks/useAdAccess";
import {useDispatch} from "react-redux";
import {trimArticles} from "@/lib/repos/realtimeSlice";
import {
    Crown,
    Maximize,
    Minimize,
    WifiOff,
    ArrowRight,
    AlertTriangle,
    RefreshCw,
    Tv,
    Clock,
    ExternalLink,
    Timer,
    Sparkles,
} from "lucide-react";
import {Button} from "@/components/ui/button";
import {Link, useLocation} from "react-router-dom";
import {Helmet} from "react-helmet-async";
import SplashScreen from "@/components/SplashScreen";
import type {AppDispatch} from "@/store";
import {t} from '@/i18n';
import {trackEvent} from '@/lib/firebase';

const appUrl = import.meta.env.VITE_APP_URL;

// ---------------------------------------------------------------------------
// Subscription status map (mirrors SubscriptionPage)
// ---------------------------------------------------------------------------
const subscriptionMessages: Record<
    string,
    { title: string; description: string; action: string; actionLink: string }
> = {
    incomplete: {
        title: t('realtime.paymentIncomplete'),
        description: t('realtime.paymentIncompleteDesc'),
        action: t('realtime.completePayment'),
        actionLink: "/subscription",
    },
    incomplete_expired: {
        title: t('realtime.paymentExpired'),
        description: t('realtime.paymentExpiredDesc'),
        action: t('realtime.subscribeAgain'),
        actionLink: "/upgrade",
    },
    trialing: {
        title: t('realtime.trialPeriod'),
        description: t('realtime.trialPeriodDesc'),
        action: t('realtime.viewSubscription'),
        actionLink: "/subscription",
    },
    past_due: {
        title: t('realtime.paymentPastDue'),
        description: t('realtime.paymentPastDueDesc'),
        action: t('realtime.updatePayment'),
        actionLink: "/subscription",
    },
    unpaid: {
        title: t('realtime.subscriptionUnpaid'),
        description: t('realtime.subscriptionUnpaidDesc'),
        action: t('realtime.reactivate'),
        actionLink: "/subscription",
    },
    canceled: {
        title: t('realtime.subscriptionCanceled'),
        description: t('realtime.subscriptionCanceledDesc'),
        action: t('realtime.renewSubscription'),
        actionLink: "/upgrade",
    },
    paused: {
        title: t('realtime.subscriptionPaused'),
        description: t('realtime.subscriptionPausedDesc'),
        action: t('realtime.resumeSubscription'),
        actionLink: "/subscription",
    },
};

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------
const RealtimePage = () => {
    const {pathname} = useLocation();
    const canonical = `${appUrl}${pathname}`;

    const {user, userData, customerData, isLoading} = useAuth();
    const {sources, getSource} = useSources();
    const [layout, setLayout] = usePageCardLayout('live');
    const dispatch = useDispatch<AppDispatch>();

    // Subscription check
    const subscriptionStatus = customerData?.subscription?.status;
    const isPremium = subscriptionStatus === "active";

    // Ad-gated access for non-premium users
    const {hasAdAccess, remainingMinutes, isWaitingForReturn, openAdLink} =
        useAdAccess(user?.uid, isPremium);

    // Whether the user can see the feed (premium OR ad-granted)
    const canAccessFeed = isPremium || hasAdAccess;

    // Fullscreen state
    const [isFullscreen, setIsFullscreen] = useState(false);
    const containerRef = useRef<HTMLDivElement>(null);

    // Source IDs
    const sourceIds = useMemo(
        () =>
            userData?.sources ? Object.keys(userData.sources) : [],
        [userData?.sources]
    );

    // Track page visit
    useEffect(() => {
        trackEvent('page_visited_live');
    }, []);

    // Realtime hook
    const {articles, isListening} = useRealtimeArticles({
        sourceIds,
        enabled: canAccessFeed && sourceIds.length > 0,
    });

    // All user keywords (for showing matching keywords on cards)
    const allKeywords = useMemo(() => {
        if (!userData?.keywords) return undefined;
        return Object.values(userData.keywords).map((k: any) => k.keyword as string);
    }, [userData?.keywords]);

    // Trim articles to viewport capacity on resize
    useEffect(() => {
        if (!containerRef.current) return;

        const observer = new ResizeObserver(() => {
            // Very rough heuristic — keep at most 60 articles to prevent overflow
            dispatch(trimArticles(60));
        });

        observer.observe(containerRef.current);
        return () => observer.disconnect();
    }, [dispatch]);

    // Fullscreen toggle
    const toggleFullscreen = useCallback(async () => {
        try {
            if (!document.fullscreenElement) {
                await document.documentElement.requestFullscreen();
                setIsFullscreen(true);
            } else {
                await document.exitFullscreen();
                setIsFullscreen(false);
            }
        } catch (e) {
            console.error("Fullscreen error:", e);
        }
    }, []);

    // Listen for fullscreen change (e.g. pressing Esc)
    useEffect(() => {
        const handler = () => {
            const fs = !!document.fullscreenElement;
            setIsFullscreen(fs);
            document.body.style.overflow = fs ? "hidden" : "";
        };
        document.addEventListener("fullscreenchange", handler);
        return () => {
            document.removeEventListener("fullscreenchange", handler);
            document.body.style.overflow = "";
        };
    }, []);

    // Auto-hide mouse cursor after 3 s of inactivity in fullscreen
    useEffect(() => {
        if (!isFullscreen || !containerRef.current) return;

        const IDLE_MS = 3000;
        const container = containerRef.current;
        let timer: ReturnType<typeof setTimeout>;

        const showCursor = () => {
            container.classList.remove("realtime-cursor-hidden");
        };

        const hideCursor = () => {
            container.classList.add("realtime-cursor-hidden");
        };

        const resetTimer = () => {
            showCursor();
            clearTimeout(timer);
            timer = setTimeout(hideCursor, IDLE_MS);
        };

        // Start the idle timer immediately
        timer = setTimeout(hideCursor, IDLE_MS);

        container.addEventListener("mousemove", resetTimer);

        return () => {
            clearTimeout(timer);
            container.removeEventListener("mousemove", resetTimer);
            showCursor();
        };
    }, [isFullscreen]);

    // -----------------------------------------------------------------------
    // Wake Lock — prevent the device from sleeping while viewing the feed
    // -----------------------------------------------------------------------
    useEffect(() => {
        if (!canAccessFeed) return;

        let wakeLock: WakeLockSentinel | null = null;
        let released = false;

        const requestWakeLock = async () => {
            try {
                if ("wakeLock" in navigator) {
                    wakeLock = await navigator.wakeLock.request("screen");
                    wakeLock.addEventListener("release", () => {
                        console.log("[RealtimePage] Wake Lock released");
                    });
                    console.log("[RealtimePage] Wake Lock acquired");
                }
            } catch (e) {
                console.warn("[RealtimePage] Wake Lock request failed:", e);
            }
        };

        // Re-acquire the lock when the tab becomes visible again
        const handleVisibilityChange = () => {
            if (document.visibilityState === "visible" && !released) {
                requestWakeLock();
            }
        };

        requestWakeLock();
        document.addEventListener("visibilitychange", handleVisibilityChange);

        return () => {
            released = true;
            document.removeEventListener("visibilitychange", handleVisibilityChange);
            if (wakeLock) {
                wakeLock.release().catch(() => {
                });
            }
        };
    }, [canAccessFeed]);


    // -----------------------------------------------------------------------
    // Loading state
    // -----------------------------------------------------------------------
    if (isLoading || !userData) {
        return <SplashScreen/>;
    }

    // -----------------------------------------------------------------------
    // Non-premium & no ad access: show gate
    // -----------------------------------------------------------------------
    if (!canAccessFeed) {
        // Determine if user has a subscription with a non-active status
        const statusMsg =
            subscriptionStatus && subscriptionMessages[subscriptionStatus]
                ? subscriptionMessages[subscriptionStatus]
                : null;

        return (
            <Layout fluid>
                <Helmet>
                    <title>{t('meta.realtimeTitle')}</title>
                    <link rel="canonical" href={canonical}/>
                    <meta property="og:url" content={canonical}/>
                    <meta property="og:title" content={t('meta.realtimeTitle')}/>
                    <meta
                        name="description"
                        content={t('meta.realtimeDesc')}
                    />
                </Helmet>

                <div className="flex items-center justify-center min-h-[60vh]">
                    <div className="max-w-lg w-full text-center space-y-8 p-8">
                        {/* Crown icon */}
                        <div className="relative mx-auto w-fit">
                            <div className="absolute inset-0 bg-yellow-400/20 rounded-full blur-2xl animate-pulse"/>
                            <div
                                className="relative p-5 bg-gradient-to-br from-yellow-400 to-amber-500 rounded-full shadow-lg">
                                <Crown className="h-10 w-10 text-white"/>
                            </div>
                        </div>

                        {statusMsg ? (
                            // Non-active subscription status
                            <>
                                <div>
                                    <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-50">
                                        {statusMsg.title}
                                    </h2>
                                    <p className="mt-2 text-slate-600 dark:text-slate-400 leading-relaxed">
                                        {statusMsg.description}
                                    </p>
                                </div>
                                <div className="flex flex-col sm:flex-row gap-3 justify-center">
                                    <Link to={statusMsg.actionLink}>
                                        <Button
                                            size="lg"
                                            className="bg-gradient-to-r from-yellow-500 to-amber-500 hover:from-yellow-600 hover:to-amber-600 text-white shadow-md w-full sm:w-auto"
                                        >
                                            <AlertTriangle className="h-4 w-4 mr-2"/>
                                            {statusMsg.action}
                                        </Button>
                                    </Link>
                                </div>
                            </>
                        ) : (
                            // No subscription at all
                            <>
                                <div>
                                    <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-50">
                                        {t('realtime.premiumFeature')}
                                    </h2>
                                    <p className="mt-2 text-slate-600 dark:text-slate-400 leading-relaxed">
                                        {t('realtime.premiumDesc')}
                                    </p>
                                </div>
                                <div className="flex flex-col sm:flex-row gap-3 justify-center">
                                    <Link to="/upgrade">
                                        <Button
                                            size="lg"
                                            className="bg-gradient-to-r from-yellow-500 to-amber-500 hover:from-yellow-600 hover:to-amber-600 text-white shadow-md w-full sm:w-auto"
                                        >
                                            <Crown className="h-4 w-4 mr-2"/>
                                            {t('realtime.upgradeToPremium')}
                                            <ArrowRight className="h-4 w-4 ml-2"/>
                                        </Button>
                                    </Link>
                                </div>
                                <p className="text-xs text-slate-400 dark:text-slate-500">
                                    {t('realtime.startingAt')}
                                </p>
                            </>
                        )}

                        {/* ─── Ad-gated free access option ─── */}
                        <div className="ad-gate-section">
                            <div className="ad-gate-divider">
                                <div className="ad-gate-divider-line"/>
                                <span className="ad-gate-divider-text">{t('realtime.orTryFree')}</span>
                                <div className="ad-gate-divider-line"/>
                            </div>

                            <div className="ad-gate-card">
                                <div className="ad-gate-card-icon">
                                    <Tv className="h-6 w-6 text-blue-600 dark:text-blue-400"/>
                                </div>
                                <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-50">
                                    {t('realtime.watchAd')}
                                </h3>
                                <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
                                    {t('realtime.watchAdDesc')}
                                </p>

                                <Button
                                    size="lg"
                                    onClick={openAdLink}
                                    disabled={isWaitingForReturn}
                                    className="ad-gate-button"
                                >
                                    {isWaitingForReturn ? (
                                        <>
                                            <Clock className="h-4 w-4 mr-2 animate-spin"/>
                                            {t('realtime.waitingReturn')}
                                        </>
                                    ) : (
                                        <>
                                            <ExternalLink className="h-4 w-4 mr-2"/>
                                            {t('realtime.watchAdButton')}
                                            <Sparkles className="h-4 w-4 ml-2"/>
                                        </>
                                    )}
                                </Button>

                                {isWaitingForReturn && (
                                    <p className="text-xs text-blue-600 dark:text-blue-400 animate-pulse">
                                        {t('realtime.visitSponsor')}
                                    </p>
                                )}

                                <div
                                    className="flex items-center gap-1.5 text-[11px] text-slate-400 dark:text-slate-500 mt-1">
                                    <Timer className="h-3 w-3"/>
                                    <span>{t('realtime.accessDuration')}</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </Layout>
        );
    }

    // -----------------------------------------------------------------------
    // Premium: Live Feed
    // -----------------------------------------------------------------------
    const feedContent = (
        <div
            ref={containerRef}
            className={`realtime-feed-container ${isFullscreen ? "realtime-fullscreen" : ""
            }`}
        >
            {/* Fullscreen floating header */}
            {isFullscreen && (
                <div className="realtime-fullscreen-bar">
                    <div className="flex items-center gap-2">
                        <img
                            src="/logo.png"
                            alt="News Engine"
                            className="h-6"
                        />
                        <span className="text-sm font-semibold text-slate-200">
                            News Engine
                        </span>
                    </div>
                    <div className="flex items-center gap-3">
                        <CardLayoutToggle value={layout} onChange={setLayout}/>
                        <div className="flex items-center gap-1.5 text-xs">
                            {isListening ? (
                                <>
                                    <span className="realtime-pulse"/>
                                    <span className="text-green-400">{t('realtime.live')}</span>
                                </>
                            ) : (
                                <>
                                    <WifiOff className="h-3.5 w-3.5 text-slate-400"/>
                                    <span className="text-slate-400">
                                        {t('realtime.connecting')}
                                    </span>
                                </>
                            )}
                        </div>
                        <button
                            onClick={toggleFullscreen}
                            className="p-1.5 rounded-md hover:bg-white/10 text-slate-300 transition-colors"
                            title={t('realtime.exitFullscreen')}
                        >
                            <Minimize className="h-4 w-4"/>
                        </button>
                    </div>
                </div>
            )}

            {/* Articles grid */}
            {articles.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-20 text-center">
                    <RefreshCw className="h-8 w-8 animate-spin text-slate-400 mb-4"/>
                    <p className="text-slate-500 dark:text-slate-400">
                        {t('realtime.waitingArticles')}
                    </p>
                    <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">
                        {t('realtime.waitingArticlesDesc')}
                    </p>
                </div>
            ) : layout === "masonry" ? (
                <MasonryLayout
                    columns={{default: 1, sm: 2, lg: 3, xl: 4, '2xl': 5}}
                    gapClassName="gap-3"
                    className={isFullscreen ? "p-3" : "py-1"}
                >
                    {articles.map((article) => (
                        <div
                            key={`rt-${article.source}-${article.id}`}
                            className="w-full"
                        >
                            <RealtimeCard
                                article={article}
                                sourceInfo={
                                    sources[article.source] || getSource(article.source) || {
                                        id: article.source,
                                        name: article.source
                                    }
                                }
                                highlightKeyword={allKeywords}
                                userKeywords={userData?.keywords}
                            />
                        </div>
                    ))}
                </MasonryLayout>
            ) : layout === "list" ? (
                <div
                    className={`card-list flex flex-col gap-3 ${
                        isFullscreen ? "p-3" : "py-1"
                    }`}
                >
                    {articles.map((article) => (
                        <div
                            key={`rt-${article.source}-${article.id}`}
                            className="w-full"
                        >
                            <RealtimeCard
                                article={article}
                                sourceInfo={
                                    sources[article.source] || getSource(article.source) || {
                                        id: article.source,
                                        name: article.source
                                    }
                                }
                                highlightKeyword={allKeywords}
                                userKeywords={userData?.keywords}
                                variant="compact"
                            />
                        </div>
                    ))}
                </div>
            ) : (
                <div
                    className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-3 ${
                        isFullscreen ? "p-3" : "py-1"
                    }`}
                >
                    {articles.map((article) => (
                        <div
                            key={`rt-${article.source}-${article.id}`}
                            className="w-full"
                        >
                            <RealtimeCard
                                article={article}
                                sourceInfo={
                                    sources[article.source] || getSource(article.source) || {
                                        id: article.source,
                                        name: article.source
                                    }
                                }
                                highlightKeyword={allKeywords}
                                userKeywords={userData?.keywords}
                            />
                        </div>
                    ))}
                </div>
            )}
        </div>
    );

    // In fullscreen mode, skip the Layout wrapper
    if (isFullscreen) {
        return (
            <>
                <Helmet>
                    <title>{t('meta.realtimeTitle')}</title>
                </Helmet>
                {feedContent}
            </>
        );
    }

    return (
        <Layout fluid>
            <Helmet>
                <title>{t('meta.realtimeTitle')}</title>
                <link rel="canonical" href={canonical}/>
                <meta property="og:url" content={canonical}/>
                <meta
                    property="og:title"
                    content={t('meta.realtimeTitle')}
                />
                <meta
                    name="description"
                    content={t('meta.realtimeDesc')}
                />
            </Helmet>

            <div className="space-y-4">
                {/* Ad-access countdown banner */}
                {hasAdAccess && !isPremium && (
                    <div className="ad-countdown-banner">
                        <div className="flex items-center gap-2">
                            <Timer className="h-4 w-4 text-blue-600 dark:text-blue-400"/>
                            <span className="text-sm font-medium text-slate-700 dark:text-slate-200">
                                {remainingMinutes > 1
                                    ? `${remainingMinutes} ${t('realtime.minutesRemaining')}`
                                    : t('realtime.lessThanMinute')}
                            </span>
                        </div>
                        <Button
                            size="sm"
                            variant="outline"
                            onClick={openAdLink}
                            disabled={isWaitingForReturn}
                            className="ad-countdown-renew"
                        >
                            {isWaitingForReturn ? (
                                <>
                                    <Clock className="h-3.5 w-3.5 mr-1.5 animate-spin"/>
                                    {t('realtime.waiting')}
                                </>
                            ) : (
                                <>
                                    <RefreshCw className="h-3.5 w-3.5 mr-1.5"/>
                                    {t('realtime.watchAdExtend')}
                                </>
                            )}
                        </Button>
                    </div>
                )}

                {/* Page header */}
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                        <Crown className="h-5 w-5 text-yellow-500"/>
                        <h1 className="text-2xl font-bold">{t('realtime.title')}</h1>
                        <div className="flex items-center gap-1.5 ml-3 text-xs">
                            {isListening ? (
                                <>
                                    <span className="realtime-pulse"/>
                                    <span className="text-green-600 dark:text-green-400 font-medium">
                                        {t('realtime.live')}
                                    </span>
                                </>
                            ) : (
                                <>
                                    <WifiOff className="h-3.5 w-3.5 text-slate-400"/>
                                    <span className="text-slate-400">
                                        {t('realtime.connecting')}
                                    </span>
                                </>
                            )}
                        </div>
                    </div>

                    <div className="flex items-center gap-3">
                        <CardLayoutToggle value={layout} onChange={setLayout}/>
                        <button
                            onClick={toggleFullscreen}
                            className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors"
                            title={t('realtime.fullscreen')}
                        >
                            <Maximize className="h-5 w-5"/>
                        </button>
                    </div>
                </div>

                {feedContent}
            </div>
        </Layout>
    );
};

export default RealtimePage;
