import React, {useEffect, useState, useRef, useCallback, useMemo, useLayoutEffect} from 'react';
import {useAuth} from '@/contexts/AuthContext';
import {t} from '@/i18n';
import Layout from '@/components/Layout';
import NewsCard from '@/components/NewsCard';
import {Alert, AlertDescription, AlertTitle} from '@/components/ui/alert';
import {RefreshCw, AlertTriangle, Coffee, ArrowUp, Smartphone, Mouse, ExternalLink, X} from 'lucide-react';
import {Button} from '@/components/ui/button';
import SplashScreen from '@/components/SplashScreen';
import {useDispatch, useSelector} from 'react-redux';
import type {AppDispatch, RootState} from '@/store';
import {fetchArticles, fetchNewerArticles, hydrateArticlesByIds, getSourceInfoById} from "@/lib/repos/articleRepo.ts";
import {trackEvent} from "@/lib/firebase";
import {selectListState, clearListState} from "@/lib/repos/listStateSlice.ts";
import {useScrollPosition} from "@/hooks/useScrollPosition.ts";
import {useRegisterRefresh} from "@/contexts/RefreshContext.tsx";
import PullToRefresh from "@/components/PullToRefresh.tsx";
import Article from "@/types/Article.ts";
import type Source from "@/types/Source.ts";
import {Helmet} from "react-helmet-async";
import {useLocation, useSearchParams} from "react-router-dom";
import MasonryLayout from "@/components/MasonryLayout";
import CardLayoutToggle from "@/components/CardLayoutToggle";
import {usePageCardLayout} from "@/hooks/usePageCardLayout";
import SourceSidebar from "@/components/SourceSidebar";
import {hexToRgba} from "@/lib/utils";

const appUrl = import.meta.env.VITE_APP_URL;

