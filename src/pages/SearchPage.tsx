import React, {useState, useEffect, useRef, useCallback} from 'react';
import {useAuth} from '@/contexts/AuthContext';
import Layout from '@/components/Layout';
import {Input} from '@/components/ui/input';
import {Button} from '@/components/ui/button';
import {Search as SearchIcon, X, RefreshCw} from 'lucide-react';
import NewsCard from '@/components/NewsCard';
import {trackEvent} from '@/lib/firebase';
import {Helmet} from "react-helmet-async";
import SplashScreen from "@/components/SplashScreen.tsx";
import {useLocation, useSearchParams} from "react-router-dom";
import {fetchArticles} from "@/lib/repos/articleRepo.ts";
import {useDispatch} from "react-redux";
import type {AppDispatch} from "@/store";

const appUrl = import.meta.env.VITE_APP_URL;

const SearchPage = () => {
    const {pathname} = useLocation();
    const canonical = `${appUrl}${pathname}`;
    const [searchParams, setSearchParams] = useSearchParams();

    const {userData, isLoading} = useAuth();
    const dispatch = useDispatch<AppDispatch>();

    const [searchQuery, setSearchQuery] = useState('');
    // This array now holds results already filtered by the repo (via keyword)
    const [articles, setArticles] = useState<any[]>([]);
    const [isLoadingArticles, setIsLoadingArticles] = useState(true);
    const [hasSearched, setHasSearched] = useState(false);
    const [lastDateReceived, setLastDateReceived] = useState<number | null>(null);
    const [hasMore, setHasMore] = useState(true);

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

    // Load more articles that MATCH the current query (repo-level filtering)
    const loadArticles = useCallback(async (firstLoad = false) => {
        if (!userData?.sources || Object.keys(userData.sources).length === 0) {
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
            const sourceIds = Object.keys(userData.sources);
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
    }, [dispatch, userData, searchParams]);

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
            setLastDateReceived(null);
            setHasMore(true);
            setIsLoadingArticles(false);
            fetchedKeyRef.current = null;
        }
    }, [searchParams]);

    // When query changes (via input or URL), reset pagination and fetch with repo-level filtering
    useEffect(() => {
        if (isLoading) return;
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
    }, [isLoading, searchParams, searchQuery]);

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
        trackEvent('search', {search_term: q});

        // Reflect in URL (triggers effect above to reset & fetch)
        setSearchParams({q}, {replace: true});
    };

    const clearSearch = () => {
        setSearchQuery('');
        setHasSearched(false);

        // Reset pagination and list
        setArticles([]);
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

    useEffect(() => () => observer.current?.disconnect(), []);

    if (isLoading) {
        return <SplashScreen/>;
    }

    return (
        <Layout>

            <Helmet>
                <title>Search News | News Engine</title>

                <link rel="canonical" href={canonical}/>
                <meta property="og:url" content={canonical}/>

                <meta property="og:title" content="Search News | News Engine"/>
                <meta name="twitter:title" content="Search News | News Engine"/>

                <meta name="description" content="Find breaking news and explore trending topics across the globe."/>
                <meta property="og:description"
                      content="Find breaking news and explore trending topics across the globe."/>
                <meta name="twitter:description"
                      content="Find breaking news and explore trending topics across the globe."/>
            </Helmet>

            <div className="max-w-4xl mx-auto">
                <h1 className="text-2xl font-bold mb-6">Search News</h1>

                <div className="mb-8">
                    <div className="flex gap-2">
                        <div className="relative flex-grow">
                            <SearchIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"
                                        size={18}/>
                            <Input
                                placeholder="Search for news, topics, or keywords..."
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
                            {isLoadingArticles ? 'Loading...' : 'Search'}
                        </Button>
                    </div>
                    <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">
                        Search across titles, content, authors, and categories.
                    </p>
                </div>

                {hasSearched ? (
                    <div className="space-y-6">
                        <h2 className="text-lg font-semibold">
                            {articles.length} {articles.length === 1 ? 'result' : 'results'} for
                            "{searchQuery}"
                        </h2>

                        {articles.length === 0 && !isLoadingArticles && !hasMore ? (
                            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-8 text-center">
                                <h3 className="text-xl font-medium mb-2">No results found</h3>
                                <p className="text-gray-600 dark:text-gray-400">
                                    Try different keywords or check your spelling.
                                </p>
                            </div>
                        ) : (
                            <div className="space-y-4">
                                {articles.map(article => (
                                    <div key={`${article.source}-${article.id}`}>
                                        <NewsCard
                                            article={article}
                                            sourceInfo={userData!.sources[article.source]}
                                            variant="compact"
                                            // purely presentational highlight
                                            highlightKeyword={searchQuery}
                                        />
                                    </div>
                                ))}

                                {/* spinner while loading more */}
                                {isLoadingArticles && hasMore && (
                                    <div className="h-4 w-full flex justify-center items-center py-4">
                                        <RefreshCw className="animate-spin text-gray-400" size={24}/>
                                    </div>
                                )}

                                {/* sentinel for infinite scroll */}
                                <div ref={lastArticleRef} className="h-4 w-full"></div>

                                {!hasMore && articles.length > 0 && (
                                    <div className="text-center py-4 text-gray-500 dark:text-gray-400">
                                        You've reached the end of the search results
                                    </div>
                                )}
                            </div>
                        )}

                        {isLoadingArticles && articles.length === 0 && hasMore && (
                            <div className="flex justify-center py-4">
                                <RefreshCw className="animate-spin text-gray-400" size={24}/>
                            </div>
                        )}
                    </div>
                ) : (
                    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-8 text-center">
                        <h3 className="text-xl font-medium mb-2">Start searching</h3>
                        <p className="text-gray-600 dark:text-gray-400">
                            Enter a search term above to find news articles.
                        </p>
                    </div>
                )}
            </div>
        </Layout>
    );
};

export default SearchPage;
