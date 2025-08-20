import React, {useState, useEffect, useRef, useCallback} from 'react';
import {useAuth} from '@/contexts/AuthContext';
import Layout from '@/components/Layout';
import {Input} from '@/components/ui/input';
import {Button} from '@/components/ui/button';
import {Search as SearchIcon, X, RefreshCw} from 'lucide-react';
import NewsCard from '@/components/NewsCard';
import {articleContainsKeyword} from '@/lib/utils';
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
    const [articles, setArticles] = useState<any[]>([]);      // master list (unfiltered)
    const [searchResults, setSearchResults] = useState<any[]>([]);
    const [isLoadingArticles, setIsLoadingArticles] = useState(true);
    const [hasSearched, setHasSearched] = useState(false);
    const [lastDateReceived, setLastDateReceived] = useState<number | null>(null);
    const [hasMore, setHasMore] = useState(true);

    // Stable refs for callbacks/effects
    const lastDateReceivedRef = useRef(lastDateReceived);
    const hasMoreRef = useRef(hasMore);

    const observer = useRef<IntersectionObserver | null>(null);

    useEffect(() => {
        lastDateReceivedRef.current = lastDateReceived;
    }, [lastDateReceived]);
    useEffect(() => {
        hasMoreRef.current = hasMore;
    }, [hasMore]);

    // Load more general articles (thunk pages until it finds ≥1 or reaches end)
    const loadArticles = useCallback(async () => {
        if (!userData?.sources || Object.keys(userData.sources).length === 0) {
            setIsLoadingArticles(false);
            return;
        }
        if (!hasMoreRef.current) return;

        setIsLoadingArticles(true);
        try {
            const sourceIds = Object.keys(userData.sources);
            const res = await dispatch(
                fetchArticles({sourceIds, lastDateReceived: lastDateReceivedRef.current ?? null})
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
    }, [dispatch, userData]);

    // Initialize from URL ?q=...
    useEffect(() => {
        const q = (searchParams.get("q") || "").trim();
        if (q) {
            setSearchQuery(q);
            setHasSearched(true);
        } else {
            // If q is removed, reset search UI (keep fetched articles)
            setHasSearched(false);
            setSearchResults([]);
        }
    }, [searchParams]);

    // Initial load/reset when user is ready
    useEffect(() => {
        if (userData && !isLoading) {
            loadArticles();
        }
    }, [userData, isLoading, loadArticles]);

    // Client-side filtering
    useEffect(() => {
        // If no search yet and no query, no results section
        if (!hasSearched && !searchQuery.trim()) {
            setSearchResults([]);
            return;
        }

        const q = searchQuery.trim();
        if (!q) {
            setSearchResults([]);
            return;
        }

        const filtered = articles
            .filter(a => articleContainsKeyword(a, q))
            .sort((a, b) => b.dateReceived - a.dateReceived);

        setSearchResults(filtered);

        // If nothing matched and we might have more, pull more
        if (filtered.length === 0 && !isLoadingArticles && hasMoreRef.current) {
            loadArticles();
        }
    }, [articles, searchQuery, hasSearched, isLoadingArticles, loadArticles]);

    // Infinite scroll sentinel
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

    // Handlers
    const handleSearch = () => {
        const q = searchQuery.trim();
        if (!q) return;

        setHasSearched(true);
        trackEvent('search', {search_term: q});

        // Reflect in URL
        setSearchParams({q}, {replace: true});
    };

    const clearSearch = () => {
        setSearchQuery('');
        setSearchResults([]);
        setHasSearched(false);

        // Reset pagination and list
        setArticles([]);
        setLastDateReceived(null);
        setHasMore(true);
        setIsLoadingArticles(true);

        // Remove ?q from URL
        setSearchParams((prev) => {
            const sp = new URLSearchParams(prev);
            sp.delete('q');
            return sp;
        }, {replace: true});

        // Start loading baseline again
        loadArticles();
    };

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
                            {searchResults.length} {searchResults.length === 1 ? 'result' : 'results'} for
                            "{searchQuery}"
                        </h2>

                        {searchResults.length === 0 && !isLoadingArticles && !hasMore ? (
                            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-8 text-center">
                                <h3 className="text-xl font-medium mb-2">No results found</h3>
                                <p className="text-gray-600 dark:text-gray-400">
                                    Try different keywords or check your spelling.
                                </p>
                            </div>
                        ) : (
                            <div className="space-y-4">
                                {searchResults.map(article => (
                                    <div key={`${article.source}-${article.id}`}>
                                        <NewsCard
                                            article={article}
                                            sourceInfo={userData!.sources[article.source]}
                                            variant="compact"
                                            highlightKeyword={searchQuery}
                                        />
                                    </div>
                                ))}

                                {/* spinner while loading more general articles */}
                                {isLoadingArticles && hasMore && (
                                    <div className="h-4 w-full flex justify-center items-center py-4">
                                        <RefreshCw className="animate-spin text-gray-400" size={24}/>
                                    </div>
                                )}

                                {/* sentinel for infinite scroll */}
                                <div ref={lastArticleRef} className="h-4 w-full"></div>

                                {!hasMore && searchResults.length > 0 && (
                                    <div className="text-center py-4 text-gray-500 dark:text-gray-400">
                                        You've reached the end of the search results
                                    </div>
                                )}
                            </div>
                        )}

                        {isLoadingArticles && searchResults.length === 0 && hasMore && (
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
