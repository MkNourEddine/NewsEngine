import React, {useEffect, useState, useRef, useCallback, useMemo, useLayoutEffect} from 'react';
import {useAuth} from '@/contexts/AuthContext';
import Layout from '@/components/Layout';
import NewsCard from '@/components/NewsCard';
import {Alert, AlertDescription, AlertTitle} from '@/components/ui/alert';
import {RefreshCw, AlertTriangle, Coffee, ArrowUp, Smartphone, Mouse} from 'lucide-react';
import {Button} from '@/components/ui/button';
import SplashScreen from '@/components/SplashScreen';
import {useDispatch, useSelector} from 'react-redux';
import type {AppDispatch, RootState} from '@/store';
import {fetchArticles, fetchNewerArticles, hydrateArticlesByIds} from "@/lib/repos/articleRepo.ts";
import {trackEvent} from "@/lib/firebase";
import {selectListState, clearListState} from "@/lib/repos/listStateSlice.ts";
import {useScrollPosition} from "@/hooks/useScrollPosition.ts";
import RefreshButton from "@/components/RefreshButton.tsx";
import PullToRefresh from "@/components/PullToRefresh.tsx";
import Article from "@/types/Article.ts";
import {Helmet} from "react-helmet-async";
import {useLocation} from "react-router-dom";
import AdsterraAd from "@/components/AdsterraAd";
import {getSubscriptionLimits} from "@/lib/subscription";

const appUrl = import.meta.env.VITE_APP_URL;
const PAGE_KEY = "index";

