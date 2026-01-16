import React, {useState, useEffect, useRef, useCallback} from 'react';
import {useAuth} from '@/contexts/AuthContext';
import Layout from '@/components/Layout';
import {Input} from '@/components/ui/input';
import {Button} from '@/components/ui/button';
import {Tabs, TabsList, TabsTrigger, TabsContent} from '@/components/ui/tabs';
import {Slider} from '@/components/ui/slider';
import {Search as SearchIcon, X, RefreshCw, Sparkles, BookOpen} from 'lucide-react';
import NewsCard from '@/components/NewsCard';
import {trackEvent} from '@/lib/firebase';
import {Helmet} from "react-helmet-async";
import SplashScreen from "@/components/SplashScreen.tsx";
import {useLocation, useSearchParams} from "react-router-dom";
import {fetchArticleById, fetchArticles} from "@/lib/repos/articleRepo.ts";
import {fetchSources} from "@/lib/repos/sourceRepo.ts";
import {useDispatch} from "react-redux";
import type {AppDispatch} from "@/store";
import {performConfigurableSemanticSearch} from "@/lib/repos/semanticSearchRepo";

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

    const {userData, isLoading} = useAuth();
    const dispatch = useDispatch<AppDispatch>();

    // Search mode
    const [searchMode, setSearchMode] = useState<'classic' | 'smart'>('classic');

    // Common state
    const [searchQuery, setSearchQuery] = useState('');
    const [hasSearched, setHasSearched] = useState(false);

    // Classic search state
    const [articles, setArticles] = useState<any[]>([]);
    const [isLoadingArticles, setIsLoadingArticles] = useState(true);
    const [lastDateReceived, setLastDateReceived] = useState<number | null>(null);
    const [hasMore, setHasMore] = useState(true);

    // Smart search state
    const [smartResults, setSmartResults] = useState<any[]>([]);
    const [isSmartLoading, setIsSmartLoading] = useState(false);
    const [maxResults, setMaxResults] = useState(10);
    const [recencyIndex, setRecencyIndex] = useState(2); // Medium by default

    // All sources state (loaded once on mount)
    const [allSources, setAllSources] = useState<Record<string, any>>({});
    const [isSourcesLoaded, setIsSourcesLoaded] = useState(false);

    // Stable refs for callbacks/effects
    const lastDateReceivedRef = useRef(lastDateReceived);
    const hasMoreRef = useRef(hasMore);
    const fetchedKeyRef = useRef<string | null>(null);

    const observer = useRef<IntersectionObserver | null>(null);

    useEffect(() => {
        lastDateReceivedRef.current = lastDateReceived;
    }, [lastDateReceived]);

    useEffect(() => {
        hasMoreRef.current = hasMore;
    }, [hasMore]);

    // Load all sources once on mount
    useEffect(() => {
        const loadSources = async () => {
            try {
                const sources = await fetchSources();
                setAllSources(sources);
            } catch (error) {
                console.error('Error loading sources:', error);
            } finally {
                setIsSourcesLoaded(true);
            }
        };
        loadSources();
    }, []);

    // Load more articles that MATCH the current query (repo-level filtering)
    const loadArticles = useCallback(async (firstLoad = false) => {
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
            }

            setHasMore(!res.reachedEnd);
            setIsLoadingArticles(false);
        } catch (e) {
            console.error('Error loading articles:', e);
            setIsLoadingArticles(false);
        }
    }, [dispatch, allSources, isSourcesLoaded, searchParams]);

    // Smart search function
    const performSmartSearch = useCallback(async () => {
        const q = searchQuery.trim();
        if (!q) return;

        setIsSmartLoading(true);
        setSmartResults([]);

        try {
            const recencyWeight = RECENCY_OPTIONS[recencyIndex].value;
            const results = await performConfigurableSemanticSearch([q], {
                maxResults,
                recencyBoost: recencyWeight,
            });

            if (results.length > 0) {
                // Fetch full article details for each result
                const articles = await Promise.all(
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
                const validArticles = articles.filter((x): x is NonNullable<typeof x> => !!x);

                setSmartResults(validArticles);
            }
        } catch (error) {
            console.error('Smart search error:', error);
        } finally {
            setIsSmartLoading(false);
        }
    }, [searchQuery, maxResults, recencyIndex]);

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

        setArticles([]);
        setLastDateReceived(null);
        setHasMore(true);

        loadArticles(true);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [isLoading, searchParams, searchQuery, searchMode]);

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
        trackEvent(`search_${searchMode}`, {search_term: q});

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

        // Remove ?q from URL
        setSearchParams((prev) => {
            const sp = new URLSearchParams(prev);
            sp.delete('q');
            return sp;
        }, {replace: true});
    };

    const handleModeChange = (mode: string) => {
        setSearchMode(mode as 'classic' | 'smart');
        // Reset results when switching modes
        setArticles([]);
        setSmartResults([]);
        setHasSearched(false);
        fetchedKeyRef.current = null;
    };

    useEffect(() => () => observer.current?.disconnect(), []);

    if (isLoading) {
        return <SplashScreen/>;
    }

    const isCurrentlyLoading = searchMode === 'classic' ? isLoadingArticles : isSmartLoading;
    const currentResults = searchMode === 'classic' ? articles : smartResults;

    return (
        <Layout>

            <Helmet>
                <title>Search News | News Engine</title>

                <link rel="canonical" href={canonical}/>
                <meta property="og:url" content={canonical}/>

                <meta property="og:title" content="Search News | News Engine"/>
                <meta name="twitter:title" content="Search News | News Engine"/>

                <meta name="description" content="Find breaking news and explore trending topics across the globe."/>
                <meta name="keywords"
                      content="news search, AI news search, semantic news search, intelligent news finder, breaking news search, find news articles, search news topics, trending news search"/>
                <meta property="og:description"
                      content="Find breaking news and explore trending topics across the globe."/>
                <meta name="twitter:description"
                      content="Find breaking news and explore trending topics across the globe."/>
            </Helmet>

            <div className="max-w-4xl mx-auto">
                <h1 className="text-2xl font-bold mb-6">Search News</h1>

                {/* Search Mode Tabs */}
                <Tabs value={searchMode} onValueChange={handleModeChange} className="mb-6">
                    <TabsList className="grid w-full grid-cols-2">
                        <TabsTrigger value="classic" className="flex items-center gap-2">
                            <BookOpen size={16}/>
                            Classic
                        </TabsTrigger>
                        <TabsTrigger value="smart" className="flex items-center gap-2">
                            <Sparkles size={16}/>
                            Smart Search
                        </TabsTrigger>
                    </TabsList>

                    <TabsContent value="classic">
                        <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
                            Search across titles, content, authors, and categories using keywords.
                        </p>
                    </TabsContent>

                    <TabsContent value="smart">
                        <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
                            AI-powered search that understands the meaning of your query, not just keywords.
                        </p>

                        {/* Smart Search Settings */}
                        <div className="bg-gray-50 dark:bg-gray-800/50 rounded-lg p-4 mb-4 space-y-4">
                            {/* Number of results slider */}
                            <div>
                                <div className="flex justify-between items-center mb-2">
                                    <label className="text-sm font-medium">
                                        Number of results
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
                                    How many articles to find
                                </p>
                            </div>

                            {/* Recency preference slider */}
                            <div>
                                <div className="flex justify-between items-center mb-2">
                                    <label className="text-sm font-medium">
                                        Prefer recent articles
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
                                    {RECENCY_OPTIONS[recencyIndex].description} • Higher values prioritize newer
                                    articles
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
                                    ? "Describe what you're looking for..."
                                    : "Search for news, topics, or keywords..."}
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
                        <Button onClick={handleSearch} disabled={!searchQuery.trim()}>
                            {isCurrentlyLoading ? 'Loading...' : 'Search'}
                        </Button>
                    </div>
                </div>

                {hasSearched ? (
                    <div className="space-y-6">
                        <h2 className="text-lg font-semibold">
                            {currentResults.length} {currentResults.length === 1 ? 'result' : 'results'} for
                            "{searchQuery}"
                        </h2>

                        {currentResults.length === 0 && !isCurrentlyLoading && (searchMode === 'smart' || !hasMore) ? (
                            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-8 text-center">
                                <h3 className="text-xl font-medium mb-2">No results found</h3>
                                <p className="text-gray-600 dark:text-gray-400">
                                    {searchMode === 'smart'
                                        ? "Try rephrasing your query or adjusting the settings above."
                                        : "Try different keywords or check your spelling."}
                                </p>
                            </div>
                        ) : (
                            <div className="space-y-4">
                                {currentResults.map((article, index) => (
                                    <div
                                        key={`${article.source}-${article.id}`}
                                        ref={searchMode === 'classic' && index === currentResults.length - 1 ? lastArticleRef : undefined}
                                    >
                                        <NewsCard
                                            article={article}
                                            sourceInfo={allSources[article.source]}
                                            variant="compact"
                                            highlightKeyword={searchQuery}
                                        />
                                    </div>
                                ))}

                                {/* spinner while loading more (classic mode) */}
                                {searchMode === 'classic' && isLoadingArticles && hasMore && (
                                    <div className="h-4 w-full flex justify-center items-center py-4">
                                        <RefreshCw className="animate-spin text-gray-400" size={24}/>
                                    </div>
                                )}

                                {/* sentinel for infinite scroll (classic mode only) */}
                                {searchMode === 'classic' && (
                                    <div ref={lastArticleRef} className="h-4 w-full"></div>
                                )}

                                {searchMode === 'classic' && !hasMore && articles.length > 0 && (
                                    <div className="text-center py-4 text-gray-500 dark:text-gray-400">
                                        You've reached the end of the search results
                                    </div>
                                )}
                            </div>
                        )}

                        {isCurrentlyLoading && currentResults.length === 0 && (
                            <div className="flex justify-center py-4">
                                <RefreshCw className="animate-spin text-gray-400" size={24}/>
                            </div>
                        )}
                    </div>
                ) : (
                    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-8 text-center">
                        <h3 className="text-xl font-medium mb-2">Start searching</h3>
                        <p className="text-gray-600 dark:text-gray-400">
                            {searchMode === 'smart'
                                ? "Describe what you're looking for in natural language."
                                : "Enter a search term above to find news articles."}
                        </p>
                    </div>
                )}
            </div>
        </Layout>
    );
};

export default SearchPage;