const Index = () => {
    const {pathname} = useLocation();
    const [searchParams, setSearchParams] = useSearchParams();
    const {userData, isLoading} = useAuth();
    const [layout, setLayout] = usePageCardLayout('index');

    const dispatch = useDispatch<AppDispatch>();

    // Source filter state (initialized from URL if present)
    const [selectedSourceId, setSelectedSourceId] = useState<string | null>(() => {
        return searchParams.get("source") || null;
    });
    const selectedSourceIdRef = useRef<string | null>(selectedSourceId);

    // Sync state when URL search params change (e.g. browser back/forward or direct link)
    const sourceFromUrl = searchParams.get("source") || null;
    useEffect(() => {
        if (sourceFromUrl !== selectedSourceId) {
            setSelectedSourceId(sourceFromUrl);
            setArticles([]);
            setLastDateReceived(null);
            setFirstDateReceived(null);
            setHasMore(true);
            setError(null);
            restorationAttemptedRef.current = false;
        }
    }, [sourceFromUrl, selectedSourceId]);

    useEffect(() => {
        selectedSourceIdRef.current = selectedSourceId;
    }, [selectedSourceId]);

    const pageKey = selectedSourceId ? `index_${selectedSourceId}` : "index";
    const canonical = `${appUrl}${pathname}${selectedSourceId ? `?source=${encodeURIComponent(selectedSourceId)}` : ''}`;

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
    const cachedListState = useSelector((state: RootState) => selectListState(state, pageKey));

    // Scroll position hook
    const {saveListState} = useScrollPosition({
        pageKey,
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

    const feedKey = useMemo(() => {
        return `${sourcesKey || ""}_${selectedSourceId || "all"}`;
    }, [sourcesKey, selectedSourceId]);

    const fetchedKeyRef = useRef<string | null>(null);

    // If selected source is not in user's saved sources (e.g. accessed directly via URL), fetch its details
    const [externalSourceInfo, setExternalSourceInfo] = useState<Source | null>(null);

    useEffect(() => {
        if (!selectedSourceId) {
            setExternalSourceInfo(null);
            return;
        }
        if (userData?.sources && userData.sources[selectedSourceId]) {
            setExternalSourceInfo(null);
            return;
        }
        getSourceInfoById(selectedSourceId)
            .then((info) => {
                if (info) setExternalSourceInfo(info as Source);
            })
            .catch(() => {});
    }, [selectedSourceId, userData?.sources]);

    const selectedSourceInfo = (selectedSourceId && userData?.sources?.[selectedSourceId]) || externalSourceInfo;

    // Handle source selection from sidebar
    const handleSelectSource = useCallback((sourceId: string | null) => {
        if (sourceId === selectedSourceId) return;
        setSelectedSourceId(sourceId);

        // Update URL query parameters
        setSearchParams((prev) => {
            const next = new URLSearchParams(prev);
            if (sourceId) {
                next.set("source", sourceId);
            } else {
                next.delete("source");
            }
            return next;
        }, { replace: false });

        dispatch(clearListState(sourceId ? `index_${sourceId}` : "index"));
        setArticles([]);
        setLastDateReceived(null);
        setFirstDateReceived(null);
        setHasMore(true);
        setError(null);
        restorationAttemptedRef.current = false;
        window.scrollTo({top: 0, behavior: 'smooth'});
    }, [selectedSourceId, dispatch, setSearchParams]);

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

        // If no user sources and no specific selected source, nothing to load
        if (!selectedSourceIdRef.current && (!userData?.sources || Object.keys(userData.sources).length === 0)) {
            setIsLoadingArticles(false);
            return;
        }

        if (!hasMoreRef.current) return;

        isLoadingRef.current = true;
        setIsLoadingArticles(true);
        setError(null);

        try {
            const sourceIds = selectedSourceIdRef.current
                ? [selectedSourceIdRef.current]
                : (userData?.sources ? Object.keys(userData.sources) : []);

            // ⬇️ call the thunk with optional selectedSourceId
            const result = await dispatch(
                fetchArticles({
                    sourceIds,
                    lastDateReceived: firstLoad ? null : lastDateReceivedRef.current,
                    selectedSourceId: selectedSourceIdRef.current,
                })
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

        if (!selectedSourceIdRef.current && (!userData?.sources || Object.keys(userData.sources).length === 0)) {
            return;
        }

        if (!firstDateReceivedRef.current) return;

        isLoadingNewerRef.current = true;
        setIsLoadingNewer(true);
        setError(null);

        try {
            const sourceIds = selectedSourceIdRef.current
                ? [selectedSourceIdRef.current]
                : (userData?.sources ? Object.keys(userData.sources) : []);

            const result = await dispatch(
                fetchNewerArticles({
                    sourceIds,
                    firstDateReceived: firstDateReceivedRef.current,
                    selectedSourceId: selectedSourceIdRef.current,
                })
            ).unwrap();

            if (result.articles.length > 0) {
                // Prepend newer articles to the beginning
                setArticles(prev => [...result.articles, ...prev]);
                setFirstDateReceived(result.firstDateReceived);
                trackEvent('pull_to_refresh_home');
            }
        } catch (e) {
            console.error('Error loading newer articles:', e);
        } finally {
            isLoadingNewerRef.current = false;
            setIsLoadingNewer(false);
        }
    }, [dispatch, userData]);

    // Refresh handler for the RefreshButton
    const handleRefresh = useCallback(() => {
        dispatch(clearListState(pageKey));
        setArticles([]);
        setLastDateReceived(null);
        setFirstDateReceived(null);
        setHasMore(true);
        fetchedKeyRef.current = null;
        loadArticles(true);
    }, [dispatch, pageKey, loadArticles]);

    // Register this page's refresh handler with the global FloatingActions
    useRegisterRefresh(handleRefresh, isLoadingArticles);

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

        if (!sourcesKey && !selectedSourceId) {
            setArticles([]);
            setLastDateReceived(null);
            return;
        }

        // If feed key changed (sources or selected source changed), clear cache and reload
        if (fetchedKeyRef.current !== null && fetchedKeyRef.current !== feedKey) {
            dispatch(clearListState(pageKey));
            setArticles([]);
            setLastDateReceived(null);
            setHasMore(true);
            fetchedKeyRef.current = feedKey;
            loadArticles(true);
            return;
        }

        if (fetchedKeyRef.current === feedKey) return;

        fetchedKeyRef.current = feedKey;

        // Try to restore from cache (only once per mount/source)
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
    }, [isLoading, sourcesKey, selectedSourceId, feedKey, pageKey, cachedListState, dispatch, loadArticles]);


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

    // Function to render articles with ads
    const renderArticles = () => {
        const items: React.ReactNode[] = [];

        articles.forEach((article, index) => {
            const isLastArticle = articles.length === index + 1;
            const articleElement = (
                <div key={`article-${article.source}-${article.id}`} className="relative">
                    <NewsCard
                        article={article}
                        sourceInfo={userData!.sources[article.source]}
                        variant={layout === "list" ? "compact" : "standard"}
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

        });

        return items;
    };

    if (isLoading || !userData) {
        return <SplashScreen/>;
    }

    return (
        <Layout>
            <Helmet>
                <title>
                    {selectedSourceInfo
                        ? `${selectedSourceInfo.name} — News Engine`
                        : t('meta.homeTitle')}
                </title>

                <link rel="canonical" href={canonical}/>
                <meta property="og:url" content={canonical}/>
                <meta name="description" content={t('meta.homeDesc')}/>
                <meta name="keywords"
                      content="latest news, breaking news, world news today, real-time news updates, news aggregator, global news, personalized news feed, live news, trending news, international news"/>
                <meta property="og:title" content={selectedSourceInfo ? `${selectedSourceInfo.name} — News Engine` : t('meta.homeTitle')}/>
                <meta property="og:description" content={t('meta.homeDesc')}/>
                <meta name="twitter:title" content={selectedSourceInfo ? `${selectedSourceInfo.name} — News Engine` : t('meta.homeTitle')}/>
                <meta name="twitter:description" content={t('meta.homeDesc')}/>
            </Helmet>

            <div className="flex flex-col lg:flex-row gap-6 items-start">
                {/* Responsive Source Filter Sidebar */}
                <SourceSidebar
                    sources={userData?.sources || {}}
                    selectedSourceId={selectedSourceId}
                    onSelectSource={handleSelectSource}
                />

                {/* Main Articles Feed */}
                <div className="flex-1 min-w-0 w-full space-y-6">
                    <div className="flex justify-between items-center gap-4 flex-wrap">
                        <div className="flex items-center gap-3">
                            <h1 className="text-2xl font-bold">
                                {selectedSourceInfo ? selectedSourceInfo.name : t('index.latestNews')}
                            </h1>
                            {isLoadingArticles && <RefreshCw className="animate-spin text-gray-400" size={20}/>}
                        </div>
                        <CardLayoutToggle value={layout} onChange={setLayout} />
                    </div>

                    {/* Active Source Filter Banner */}
                    {selectedSourceInfo && (
                        <div
                            className="flex items-center justify-between gap-3 p-3 rounded-2xl border transition-all shadow-sm"
                            style={{
                                backgroundColor: hexToRgba(selectedSourceInfo.color || '#3b82f6', 0.08),
                                borderColor: hexToRgba(selectedSourceInfo.color || '#3b82f6', 0.35),
                            }}
                        >
                            <div className="flex items-center gap-3 min-w-0">
                                <div
                                    className="flex h-9 w-9 items-center justify-center rounded-xl bg-white dark:bg-slate-800 overflow-hidden shadow-sm shrink-0"
                                    style={{border: `2px solid ${selectedSourceInfo.color || '#3b82f6'}`}}
                                >
                                    {selectedSourceInfo.icon ? (
                                        <img
                                            src={selectedSourceInfo.icon}
                                            alt={selectedSourceInfo.name}
                                            className="h-full w-full object-contain p-1"
                                        />
                                    ) : (
                                        <span className="font-bold text-xs">{selectedSourceInfo.name.charAt(0)}</span>
                                    )}
                                </div>
                                <div className="min-w-0">
                                    <div className="flex items-center gap-2">
                                        <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                                            {t('sources.filteredBy')}:
                                        </span>
                                        <span className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                                            {selectedSourceInfo.name}
                                        </span>
                                    </div>
                                    {selectedSourceInfo.url && (
                                        <a
                                            href={selectedSourceInfo.url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            referrerPolicy="no-referrer"
                                            className="text-xs text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1 mt-0.5"
                                        >
                                            <span className="truncate">{selectedSourceInfo.host || selectedSourceInfo.url}</span>
                                            <ExternalLink className="h-2.5 w-2.5 shrink-0" />
                                        </a>
                                    )}
                                </div>
                            </div>

                            <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleSelectSource(null)}
                                className="shrink-0 h-8 px-2.5 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-red-600 dark:hover:text-red-400 hover:bg-slate-200/60 dark:hover:bg-slate-800 flex items-center gap-1"
                            >
                                <X className="h-3.5 w-3.5" />
                                <span>{t('sources.clearFilter')}</span>
                            </Button>
                        </div>
                    )}

                    {error && (
                        <Alert variant="destructive">
                            <AlertTriangle className="h-4 w-4"/>
                            <AlertTitle>{t('common.error')}</AlertTitle>
                            <AlertDescription>{error}</AlertDescription>
                        </Alert>
                    )}

                    {articles.length === 0 && !isLoadingArticles ? (
                        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-8 text-center">
                            <h2 className="text-xl font-semibold mb-2">{t('index.noArticles')}</h2>
                            <p className="text-gray-600 dark:text-gray-400 mb-4">
                                {t('index.errorLoading')}
                            </p>
                            <Button asChild>
                                <a href="/settings">{t('nav.settings')}</a>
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
                                                <span>{t('index.pullDownHint')}</span>
                                            </>
                                        ) : (
                                            <>
                                                <Mouse className="w-4 h-4"/>
                                                <span>{t('index.scrollUpHint')}</span>
                                            </>
                                        )}
                                    </div>
                                )}
                                {layout === "masonry" ? (
                                    <MasonryLayout>
                                        {renderArticles()}
                                    </MasonryLayout>
                                ) : (
                                    <div
                                        className={
                                            layout === "list"
                                                ? "card-list"
                                                : "card-grid"
                                        }
                                    >
                                        {renderArticles()}
                                    </div>
                                )}
                                {/* Sentinel to ensure infinite scroll triggers across all layouts */}
                                <div ref={lastArticleRef} className="h-4 w-full pointer-events-none"></div>
                            </PullToRefresh>

                            {/* Loading indicator for older articles */}
                            {isLoadingArticles && articles.length > 0 && (
                                <div className="flex items-center justify-center gap-2 py-4">
                                    <RefreshCw className="animate-spin text-gray-400" size={24}/>
                                    <span
                                        className="text-sm text-gray-500 dark:text-gray-400">{t('index.loadingMore')}</span>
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
                                                    {t('index.endOfArchives')}
                                                </h3>
                                                <p className="text-sm text-gray-600 dark:text-gray-400">
                                                    {t('index.readAllHeadlines')}
                                                </p>
                                            </div>
                                            <button
                                                onClick={() => window.scrollTo({top: 0, behavior: 'smooth'})}
                                                className="flex items-center gap-2 mt-2 px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300 bg-slate-100/50 dark:bg-slate-900/30 hover:bg-slate-200/50 dark:hover:bg-slate-800/30 rounded-full transition-all duration-200 hover:scale-105"
                                            >
                                                <ArrowUp className="w-4 h-4"/>
                                                {t('index.backToTop')}
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </>
                    )}
                </div>
            </div>

        </Layout>
    );
};

export default Index;

