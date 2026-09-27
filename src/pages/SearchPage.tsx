import React, {useState, useEffect, useRef, useCallback, useLayoutEffect} from 'react';
import {t} from '@/i18n';
import {useAuth} from '@/contexts/AuthContext';
import Layout from '@/components/Layout';
import {Input} from '@/components/ui/input';
import {Button} from '@/components/ui/button';
import {Tabs, TabsList, TabsTrigger, TabsContent} from '@/components/ui/tabs';
import {Slider} from '@/components/ui/slider';
import {Search as SearchIcon, X, RefreshCw, Sparkles, BookOpen, Smartphone, Mouse} from 'lucide-react';
import NewsCard from '@/components/NewsCard';
import {trackEvent} from '@/lib/firebase';
import {Helmet} from "react-helmet-async";
import SplashScreen from "@/components/SplashScreen.tsx";
import {useLocation, useSearchParams} from "react-router-dom";
import {fetchArticleById, fetchArticles, fetchNewerArticles, hydrateArticlesByIds} from "@/lib/repos/articleRepo.ts";
import {useSources} from "@/contexts/SourcesContext.tsx";
import {useDispatch, useSelector} from "react-redux";
import type {AppDispatch, RootState} from "@/store";
import {performConfigurableSemanticSearch} from "@/lib/repos/semanticSearchRepo";
import {selectListState, clearListState} from "@/lib/repos/listStateSlice.ts";
import {useScrollPosition} from "@/hooks/useScrollPosition.ts";
import {useRegisterRefresh} from "@/contexts/RefreshContext.tsx";
import PullToRefresh from "@/components/PullToRefresh.tsx";
import Article from "@/types/Article.ts";
import MasonryLayout from "@/components/MasonryLayout";
import CardLayoutToggle from "@/components/CardLayoutToggle";
import {usePageCardLayout} from "@/hooks/usePageCardLayout";
import {
    getPrefs,
    setPrefs,
    getSearchQuery,
    setSearchQuery as saveSearchQuery,
    type SearchMode
} from "@/lib/storage/preferences.ts";

const appUrl = import.meta.env.VITE_APP_URL;

// Recency preference labels and values
const RECENCY_OPTIONS = [
    {label: 'Off', value: 0, description: 'Relevance only'},
    {label: 'Low', value: 0.1, description: 'Slight preference'},
    {label: 'Medium', value: 0.2, description: 'Balanced'},
    {label: 'High', value: 0.4, description: 'Strong preference'},
];

