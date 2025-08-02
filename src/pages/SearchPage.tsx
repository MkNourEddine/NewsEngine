import React, {useState, useEffect, useRef, useCallback} from 'react';
import {useAuth} from '@/contexts/AuthContext';
import Layout from '@/components/Layout';
import {Input} from '@/components/ui/input';
import {Button} from '@/components/ui/button';
import {Search as SearchIcon, X, RefreshCw} from 'lucide-react';
import NewsCard from '@/components/NewsCard';
import {fetchArticles, fetchSources} from '@/lib/firebase'; // Ensure fetchArticles does NOT take a query now
import {articleContainsKeyword} from '@/lib/utils';
import {trackEvent} from '@/lib/firebase';
import {Skeleton} from '@/components/ui/skeleton';
import {Helmet} from "react-helmet-async"; // Added Skeleton for loading states

const SearchPage = () => {
    const {userData, isLoading} = useAuth();
    const [searchQuery, setSearchQuery] = useState('');
    const [articles, setArticles] = useState<any[]>([]); // All articles fetched (unfiltered)
    const [searchResults, setSearchResults] = useState<any[]>([]); // Articles filtered by search query
    const [sources, setSources] = useState<any>({});
    const [isLoadingArticles, setIsLoadingArticles] = useState(true); // Renamed for clarity, indicates general article loading
    const [hasSearched, setHasSearched] = useState(false);
    const [lastDateReceived, setLastDateReceived] = useState<number | null>(null);
    const [hasMore, setHasMore] = useState(true);

    // Refs for stable access within useCallback/useEffect
    const lastDateReceivedRef = useRef(lastDateReceived);
    const hasMoreRef = useRef(hasMore);

    const observer = useRef<IntersectionObserver | null>(null);

    // Keep refs updated on state changes to avoid stale closures
    useEffect(() => {
        lastDateReceivedRef.current = lastDateReceived;
    }, [lastDateReceived]);
    useEffect(() => {
        hasMoreRef.current = hasMore;
    }, [hasMore]);


    // Fetch sources once on component mount
    useEffect(() => {
        const loadSources = async () => {
            try {
                const sourcesData = await fetchSources();
                const sourcesMap = Array.isArray(sourcesData)
                    ? sourcesData.reduce((acc, src) => {
                        acc[src.id] = src;
                        return acc;
                    }, {})
                    : sourcesData;
                setSources(sourcesMap);
            } catch (error) {
                console.error('Error fetching sources:', error);
            }
        };
        loadSources();
    }, []);

    // loadArticles: Fetches all articles from selected sources with pagination (no search query passed)
    const loadArticles = useCallback(async () => {
        // Stop if no user sources are available
        if (!userData?.sources || Object.keys(userData.sources).length === 0) {
            setIsLoadingArticles(false);
            return;
        }

        // Stop if there are no more general articles to fetch
        if (!hasMoreRef.current) return;

        setIsLoadingArticles(true);

        try {
            const sourceIds = Object.keys(userData.sources);
            // IMPORTANT: fetchArticles no longer receives searchQuery here for backend filtering
            const result = await fetchArticles(
                sourceIds,
                lastDateReceivedRef.current
            );

            if (result.articles.length === 0) {
                setHasMore(false); // No more general articles to load
            } else {
                setArticles(prev => [...prev, ...result.articles]); // Add to the master list of all articles
                setLastDateReceived(result.lastDateReceived);
            }
            setIsLoadingArticles(false);
        } catch (e) {
            console.error('Error loading articles:', e);
            // You can add an error state here if you have one
            setIsLoadingArticles(false);
        }
    }, [userData]);


    // Initial load of articles when userData is available
    useEffect(() => {
        if (userData && !isLoading) {
            loadArticles();
        }
    }, [userData, isLoading, loadArticles]);


    // Client-side filtering of articles based on searchQuery
    useEffect(() => {
        // Only filter if a search query exists or if a search has been performed
        if (!hasSearched && !searchQuery.trim()) {
            setSearchResults([]); // No search performed or query, so no search results
            return;
        }

        const query = searchQuery.trim();
        if (!query) {
            setSearchResults([]); // Clear results if query is empty after search was initiated
            return;
        }

        const filtered = articles.filter(article =>
            articleContainsKeyword(article, query)
        );

        // Sort by dateReceived (newest first)
        filtered.sort((a, b) => b.dateReceived - a.dateReceived);

        setSearchResults(filtered);

        // --- Logic from NotificationPage to load more if current results are empty ---
        // If after filtering, no articles are found for the current query,
        // and we are not currently loading more articles,
        // and there might be more general articles to fetch, then load more.
        if (filtered.length === 0 && !isLoadingArticles && hasMoreRef.current) {
            loadArticles(); // Trigger loading of more general articles
        }
    }, [articles, searchQuery, isLoadingArticles, hasMore, hasSearched, loadArticles]);


    // Intersection Observer for infinite scroll (on the general articles)
    const lastArticleRef = useCallback((node: HTMLDivElement) => {
        if (isLoadingArticles) return; // Don't observe if already loading

        if (observer.current) observer.current.disconnect();

        observer.current = new IntersectionObserver(entries => {
            // Trigger load when the observer target is visible and there's more general articles to fetch
            if (entries[0].isIntersecting && hasMoreRef.current) {
                loadArticles();
            }
        });

        if (node) observer.current.observe(node);
    }, [isLoadingArticles, loadArticles]);


    // Handle the actual search initiation (sets hasSearched and triggers filtering via useEffect)
    const handleSearch = () => {
        if (!searchQuery.trim()) return;

        setHasSearched(true); // Indicate that a search has been performed
        // The useEffect above will handle filtering based on the updated searchQuery

        // Track search event
        trackEvent('search', {search_term: searchQuery});
    };

    const clearSearch = () => {
        setSearchQuery('');
        setSearchResults([]);
        setHasSearched(false);
        setArticles([]); // Clear all fetched articles
        setLastDateReceived(null); // Reset pagination for general articles
        setHasMore(true); // Assume more articles available
        setIsLoadingArticles(true); // Reset loading state for general articles
    };

    // Loading State for initial app load
    if (isLoading) {
        return (
            <Layout>
                <div className="space-y-6">
                    <div className="flex justify-between items-center">
                        <Skeleton className="h-10 w-1/3"/>
                        <Skeleton className="h-10 w-24"/>
                    </div>
                    <Skeleton className="h-12 w-full"/>
                    <div className="space-y-4">
                        {Array.from({length: 4}).map((_, i) => (
                            <Skeleton key={i} className="h-24 w-full"/>
                        ))}
                    </div>
                </div>
            </Layout>
        );
    }

    return (
        <Layout>

            <Helmet>
                <title>Search News | News Engine</title>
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
                            {isLoadingArticles ? 'Loading...' : 'Search'} {/* Show loading if general articles are being fetched */}
                        </Button>
                    </div>
                    <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">
                        Search across titles, content, authors, and categories.
                    </p>
                </div>

                {hasSearched && (
                    <div className="space-y-6">
                        <h2 className="text-lg font-semibold">
                            {searchResults.length} {searchResults.length === 1 ? 'result' : 'results'} for
                            "{searchQuery}"
                        </h2>

                        {/* Display search results or no results message */}
                        {searchResults.length === 0 && !isLoadingArticles && !hasMore ? ( // No search results, and no more general articles to load
                            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-8 text-center">
                                <h3 className="text-xl font-medium mb-2">No results found</h3>
                                <p className="text-gray-600 dark:text-gray-400">
                                    Try different keywords or check your spelling.
                                </p>
                            </div>
                        ) : (
                            <div className="space-y-4">
                                {searchResults.map(article => (
                                    <div key={`${article.source || article.source}-${article.id}`}>
                                        <NewsCard
                                            article={article}
                                            sourceInfo={sources[article.source || article.source]}
                                            variant="compact"
                                            highlightKeyword={searchQuery}
                                        />
                                    </div>
                                ))}
                                {/* Intersection Observer target for infinite scroll */}
                                {/* Show spinner if still loading general articles AND there might be more general articles */}
                                {isLoadingArticles && hasMore && (
                                    <div className="h-4 w-full flex justify-center items-center py-4">
                                        <RefreshCw className="animate-spin text-gray-400" size={24}/>
                                    </div>
                                )}
                                {/* Reference the last displayed article for the observer */}
                                <div ref={lastArticleRef} className="h-4 w-full"></div>

                                {!hasMore && searchResults.length > 0 && ( // Display "end of results" only if results exist and no more general articles
                                    <div className="text-center py-4 text-gray-500 dark:text-gray-400">
                                        You've reached the end of the search results
                                    </div>
                                )}
                            </div>
                        )}
                        {/* Show initial loading spinner when a search is active and no results have loaded yet */}
                        {isLoadingArticles && searchResults.length === 0 && hasMore && (
                            <div className="flex justify-center py-4">
                                <RefreshCw className="animate-spin text-gray-400" size={24}/>
                            </div>
                        )}
                    </div>
                )}

                {!hasSearched && (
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