const Index = () => {
    const {pathname} = useLocation();
    const canonical = `${appUrl}${pathname}`;
    const {userData, customerData, isLoading, preferences} = useAuth();

    const dispatch = useDispatch<AppDispatch>();

    // Local state
    const [articles, setArticles] = useState<Article[]>([]);
    const [isLoadingArticles, setIsLoadingArticles] = useState(true);
    const [isLoadingNewer, setIsLoadingNewer] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [hasMore, setHasMore] = useState(true);
    const [lastDateReceived, setLastDateReceived] = useState<number | null>(null);
    const [firstDateReceived, setFirstDateReceived] = useState<number | null>(null);

    const observer = useRef<IntersectionObserver | null>(null);
    const lastDateReceivedRef = useRef(lastDateReceived);
    const firstDateReceivedRef = useRef(firstDateReceived);
    const hasMoreRef = useRef(hasMore);
    const restorationAttemptedRef = useRef(false);
    const isLoadingRef = useRef(false);
    const isLoadingNewerRef = useRef(false);
    const [pendingScrollPosition, setPendingScrollPosition] = useState<number | null>(null);

    // Redux selectors
    const cachedListState = useSelector((state: RootState) => selectListState(state, PAGE_KEY));

    // Scroll position hook
    const {saveListState} = useScrollPosition({
        pageKey: PAGE_KEY,
        enabled: articles.length > 0,
    });

    useEffect(() => {
        lastDateReceivedRef.current = lastDateReceived;
    }, [lastDateReceived]);

    useEffect(() => {
        firstDateReceivedRef.current = firstDateReceived;
    }, [firstDateReceived]);

    useEffect(() => {
        hasMoreRef.current = hasMore;
    }, [hasMore]);

    const sourcesKey = useMemo(() => {
        const sources = userData?.sources;
        if (!sources || Object.keys(sources).length === 0) return null;
        return JSON.stringify(Object.keys(sources).sort());
    }, [userData?.sources]);

    const fetchedKeyRef = useRef<string | null>(null);

    // Save list state before unmounting or when articles change significantly
    useEffect(() => {
        return () => {
            if (articles.length > 0) {
                saveListState({
                    articleIds: articles.map(a => a.id),
                    lastDateReceived: lastDateReceivedRef.current,
                    firstDateReceived: firstDateReceivedRef.current,
                    hasMore: hasMoreRef.current,
                });
            }
        };
    }, [articles, saveListState]);

    const loadArticles = useCallback(async (firstLoad = false) => {
        // Prevent duplicate concurrent calls
        if (isLoadingRef.current) return;

        if (!userData?.sources || Object.keys(userData.sources).length === 0) {
            setIsLoadingArticles(false);
            return;
        }

        if (!hasMoreRef.current) return;

        isLoadingRef.current = true;
        setIsLoadingArticles(true);
        setError(null);

        try {
            const sourceIds = Object.keys(userData.sources);

            // ⬇️ call the thunk; it will keep paging until it finds >=1 article or reaches the end
            const result = await dispatch(
                fetchArticles({sourceIds, lastDateReceived: firstLoad ? null : lastDateReceivedRef.current})
            ).unwrap();

            if (result.articles.length > 0) {
                setArticles(prev => [...prev, ...result.articles]);
                setLastDateReceived(result.lastDateReceived);

                // On first load, set the firstDateReceived to the newest article
                if (firstLoad && result.articles.length > 0) {
                    const newestDate = Math.max(...result.articles.map(a => a.dateReceived));
                    setFirstDateReceived(newestDate);
                }
            }

            // rely on reachedEnd from the thunk
            setHasMore(!result.reachedEnd);
        } catch (e) {
            console.error('Error loading articles:', e);
            setError('Failed to load articles. Please try again later.');
        } finally {
            isLoadingRef.current = false;
            setIsLoadingArticles(false);
        }
    }, [dispatch, userData]);

    // Load NEWER articles (pull-to-refresh)
    const loadNewerArticles = useCallback(async () => {
        // Prevent duplicate concurrent calls
        if (isLoadingNewerRef.current) return;

        if (!userData?.sources || Object.keys(userData.sources).length === 0) {
            return;
        }

        if (!firstDateReceivedRef.current) return;

        isLoadingNewerRef.current = true;
        setIsLoadingNewer(true);
        setError(null);

        try {
            const sourceIds = Object.keys(userData.sources);

            const result = await dispatch(
                fetchNewerArticles({sourceIds, firstDateReceived: firstDateReceivedRef.current})
            ).unwrap();

            if (result.articles.length > 0) {
                // Prepend newer articles to the beginning
                setArticles(prev => [...result.articles, ...prev]);
                setFirstDateReceived(result.firstDateReceived);
                trackEvent('pull_to_refresh', {page: 'home', articles_loaded: result.articles.length});
            }
            // Note: We don't set hasMoreNewer = false here because new articles can arrive at any time
            // Users should always be able to scroll up to check for newer news
        } catch (e) {
            console.error('Error loading newer articles:', e);
            // Don't show error for newer articles - it's optional
        } finally {
            isLoadingNewerRef.current = false;
            setIsLoadingNewer(false);
        }
    }, [dispatch, userData]);

    // Refresh handler for the RefreshButton
    const handleRefresh = useCallback(() => {
        dispatch(clearListState(PAGE_KEY));
        setArticles([]);
        setLastDateReceived(null);
        setFirstDateReceived(null);
        setHasMore(true);
        fetchedKeyRef.current = null;
        loadArticles(true);
    }, [dispatch]); // intentionally NOT depending on loadArticles

    // Observer for the LAST article (scroll down - load older)
    const lastArticleRef = useCallback((node: HTMLDivElement) => {
        if (isLoadingArticles) return;

        if (observer.current) observer.current.disconnect();

        observer.current = new IntersectionObserver(entries => {
            if (entries[0].isIntersecting && hasMoreRef.current) {
                loadArticles();
            }
        });

        if (node) observer.current.observe(node);
    }, [isLoadingArticles, loadArticles]);

    // Restore from cache or load fresh
    useEffect(() => {
        if (isLoading) return;

        if (!sourcesKey) {
            setArticles([]);
            setLastDateReceived(null);
            return;
        }

        // If sources changed, clear cache and reload
        if (fetchedKeyRef.current !== null && fetchedKeyRef.current !== sourcesKey) {
            dispatch(clearListState(PAGE_KEY));
            setArticles([]);
            setLastDateReceived(null);
            setHasMore(true);
            fetchedKeyRef.current = sourcesKey;
            loadArticles(true);
            return;
        }

        if (fetchedKeyRef.current === sourcesKey) return;

        fetchedKeyRef.current = sourcesKey;

        // Try to restore from cache (only once per mount)
        if (!restorationAttemptedRef.current && cachedListState && cachedListState.articleIds.length > 0) {
            restorationAttemptedRef.current = true;

            // Hydrate articles from cache, re-fetching any evicted by FIFO cap
            dispatch(hydrateArticlesByIds({articleIds: cachedListState.articleIds}))
                .unwrap()
                .then((restoredArticles) => {
                    if (restoredArticles.length > 0) {
                        setArticles(restoredArticles);
                        setLastDateReceived(cachedListState.lastDateReceived);
                        setFirstDateReceived(cachedListState.firstDateReceived);
                        setHasMore(cachedListState.hasMore);
                        setIsLoadingArticles(false);
                        setPendingScrollPosition(cachedListState.scrollPosition);
                    } else {
                        // All articles gone, load fresh
                        setArticles([]);
                        setLastDateReceived(null);
                        loadArticles(true);
                    }
                })
                .catch(() => {
                    setArticles([]);
                    setLastDateReceived(null);
                    loadArticles(true);
                });
            return;
        }

        restorationAttemptedRef.current = true;

        // No cache or cache invalid, load fresh
        setArticles([]);
        setLastDateReceived(null);

        loadArticles(true);
    }, [isLoading, sourcesKey, cachedListState, dispatch, loadArticles]);

    // Restore scroll position after articles are rendered
    useLayoutEffect(() => {
        if (pendingScrollPosition !== null && articles.length > 0) {
            // Double RAF ensures DOM is fully painted before scrolling
            requestAnimationFrame(() => {
                requestAnimationFrame(() => {
                    window.scrollTo(0, pendingScrollPosition);
                    setPendingScrollPosition(null);
                });
            });
        }
    }, [pendingScrollPosition, articles.length]);

    useEffect(() => {
        return () => {
            observer.current?.disconnect();
        };
    }, []);

    const {hasAds} = getSubscriptionLimits(customerData);

    // Function to render articles with ads
    const renderArticles = () => {
        const items: React.ReactNode[] = [];

        articles.forEach((article, index) => {
            const isLastArticle = articles.length === index + 1;
            const articleElement = (
                <div key={`article-${article.source}-${article.id}`} className="relative">
                    {preferences.cardStyle === "masonry" && (
                        <span
                            className="absolute top-2 left-2 bg-black/70 text-white text-xs px-2 py-1 rounded-full z-10">
                            {index + 1}
                        </span>
                    )}
                    <NewsCard
                        article={article}
                        sourceInfo={userData!.sources[article.source]}
                        variant={preferences.cardStyle === "list" ? "compact" : "standard"}
                        onNavigate={() => {
                            // Save state right before navigation
                            saveListState({
                                articleIds: articles.map(a => a.id),
                                lastDateReceived: lastDateReceivedRef.current,
                                hasMore: hasMoreRef.current,
                            });
                        }}
                    />
                </div>
            );

            if (isLastArticle) {
                items.push(
                    <div key={`last-article-${index}`} ref={lastArticleRef}>
                        {articleElement}
                    </div>
                );
            } else {
                items.push(articleElement);
            }

            // Inject a single ad after the 6th article for free users
            if (hasAds && index + 1 === 6) {
                items.push(
                    <div key={`ad-${index}`} className="ad-full-width">
                        <AdsterraAd/>
                    </div>
                );
            }
        });

        return items;
    };

    if (isLoading || !userData) {
        return <SplashScreen/>;
    }

    return (
        <Layout>
            <Helmet>
                <title>Latest News | News Engine - Global News Aggregator</title>

                <link rel="canonical" href={canonical}/>
                <meta property="og:url" content={canonical}/>
                <meta name="description"
                      content="Stay informed with real-time news from trusted sources worldwide. News Engine delivers personalized, multilingual news aggregation with AI-powered search."/>
                <meta name="keywords"
                      content="latest news, breaking news, world news today, real-time news updates, news aggregator, global news, personalized news feed, live news, trending news, international news"/>
                <meta property="og:title" content="Latest News | News Engine - Global News Aggregator"/>
                <meta property="og:description"
                      content="Stay informed with real-time news from trusted sources worldwide. News Engine delivers personalized, multilingual news aggregation with AI-powered search."/>
                <meta name="twitter:title" content="Latest News | News Engine - Global News Aggregator"/>
                <meta name="twitter:description"
                      content="Stay informed with real-time news from trusted sources worldwide. News Engine delivers personalized, multilingual news aggregation with AI-powered search."/>
            </Helmet>

            <div className="space-y-6">
                <div className="flex justify-between items-center">
                    <h1 className="text-2xl font-bold">Latest News</h1>
                    {isLoadingArticles && <RefreshCw className="animate-spin text-gray-400" size={20}/>}
                </div>

                {error && (
                    <Alert variant="destructive">
                        <AlertTriangle className="h-4 w-4"/>
                        <AlertTitle>Error</AlertTitle>
                        <AlertDescription>{error}</AlertDescription>
                    </Alert>
                )}

                {articles.length === 0 && !isLoadingArticles ? (
                    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-8 text-center">
                        <h2 className="text-xl font-semibold mb-2">No Articles Found</h2>
                        <p className="text-gray-600 dark:text-gray-400 mb-4">
                            {userData.sources && Object.keys(userData.sources).length > 0
                                ? "We couldn't find any articles from your selected sources. Try activating more sources in the settings."
                                : "You don't have any active news sources. Go to settings to activate some sources."}
                        </p>
                        <Button asChild>
                            <a href="/settings">Manage Sources</a>
                        </Button>
                    </div>
                ) : (
                    <>
                        <PullToRefresh onRefresh={loadNewerArticles} isLoading={isLoadingNewer}>
                            {/* Device-aware hint for getting newer articles */}
                            {articles.length > 0 && (
                                <div
                                    className="flex items-center justify-center gap-2 py-3 mb-4 text-sm text-gray-500 dark:text-gray-400 bg-gradient-to-r from-transparent via-gray-100/50 dark:via-gray-800/50 to-transparent rounded-lg">
                                    {'ontouchstart' in window || navigator.maxTouchPoints > 0 ? (
                                        <>
                                            <Smartphone className="w-4 h-4"/>
                                            <span>Pull down to check for newer articles</span>
                                        </>
                                    ) : (
                                        <>
                                            <Mouse className="w-4 h-4"/>
                                            <span>Scroll up to check for newer articles</span>
                                        </>
                                    )}
                                </div>
                            )}
                            <div
                                className={
                                    preferences.cardStyle === "masonry"
                                        ? "card-masonry"
                                        : preferences.cardStyle === "list"
                                            ? "card-list"
                                            : "card-grid"
                                }
                            >
                                {renderArticles()}
                            </div>
                        </PullToRefresh>

                        {/* Loading indicator for older articles */}
                        {isLoadingArticles && articles.length > 0 && (
                            <div className="flex items-center justify-center gap-2 py-4">
                                <RefreshCw className="animate-spin text-gray-400" size={24}/>
                                <span
                                    className="text-sm text-gray-500 dark:text-gray-400">Loading more articles...</span>
                            </div>
                        )}

                        {/* Bottom end-of-feed message - End of the archives */}
                        {!hasMore && articles.length > 0 && (
                            <div className="relative overflow-hidden rounded-2xl mt-4">
                                <div
                                    className="absolute inset-0 bg-gradient-to-r from-slate-500/10 via-gray-500/10 to-zinc-500/10 dark:from-slate-500/20 dark:via-gray-500/20 dark:to-zinc-500/20"/>
                                <div
                                    className="relative backdrop-blur-sm bg-white/50 dark:bg-gray-800/50 border border-slate-200/50 dark:border-slate-700/50 rounded-2xl p-6">
                                    <div className="flex flex-col items-center gap-3">
                                        <div className="relative">
                                            <div
                                                className="absolute inset-0 bg-slate-400/30 dark:bg-slate-500/30 rounded-full blur-xl animate-pulse"/>
                                            <div
                                                className="relative bg-gradient-to-br from-slate-400 to-gray-500 p-3 rounded-full">
                                                <Coffee className="w-6 h-6 text-white"/>
                                            </div>
                                        </div>
                                        <div className="text-center">
                                            <h3 className="font-semibold text-gray-800 dark:text-gray-100 mb-1">
                                                End of the archives
                                            </h3>
                                            <p className="text-sm text-gray-600 dark:text-gray-400">
                                                You've read all available headlines. Pull down for the latest!
                                            </p>
                                        </div>
                                        <button
                                            onClick={() => window.scrollTo({top: 0, behavior: 'smooth'})}
                                            className="flex items-center gap-2 mt-2 px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300 bg-slate-100/50 dark:bg-slate-900/30 hover:bg-slate-200/50 dark:hover:bg-slate-800/30 rounded-full transition-all duration-200 hover:scale-105"
                                        >
                                            <ArrowUp className="w-4 h-4"/>
                                            Back to top
                                        </button>
                                    </div>
                                </div>
                            </div>
                        )}
                    </>
                )}
            </div>

            {/* Floating refresh button */}
            <RefreshButton
                onRefresh={handleRefresh}
                isLoading={isLoadingArticles}
            />
        </Layout>
    );
};

export default Index;