const SearchPage = () => {
    const {pathname} = useLocation();
    const canonical = `${appUrl}${pathname}`;
    const [searchParams, setSearchParams] = useSearchParams();

    const {isLoading} = useAuth();
    const [layout, setLayout] = usePageCardLayout('search');
    const dispatch = useDispatch<AppDispatch>();

    // Search mode (load from preferences)
    const [searchMode, setSearchMode] = useState<SearchMode>(() => getPrefs().searchMode);

    // Common state - restore query from sessionStorage based on mode
    const [searchQuery, setSearchQuery] = useState(() => {
        const mode = getPrefs().searchMode;
        return getSearchQuery(mode);
    });
    const [hasSearched, setHasSearched] = useState(() => {
        const mode = getPrefs().searchMode;
        return !!getSearchQuery(mode);
    });

    // Classic search state
    const [articles, setArticles] = useState<Article[]>([]);
    const [isLoadingArticles, setIsLoadingArticles] = useState(true);
    const [lastDateReceived, setLastDateReceived] = useState<number | null>(null);
    const [hasMore, setHasMore] = useState(true);

    // Smart search state
    const [smartResults, setSmartResults] = useState<any[]>([]);
    const [isSmartLoading, setIsSmartLoading] = useState(false);
    const [maxResults, setMaxResults] = useState(10);
    const [recencyIndex, setRecencyIndex] = useState(2); // Medium by default

    // Sources from centralized in-memory cache
    const {sources: allSources, getSource, isLoading: isSourcesLoading} = useSources();
    const isSourcesLoaded = !isSourcesLoading;

    // Stable refs for callbacks/effects
    const lastDateReceivedRef = useRef(lastDateReceived);
    const hasMoreRef = useRef(hasMore);
    const fetchedKeyRef = useRef<string | null>(null);
    const restorationAttemptedRef = useRef(false);
    const isLoadingRef = useRef(false);
    const [pendingScrollPosition, setPendingScrollPosition] = useState<number | null>(null);

    const observer = useRef<IntersectionObserver | null>(null);

    // Newer articles state for classic mode
    const [firstDateReceived, setFirstDateReceived] = useState<number | null>(null);
    const firstDateReceivedRef = useRef(firstDateReceived);
    const [isLoadingNewer, setIsLoadingNewer] = useState(false);
    const isLoadingNewerRef = useRef(false);

    // Page key for Redux cache (includes search mode and query)
    const currentQuery = searchParams.get("q") || searchQuery;
    const classicPageKey = `search_classic_${currentQuery.trim().toLowerCase()}`;
    const smartPageKey = `search_smart_${currentQuery.trim().toLowerCase()}`;
    const pageKey = searchMode === 'classic' ? classicPageKey : smartPageKey;

    // Redux selectors
    const cachedClassicState = useSelector((state: RootState) => selectListState(state, classicPageKey));
    const cachedSmartState = useSelector((state: RootState) => selectListState(state, smartPageKey));

    // Scroll position hook (enabled for both classic and smart when there are results)
    const currentResults = searchMode === 'classic' ? articles : smartResults;
    const {saveListState} = useScrollPosition({
        pageKey,
        enabled: currentResults.length > 0,
    });

    useEffect(() => {
        lastDateReceivedRef.current = lastDateReceived;
    }, [lastDateReceived]);

    useEffect(() => {
        hasMoreRef.current = hasMore;
    }, [hasMore]);

    useEffect(() => {
        firstDateReceivedRef.current = firstDateReceived;
    }, [firstDateReceived]);

    // Save list state before unmounting (both modes)
    useEffect(() => {
        return () => {
            if (searchMode === 'classic' && articles.length > 0) {
                saveListState({
                    articleIds: articles.map(a => a.id),
                    lastDateReceived: lastDateReceivedRef.current,
                    firstDateReceived: firstDateReceivedRef.current,
                    hasMore: hasMoreRef.current,
                });
            } else if (searchMode === 'smart' && smartResults.length > 0) {
                saveListState({
                    articleIds: smartResults.map(a => a.id),
                    lastDateReceived: null,
                    hasMore: false,
                    isSmartSearch: true,
                    smartSearchQuery: searchQuery,
                    smartSearchSettings: {
                        maxResults,
                        recencyIndex,
                    },
                });
            }
        };
    }, [articles, smartResults, searchMode, saveListState, searchQuery, maxResults, recencyIndex]);


    // Load more articles that MATCH the current query (repo-level filtering)
    const loadArticles = useCallback(async (firstLoad = false) => {
        // Prevent duplicate concurrent calls
        if (isLoadingRef.current) return;

        if (!isSourcesLoaded || Object.keys(allSources).length === 0) {
            setIsLoadingArticles(false);
            return;
        }
        if (!hasMoreRef.current) return;

        const q = (searchParams.get("q") || searchQuery).trim();
        if (!q) {
            setIsLoadingArticles(false);
            return;
        }

        isLoadingRef.current = true;
        setIsLoadingArticles(true);
        try {
            const sourceIds = Object.keys(allSources);
            const res = await dispatch(
                fetchArticles({
                    sourceIds,
                    lastDateReceived: firstLoad ? null : (lastDateReceivedRef.current ?? null),
                    keyword: q,
                })
            ).unwrap();

            if (res.articles.length > 0) {
                setArticles(prev => [...prev, ...res.articles]);
                setLastDateReceived(res.lastDateReceived);
                // Set first date received on first load for pull-to-refresh
                if (firstLoad) {
                    setFirstDateReceived(res.articles[0].dateReceived);
                }
            }

            setHasMore(!res.reachedEnd);
        } catch (e) {
            console.error('Error loading articles:', e);
        } finally {
            isLoadingRef.current = false;
            setIsLoadingArticles(false);
        }
    }, [dispatch, allSources, isSourcesLoaded, searchParams, searchQuery]);

    // Refresh handler for the RefreshButton
    const handleRefresh = useCallback(() => {
        dispatch(clearListState(pageKey));
        setArticles([]);
        setLastDateReceived(null);
        setFirstDateReceived(null);
        setHasMore(true);
        fetchedKeyRef.current = null;
        restorationAttemptedRef.current = true;
        loadArticles(true);
    }, [dispatch, pageKey, loadArticles]);

    // Register this page's refresh handler with the global FloatingActions (classic mode only)
    useRegisterRefresh(
        searchMode === 'classic' && hasSearched ? handleRefresh : null,
        isLoadingArticles
    );

    // Load NEWER articles (pull-to-refresh) for classic mode
    const loadNewerArticles = useCallback(async () => {
        if (isLoadingNewerRef.current) return;

        if (!isSourcesLoaded || Object.keys(allSources).length === 0) {
            return;
        }

        if (!firstDateReceivedRef.current) return;

        const q = (searchParams.get("q") || searchQuery).trim();
        if (!q) return;

        isLoadingNewerRef.current = true;
        setIsLoadingNewer(true);

        try {
            const sourceIds = Object.keys(allSources);

            const result = await dispatch(
                fetchNewerArticles({sourceIds, firstDateReceived: firstDateReceivedRef.current, keyword: q})
            ).unwrap();

            if (result.articles.length > 0) {
                // Prepend newer articles
                setArticles(prev => [...result.articles, ...prev]);
                setFirstDateReceived(result.firstDateReceived);
                trackEvent('pull_to_refresh_search');
            }
        } catch (e) {
            console.error('Error loading newer articles:', e);
        } finally {
            isLoadingNewerRef.current = false;
            setIsLoadingNewer(false);
        }
    }, [dispatch, allSources, isSourcesLoaded, searchParams, searchQuery]);

    // Smart search function
    const performSmartSearch = useCallback(async () => {
        const q = searchQuery.trim();
        if (!q) return;

        setIsSmartLoading(true);
        setSmartResults([]);

        try {
            const recencyWeight = RECENCY_OPTIONS[recencyIndex].value;
            const results = await performConfigurableSemanticSearch(q, {
                maxResults,
                recencyBoost: recencyWeight,
            });

            if (results.length > 0) {
                // Fetch full article details for each result
                const fetchedArticles = await Promise.all(
                    results.map((r) =>
                        dispatch(
                            fetchArticleById({
                                sourceId: r.source,
                                articleId: r.key,
                            })
                        ).unwrap()
                    )
                );

                // Filter out any nulls
                const validArticles = fetchedArticles.filter((x): x is NonNullable<typeof x> => !!x);

                setSmartResults(validArticles);
            }
        } catch (error) {
            console.error('Smart search error:', error);
        } finally {
            setIsSmartLoading(false);
        }
    }, [searchQuery, maxResults, recencyIndex, dispatch]);

    // Initialize from URL ?q=...
    useEffect(() => {
        const q = (searchParams.get("q") || "").trim();
        if (q) {
            setSearchQuery(q);
            setHasSearched(true);
        } else {
            // If q is removed, reset search UI & state
            setHasSearched(false);
            setArticles([]);
            setSmartResults([]);
            setLastDateReceived(null);
            setHasMore(true);
            setIsLoadingArticles(false);
            fetchedKeyRef.current = null;
            restorationAttemptedRef.current = false;
        }
    }, [searchParams]);

    // When query changes (via input or URL), reset pagination and fetch with repo-level filtering
    useEffect(() => {
        if (isLoading) return;
        if (searchMode !== 'classic') return;

        const q = (searchParams.get("q") || searchQuery).trim();
        if (!q) return;

        const key = q.toLowerCase();
        if (fetchedKeyRef.current === key) return;
        fetchedKeyRef.current = key;

        // Try to restore from cache
        if (!restorationAttemptedRef.current && cachedClassicState && cachedClassicState.articleIds.length > 0) {
            restorationAttemptedRef.current = true;

            // Hydrate articles from cache, re-fetching any evicted by FIFO cap
            dispatch(hydrateArticlesByIds({articleIds: cachedClassicState.articleIds}))
                .unwrap()
                .then((restoredArticles) => {
                    if (restoredArticles.length > 0) {
                        setArticles(restoredArticles);
                        setLastDateReceived(cachedClassicState.lastDateReceived);
                        setFirstDateReceived(cachedClassicState.firstDateReceived);
                        setHasMore(cachedClassicState.hasMore);
                        setIsLoadingArticles(false);
                        setPendingScrollPosition(cachedClassicState.scrollPosition);
                    } else {
                        setArticles([]);
                        setLastDateReceived(null);
                        setHasMore(true);
                        loadArticles(true);
                    }
                })
                .catch(() => {
                    setArticles([]);
                    setLastDateReceived(null);
                    setHasMore(true);
                    loadArticles(true);
                });
            return;
        }

        restorationAttemptedRef.current = true;

        // No cache, load fresh
        setArticles([]);
        setLastDateReceived(null);
        setHasMore(true);

        loadArticles(true);
    }, [isLoading, searchParams, searchQuery, searchMode, cachedClassicState, loadArticles, dispatch]);

    // Restore scroll position after articles are rendered (both modes)
    useLayoutEffect(() => {
        const resultsLength = searchMode === 'classic' ? articles.length : smartResults.length;
        if (pendingScrollPosition !== null && resultsLength > 0) {
            // Double RAF ensures DOM is fully painted before scrolling
            requestAnimationFrame(() => {
                requestAnimationFrame(() => {
                    window.scrollTo(0, pendingScrollPosition);
                    setPendingScrollPosition(null);
                });
            });
        }
    }, [pendingScrollPosition, articles.length, smartResults.length, searchMode]);

    // Smart search restoration effect
    useEffect(() => {
        if (isLoading) return;
        if (searchMode !== 'smart') return;
        if (!searchQuery.trim()) return;
        if (smartResults.length > 0) return; // Already have results
        if (restorationAttemptedRef.current) return;

        // Try to restore from cache
        if (cachedSmartState && cachedSmartState.articleIds.length > 0) {
            restorationAttemptedRef.current = true;

            // Hydrate articles from cache, re-fetching any evicted by FIFO cap
            dispatch(hydrateArticlesByIds({articleIds: cachedSmartState.articleIds}))
                .unwrap()
                .then((restoredArticles) => {
                    if (restoredArticles.length > 0) {
                        setSmartResults(restoredArticles);
                        setHasSearched(true);

                        // Restore settings if available
                        if (cachedSmartState.smartSearchSettings) {
                            setMaxResults(cachedSmartState.smartSearchSettings.maxResults);
                            setRecencyIndex(cachedSmartState.smartSearchSettings.recencyIndex);
                        }

                        setPendingScrollPosition(cachedSmartState.scrollPosition);
                    }
                })
                .catch(() => {
                    // Silently fail — user can re-search
                });
        }
    }, [isLoading, searchMode, searchQuery, smartResults.length, cachedSmartState, dispatch]);

    const lastArticleRef = useCallback(
        (node: HTMLDivElement) => {
            if (isLoadingArticles) return;

            if (observer.current) observer.current.disconnect();

            observer.current = new IntersectionObserver(entries => {
                if (entries[0].isIntersecting && hasMoreRef.current) {
                    loadArticles();
                }
            });

            if (node) observer.current.observe(node);
        },
        [isLoadingArticles, loadArticles]
    );

    // Handlers
    const handleSearch = () => {
        const q = searchQuery.trim();
        if (!q) return;

        setHasSearched(true);
        trackEvent(`search_${searchMode}`);

        // Reset restoration flag for new search
        restorationAttemptedRef.current = false;

        // Save query to sessionStorage
        saveSearchQuery(searchMode, q);

        if (searchMode === 'classic') {
            // Reflect in URL (triggers effect above to reset & fetch)
            setSearchParams({q}, {replace: true});
        } else {
            // Smart search - run directly
            performSmartSearch();
        }
    };

    const clearSearch = () => {
        setSearchQuery('');
        setHasSearched(false);

        // Reset pagination and list
        setArticles([]);
        setSmartResults([]);
        setLastDateReceived(null);
        setHasMore(true);
        setIsLoadingArticles(false);
        fetchedKeyRef.current = null;
        restorationAttemptedRef.current = false;

        // Clear saved search query for current mode
        saveSearchQuery(searchMode, '');

        // Remove ?q from URL
        setSearchParams((prev) => {
            const sp = new URLSearchParams(prev);
            sp.delete('q');
            return sp;
        }, {replace: true});
    };

    const handleModeChange = (mode: string) => {
        const newMode = mode as SearchMode;
        setSearchMode(newMode);

        // Persist the preference
        const prefs = getPrefs();
        setPrefs({...prefs, searchMode: newMode});

        // Reset state for the new mode
        fetchedKeyRef.current = null;
        restorationAttemptedRef.current = false;

        // Restore query for the new mode and clear current results
        if (newMode === 'classic') {
            const classicQuery = getSearchQuery('classic');
            setSearchQuery(classicQuery);
            setSmartResults([]);
            setArticles([]);
            setHasSearched(!!classicQuery);
            // If there's a saved query, set the URL param to trigger restoration
            if (classicQuery) {
                setSearchParams({q: classicQuery}, {replace: true});
            }
        } else {
            const smartQuery = getSearchQuery('smart');
            setSearchQuery(smartQuery);
            setArticles([]);
            setSmartResults([]);
            setHasSearched(!!smartQuery);
        }
    };

    useEffect(() => () => observer.current?.disconnect(), []);

    if (isLoading) {
        return <SplashScreen/>;
    }

    const isCurrentlyLoading = searchMode === 'classic' ? isLoadingArticles : isSmartLoading;

    return (
        <Layout>
            <Helmet>
                <title>{t('meta.searchTitle')}</title>

                <link rel="canonical" href={canonical}/>
                <meta property="og:url" content={canonical}/>

                <meta property="og:title" content={t('meta.searchTitle')}/>
                <meta name="twitter:title" content={t('meta.searchTitle')}/>

                <meta name="description" content={t('meta.searchDesc')}/>
                <meta name="keywords"
                      content="news search, AI news search, semantic news search, intelligent news finder, breaking news search, find news articles, search news topics, trending news search"/>
                <meta property="og:description" content={t('meta.searchDesc')}/>
                <meta name="twitter:description" content={t('meta.searchDesc')}/>
            </Helmet>

            <div className="max-w-4xl mx-auto">
                <h1 className="text-2xl font-bold mb-6">{t('search.title')}</h1>

                {/* Search Mode Tabs */}
                <Tabs value={searchMode} onValueChange={handleModeChange} className="mb-6">
                    <TabsList className="grid w-full grid-cols-2">
                        <TabsTrigger value="classic" className="flex items-center gap-2">
                            <BookOpen size={16}/>
                            {t('search.classic')}
                        </TabsTrigger>
                        <TabsTrigger value="smart" className="flex items-center gap-2">
                            <Sparkles size={16}/>
                            {t('search.smart')}
                        </TabsTrigger>
                    </TabsList>

                    <TabsContent value="classic">
                        <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
                            {t('search.classicDesc')}
                        </p>
                    </TabsContent>

                    <TabsContent value="smart">
                        <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
                            {t('search.smartDesc')}
                        </p>

                        {/* Smart Search Settings */}
                        <div className="bg-gray-50 dark:bg-gray-800/50 rounded-lg p-4 mb-4 space-y-4">
                            {/* Number of results slider */}
                            <div>
                                <div className="flex justify-between items-center mb-2">
                                    <label className="text-sm font-medium">
                                        {t('search.numResults')}
                                    </label>
                                    <span className="text-sm text-gray-500 dark:text-gray-400 font-mono">
                                {maxResults}
                            </span>
                                </div>
                                <Slider
                                    value={[maxResults]}
                                    onValueChange={(v) => setMaxResults(v[0])}
                                    min={1}
                                    max={50}
                                    step={1}
                                    className="w-full"
                                />
                                <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                                    {t('search.numResultsHint')}
                                </p>
                            </div>

                            {/* Recency preference slider */}
                            <div>
                                <div className="flex justify-between items-center mb-2">
                                    <label className="text-sm font-medium">
                                        {t('search.preferRecent')}
                                    </label>
                                    <span className="text-sm text-gray-500 dark:text-gray-400">
                                {RECENCY_OPTIONS[recencyIndex].label}
                            </span>
                                </div>
                                <Slider
                                    value={[recencyIndex]}
                                    onValueChange={(v) => setRecencyIndex(v[0])}
                                    min={0}
                                    max={3}
                                    step={1}
                                    className="w-full"
                                />
                                <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                                    {RECENCY_OPTIONS[recencyIndex].description} · {t('search.preferRecentHint')}
                                </p>
                            </div>
                        </div>
                    </TabsContent>
                </Tabs>

                {/* Search Input */}
                <div className="mb-8">
                    <div className="flex gap-2">
                        <div className="relative flex-grow">
                            <SearchIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"
                                        size={18}/>
                            <Input
                                placeholder={searchMode === 'smart'
                                    ? t('search.smartPlaceholderLong')
                                    : t('search.classicPlaceholderLong')}
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="pl-10 pr-10"
                                onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                            />
                            {searchQuery && (
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    className="absolute right-1 top-1/2 transform -translate-y-1/2"
                                    onClick={clearSearch}
                                >
                                    <X size={16}/>
                                </Button>
                            )}
                        </div>
                        <Button onClick={handleSearch}
                                disabled={!searchQuery.trim()}>
                            {isCurrentlyLoading ? t('common.loading') : t('search.searchButton')}
                        </Button>
                    </div>
                </div>

                {hasSearched ? (
                    <div className="space-y-6">
                        <div className="flex justify-between items-center gap-4">
                            <h2 className="text-lg font-semibold">
                                {currentResults.length} {currentResults.length === 1 ? t('search.resultCountSingular') : t('search.resultCount')}{' '}
                                "{searchQuery}"
                            </h2>
                            {currentResults.length > 0 && (
                                <CardLayoutToggle value={layout} onChange={setLayout}/>
                            )}
                        </div>

                        {currentResults.length === 0 && !isCurrentlyLoading && (searchMode === 'smart' || !hasMore) ? (
                            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-8 text-center">
                                <h3 className="text-xl font-medium mb-2">{t('search.noResults')}</h3>
                                <p className="text-gray-600 dark:text-gray-400">
                                    {searchMode === 'smart'
                                        ? t('search.noResultsSmart')
                                        : t('search.noResultsClassic')}
                                </p>
                            </div>
                        ) : searchMode === 'classic' ? (
                            <PullToRefresh onRefresh={loadNewerArticles} isLoading={isLoadingNewer}>
                                {/* Device-aware hint for getting newer articles */}
                                <div
                                    className="flex items-center justify-center gap-2 py-3 mb-4 text-sm text-gray-500 dark:text-gray-400 bg-gradient-to-r from-transparent via-gray-100/50 dark:via-gray-800/50 to-transparent rounded-lg">
                                    {'ontouchstart' in window || navigator.maxTouchPoints > 0 ? (
                                        <>
                                            <Smartphone className="w-4 h-4"/>
                                            <span>{t('search.pullDownResults')}</span>
                                        </>
                                    ) : (
                                        <>
                                            <Mouse className="w-4 h-4"/>
                                            <span>{t('search.scrollUpResults')}</span>
                                        </>
                                    )}
                                </div>
                                {layout === "masonry" ? (
                                    <MasonryLayout>
                                        {currentResults.map((article, index) => (
                                            <div
                                                key={`${article.source}-${article.id}`}
                                                ref={index === currentResults.length - 1 ? lastArticleRef : undefined}
                                                className="w-full"
                                            >
                                                <NewsCard
                                                    article={article}
                                                    sourceInfo={allSources[article.source] || getSource(article.source) || {
                                                        id: article.source,
                                                        name: article.source
                                                    }}
                                                    variant="standard"
                                                    highlightKeyword={searchQuery}
                                                    onNavigate={() => {
                                                        saveListState({
                                                            articleIds: articles.map(a => a.id),
                                                            lastDateReceived: lastDateReceivedRef.current,
                                                            hasMore: hasMoreRef.current,
                                                        });
                                                    }}
                                                />
                                            </div>
                                        ))}
                                    </MasonryLayout>
                                ) : layout === "grid" ? (
                                    <div className="card-grid">
                                        {currentResults.map((article, index) => (
                                            <div
                                                key={`${article.source}-${article.id}`}
                                                ref={index === currentResults.length - 1 ? lastArticleRef : undefined}
                                                className="w-full"
                                            >
                                                <NewsCard
                                                    article={article}
                                                    sourceInfo={allSources[article.source] || getSource(article.source) || {
                                                        id: article.source,
                                                        name: article.source
                                                    }}
                                                    variant="standard"
                                                    highlightKeyword={searchQuery}
                                                    onNavigate={() => {
                                                        saveListState({
                                                            articleIds: articles.map(a => a.id),
                                                            lastDateReceived: lastDateReceivedRef.current,
                                                            hasMore: hasMoreRef.current,
                                                        });
                                                    }}
                                                />
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <div className="card-list flex flex-col gap-4">
                                        {currentResults.map((article, index) => (
                                            <div
                                                key={`${article.source}-${article.id}`}
                                                ref={index === currentResults.length - 1 ? lastArticleRef : undefined}
                                                className="w-full"
                                            >
                                                <NewsCard
                                                    article={article}
                                                    sourceInfo={allSources[article.source] || getSource(article.source) || {
                                                        id: article.source,
                                                        name: article.source
                                                    }}
                                                    variant="compact"
                                                    highlightKeyword={searchQuery}
                                                    onNavigate={() => {
                                                        saveListState({
                                                            articleIds: articles.map(a => a.id),
                                                            lastDateReceived: lastDateReceivedRef.current,
                                                            hasMore: hasMoreRef.current,
                                                        });
                                                    }}
                                                />
                                            </div>
                                        ))}
                                    </div>
                                )}

                                {/* spinner while loading more */}
                                {isLoadingArticles && hasMore && (
                                    <div className="h-4 w-full flex justify-center items-center py-4">
                                        <RefreshCw className="animate-spin text-gray-400" size={24}/>
                                    </div>
                                )}

                                {/* sentinel for infinite scroll */}
                                <div ref={lastArticleRef} className="h-4 w-full pointer-events-none"></div>

                                {!hasMore && articles.length > 0 && (
                                    <div className="text-center py-4 text-gray-500 dark:text-gray-400">
                                        {t('index.endOfArchives')}
                                    </div>
                                )}
                            </PullToRefresh>
                        ) : (
                            layout === "masonry" ? (
                                <MasonryLayout>
                                    {currentResults.map((article) => (
                                        <div key={`${article.source}-${article.id}`} className="w-full">
                                            <NewsCard
                                                article={article}
                                                sourceInfo={allSources[article.source] || getSource(article.source) || {
                                                    id: article.source,
                                                    name: article.source
                                                }}
                                                variant="standard"
                                                highlightKeyword={searchQuery}
                                                onNavigate={() => {
                                                    saveListState({
                                                        articleIds: smartResults.map(a => a.id),
                                                        lastDateReceived: null,
                                                        hasMore: false,
                                                        isSmartSearch: true,
                                                        smartSearchQuery: searchQuery,
                                                        smartSearchSettings: {
                                                            maxResults,
                                                            recencyIndex,
                                                        },
                                                    });
                                                }}
                                            />
                                        </div>
                                    ))}
                                </MasonryLayout>
                            ) : layout === "grid" ? (
                                <div className="card-grid">
                                    {currentResults.map((article) => (
                                        <div key={`${article.source}-${article.id}`} className="w-full">
                                            <NewsCard
                                                article={article}
                                                sourceInfo={allSources[article.source] || getSource(article.source) || {
                                                    id: article.source,
                                                    name: article.source
                                                }}
                                                variant="standard"
                                                highlightKeyword={searchQuery}
                                                onNavigate={() => {
                                                    saveListState({
                                                        articleIds: smartResults.map(a => a.id),
                                                        lastDateReceived: null,
                                                        hasMore: false,
                                                        isSmartSearch: true,
                                                        smartSearchQuery: searchQuery,
                                                        smartSearchSettings: {
                                                            maxResults,
                                                            recencyIndex,
                                                        },
                                                    });
                                                }}
                                            />
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="card-list flex flex-col gap-4">
                                    {currentResults.map((article) => (
                                        <div key={`${article.source}-${article.id}`} className="w-full">
                                            <NewsCard
                                                article={article}
                                                sourceInfo={allSources[article.source] || getSource(article.source) || {
                                                    id: article.source,
                                                    name: article.source
                                                }}
                                                variant="compact"
                                                highlightKeyword={searchQuery}
                                                onNavigate={() => {
                                                    saveListState({
                                                        articleIds: smartResults.map(a => a.id),
                                                        lastDateReceived: null,
                                                        hasMore: false,
                                                        isSmartSearch: true,
                                                        smartSearchQuery: searchQuery,
                                                        smartSearchSettings: {
                                                            maxResults,
                                                            recencyIndex,
                                                        },
                                                    });
                                                }}
                                            />
                                        </div>
                                    ))}
                                </div>
                            )
                        )}

                        {isCurrentlyLoading && currentResults.length === 0 && (
                            <div className="flex justify-center py-4">
                                <RefreshCw className="animate-spin text-gray-400" size={24}/>
                            </div>
                        )}
                    </div>
                ) : (
                    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-8 text-center">
                        <h3 className="text-xl font-medium mb-2">{t('search.startSearching')}</h3>
                        <p className="text-gray-600 dark:text-gray-400">
                            {searchMode === 'smart'
                                ? t('search.startSearchingSmart')
                                : t('search.startSearchingClassic')}
                        </p>
                    </div>
                )}
            </div>

        </Layout>
    );
};

export default SearchPage;
