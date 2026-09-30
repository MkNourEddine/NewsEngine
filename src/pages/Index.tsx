import React, {useEffect, useState, useRef, useCallback, useMemo, useLayoutEffect} from 'react';
import {useAuth} from '@/contexts/AuthContext';
import {t} from '@/i18n';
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
import {useRegisterRefresh} from "@/contexts/RefreshContext.tsx";
import PullToRefresh from "@/components/PullToRefresh.tsx";
import Article from "@/types/Article.ts";
import {Helmet} from "react-helmet-async";
import {useNavigate, useSearchParams} from "react-router-dom";
import MasonryLayout from "@/components/MasonryLayout";
import CardLayoutToggle from "@/components/CardLayoutToggle";
import {usePageCardLayout} from "@/hooks/usePageCardLayout";
import SourceSidebar from "@/components/SourceSidebar";
import LanguageFilter from "@/components/LanguageFilter";
import {isSourceMatchingLanguage, getLanguageLabel, isValidLanguageCode} from "@/constants/languageFilter";
import {useSources} from "@/contexts/SourcesContext";


const appUrl = import.meta.env.VITE_APP_URL;

const Index = () => {
    const navigate = useNavigate();
    const [searchParams, setSearchParams] = useSearchParams();
    const {userData, isLoading} = useAuth();
    const {sources, userSources, getSource} = useSources();
    const [layout, setLayout] = usePageCardLayout('index');

    const dispatch = useDispatch<AppDispatch>();

    // Backward compatibility: redirect ?source=xxx to /source/xxx
    const sourceParam = searchParams.get("source");
    useEffect(() => {
        if (sourceParam) {
            navigate(`/source/${sourceParam}`, {replace: true});
        }
    }, [sourceParam, navigate]);

    // Language filter state synced with ?lang= query param (fully dynamic from SUPPORTED_LANGUAGES)
    const langParam = searchParams.get("lang");
    const selectedLang = useMemo(() => {
        if (!langParam) return null;
        return isValidLanguageCode(langParam) ? langParam.toLowerCase() : null;
    }, [langParam]);

    const handleSelectLang = useCallback((langCode: string | null) => {
        setSearchParams((prev) => {
            const next = new URLSearchParams(prev);
            if (langCode) {
                next.set("lang", langCode);
            } else {
                next.delete("lang");
            }
            return next;
        }, {replace: true});
    }, [setSearchParams]);

    // Show sources depending on selected language
    const filteredUserSources = useMemo(() => {
        if (!selectedLang) return userSources;
        const result: Record<string, Source> = {};
        Object.entries(userSources).forEach(([id, source]) => {
            if (isSourceMatchingLanguage(source, selectedLang)) {
                result[id] = source;
            }
        });
        return result;
    }, [userSources, selectedLang]);

    const pageKey = useMemo(() => {
        return selectedLang ? `index_${selectedLang}` : "index";
    }, [selectedLang]);

    const canonical = `${appUrl}/`;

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
        const sourceKeys = Object.keys(filteredUserSources);
        if (sourceKeys.length === 0) return null;
        return JSON.stringify(sourceKeys.sort());
    }, [filteredUserSources]);

    const feedKey = useMemo(() => {
        return `${sourcesKey || "none"}_lang_${selectedLang || "all"}`;
    }, [sourcesKey, selectedLang]);

    const fetchedKeyRef = useRef<string | null>(null);

    // Handle source selection from sidebar -> navigate to independent path
    const handleSelectSource = useCallback((sourceId: string | null) => {
        if (sourceId) {
            navigate(`/source/${sourceId}`);
        }
    }, [navigate]);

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

        const sourceIds = Object.keys(filteredUserSources);
        if (sourceIds.length === 0) {
            setIsLoadingArticles(false);
            setArticles([]);
            setHasMore(false);
            return;
        }

        if (!hasMoreRef.current) return;

        isLoadingRef.current = true;
        setIsLoadingArticles(true);
        setError(null);

        try {
            const result = await dispatch(
                fetchArticles({
                    sourceIds,
                    lastDateReceived: firstLoad ? null : lastDateReceivedRef.current,
                    selectedLang,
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
    }, [dispatch, filteredUserSources, selectedLang]);

    // Load NEWER articles (pull-to-refresh)
    const loadNewerArticles = useCallback(async () => {
        // Prevent duplicate concurrent calls
        if (isLoadingNewerRef.current) return;

        const sourceIds = Object.keys(filteredUserSources);
        if (sourceIds.length === 0) {
            return;
        }

        if (!firstDateReceivedRef.current) return;

        isLoadingNewerRef.current = true;
        setIsLoadingNewer(true);
        setError(null);

        try {
            const result = await dispatch(
                fetchNewerArticles({
                    sourceIds,
                    firstDateReceived: firstDateReceivedRef.current,
                    selectedLang,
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
    }, [dispatch, filteredUserSources, selectedLang]);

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

        if (!sourcesKey) {
            setArticles([]);
            setLastDateReceived(null);
            setIsLoadingArticles(false);
            setHasMore(false);
            fetchedKeyRef.current = feedKey;
            return;
        }

        // If feed key changed, clear cache and reload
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
    }, [isLoading, sourcesKey, feedKey, pageKey, cachedListState, dispatch, loadArticles]);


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
                        sourceInfo={sources[article.source] || getSource(article.source) || {
                            id: article.source,
                            name: article.source
                        }}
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
        <Layout
            subHeader={
                <div className="index-filters-bar">
                    <LanguageFilter
                        selectedLang={selectedLang}
                        onSelectLang={handleSelectLang}
                    />
                    <SourceSidebar
                        sources={filteredUserSources}
                        selectedSourceId={null}
                        onSelectSource={handleSelectSource}
                    />
                </div>
            }
        >
            <Helmet>
                <title>{t('meta.homeTitle')}</title>

                <link rel="canonical" href={canonical}/>
                <meta property="og:url" content={canonical}/>
                <meta name="description" content={t('meta.homeDesc')}/>
                <meta name="keywords"
                      content="latest news, breaking news, world news today, real-time news updates, news aggregator, global news, personalized news feed, live news, trending news, international news"/>
                <meta property="og:title" content={t('meta.homeTitle')}/>
                <meta property="og:description" content={t('meta.homeDesc')}/>
                <meta name="twitter:title" content={t('meta.homeTitle')}/>
                <meta name="twitter:description" content={t('meta.homeDesc')}/>
            </Helmet>

            {/* Main Articles Feed — full width */}
            <div className="space-y-6 mt-4">
                <div className="flex justify-between items-center gap-4 flex-wrap">
                    <div className="flex items-center gap-3">
                        <h1 className="text-2xl font-bold">
                            {t('index.latestNews')}
                        </h1>
                        {isLoadingArticles && <RefreshCw className="animate-spin text-gray-400" size={20}/>}
                    </div>
                    <CardLayoutToggle value={layout} onChange={setLayout}/>
                </div>

                {error && (
                    <Alert variant="destructive">
                        <AlertTriangle className="h-4 w-4"/>
                        <AlertTitle>{t('common.error')}</AlertTitle>
                        <AlertDescription>{error}</AlertDescription>
                    </Alert>
                )}

                {articles.length === 0 && !isLoadingArticles ? (
                    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-8 text-center">
                        <h2 className="text-xl font-semibold mb-2">
                            {selectedLang && Object.keys(filteredUserSources).length === 0
                                ? `No followed sources in ${getLanguageLabel(selectedLang)}`
                                : t('index.noArticles')}
                        </h2>
                        <p className="text-gray-600 dark:text-gray-400 mb-4">
                            {selectedLang && Object.keys(filteredUserSources).length === 0
                                ? `You don't follow any news sources in ${getLanguageLabel(selectedLang)} yet. You can follow sources in settings, or switch back to show all languages.`
                                : t('index.errorLoading')}
                        </p>
                        <div className="flex flex-wrap items-center justify-center gap-3">
                            {selectedLang && (
                                <Button variant="outline" onClick={() => handleSelectLang(null)}>
                                    {t('sources.allArticles') || 'Show All Languages'}
                                </Button>
                            )}
                            <Button asChild>
                                <a href="/settings">{t('nav.settings')}</a>
                            </Button>
                        </div>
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

        </Layout>
    );
};

export default Index;

