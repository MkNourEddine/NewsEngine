import React, {useEffect, useState, useRef, useCallback} from 'react';
import {useAuth} from '@/contexts/AuthContext';
import Layout from '@/components/Layout';
import NewsCard from '@/components/NewsCard';
import {Skeleton} from '@/components/ui/skeleton';
import {Alert, AlertDescription, AlertTitle} from '@/components/ui/alert';
import {fetchArticles, fetchSources} from '@/lib/firebase';
import {RefreshCw, AlertTriangle} from 'lucide-react';
import {Button} from '@/components/ui/button';
import SplashScreen from '@/components/SplashScreen';
import Onboarding from '@/components/Onboarding';
import InFeedAdGrid from "@/components/GoogleAd/InFeedAdGrid"
import InFeedAdList from "@/components/GoogleAd/InFeedAdList"

const Index = () => {
    const {user, userData, isLoading, userPreferences, initializeUserProfile} = useAuth();

    const [articles, setArticles] = useState([]);
    const [sources, setSources] = useState({});
    const [isLoadingArticles, setIsLoadingArticles] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [hasMore, setHasMore] = useState(true);
    const [showSplash, setShowSplash] = useState(true);
    const [isInitialized, setIsInitialized] = useState(false);
    const [lastDateReceived, setLastDateReceived] = useState<number | null>(null);

    const observer = useRef<IntersectionObserver | null>(null);
    const lastDateReceivedRef = useRef(lastDateReceived);
    const hasMoreRef = useRef(hasMore);

    // Keep refs updated on state changes to avoid stale closures
    useEffect(() => {
        lastDateReceivedRef.current = lastDateReceived;
    }, [lastDateReceived]);
    useEffect(() => {
        hasMoreRef.current = hasMore;
    }, [hasMore]);

    // Check if user data is initialized
    useEffect(() => {
        if (!isLoading && userData) setIsInitialized(true);
    }, [isLoading, userData]);

    // Fetch sources once
    useEffect(() => {
        const loadSources = async () => {
            try {
                const sourcesData = await fetchSources();

                // Convert array to object keyed by id
                const sourcesMap = Array.isArray(sourcesData)
                    ? sourcesData.reduce((acc, src) => {
                        acc[src.id] = src;
                        return acc;
                    }, {})
                    : sourcesData;

                setSources(sourcesMap);
            } catch (error) {
                console.error('Error fetching sources:', error);
                setError('Failed to load news sources. Please try again later.');
            }
        };

        loadSources();
    }, []);

    // Unified loadArticles function
    const loadArticles = useCallback(async () => {
        if (!userData?.sources || Object.keys(userData.sources).length === 0) {
            setIsLoadingArticles(false);
            return;
        }

        if (!hasMoreRef.current) return; // stop if no more articles

        setIsLoadingArticles(true);
        setError(null);

        try {
            const sourceIds = Object.keys(userData.sources);
            const result = await fetchArticles(sourceIds, lastDateReceivedRef.current);

            if (result.articles.length === 0) {
                setHasMore(false);
            } else {
                setArticles(prev => [...prev, ...result.articles]);
                setLastDateReceived(result.lastDateReceived);
            }

            setIsLoadingArticles(false);
        } catch (e) {
            console.error('Error loading articles:', e);
            setError('Failed to load articles. Please try again later.');
            setIsLoadingArticles(false);
        }
    }, [userData]);

    // Initial load when userData & isInitialized changes
    useEffect(() => {
        if (userData && isInitialized) {
            loadArticles();
        }
    }, [userData, isInitialized, loadArticles]);

    // Intersection Observer for infinite scroll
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

    // Handler for onboarding completion
    const handleOnboardingComplete = async (language: string, country: string) => {
        await initializeUserProfile(language, country)
    }

    // Function to render articles with ads
    const renderArticlesWithAds = () => {
        const items = []
        const adInterval = 6 // Show ad every 6 articles

        articles.forEach((article, index) => {
            // Add article
            const isLastArticle = articles.length === index + 1
            const articleElement = (
                <div key={`article-${article.source}-${article.id}`} className="relative">
                    {userPreferences.cardStyle === "masonry" && (
                        <span
                            className="absolute top-2 left-2 bg-black/70 text-white text-xs px-2 py-1 rounded-full z-10">
                          {index + 1}
                        </span>
                    )}
                    <NewsCard
                        article={article}
                        sourceInfo={sources[article.source]}
                        variant={userPreferences.cardStyle === "list" ? "compact" : "standard"}
                    />
                </div>
            )

            if (isLastArticle) {
                items.push(
                    <div key={`last-article-${index}`} ref={lastArticleRef}>
                        {articleElement}
                    </div>,
                )
            } else {
                items.push(articleElement)
            }

            // Add ad after every adInterval articles (but not after the last article)
            if ((index + 1) % adInterval === 0 && index < articles.length - 1) {
                const AdComponent = userPreferences.cardStyle === "list" ? InFeedAdList : InFeedAdGrid
                items.push(
                    <div key={`ad-${index}`} className="w-full">
                        <AdComponent/>
                    </div>,
                )
            }
        })

        return items
    }

    // Loading State
    if (showSplash) {
        return <SplashScreen onFinish={() => setShowSplash(false)}/>;
    }

    // Show onboarding if user data is not initialized
    if (!isInitialized && !isLoading && user) {
        return <Onboarding onComplete={handleOnboardingComplete}/>;
    }

    // Loading State
    if (isLoading) {
        return (
            <Layout>
                <div className="space-y-6">
                    <div className="flex justify-between items-center">
                        <Skeleton className="h-10 w-1/3"/>
                        <Skeleton className="h-10 w-24"/>
                    </div>

                    <div
                        className={userPreferences.cardStyle === 'masonry' ? 'card-masonry' : userPreferences.cardStyle === 'list' ? 'card-list' : 'card-grid'}>
                        {Array.from({length: 6}).map((_, i) => (
                            <div key={i} className="news-card">
                                <Skeleton className="aspect-video w-full"/>
                                <div className="p-4 space-y-3">
                                    <Skeleton className="h-6 w-full"/>
                                    <Skeleton className="h-4 w-3/4"/>
                                    <div className="flex justify-between">
                                        <Skeleton className="h-4 w-1/4"/>
                                        <Skeleton className="h-4 w-1/4"/>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </Layout>
        );
    }

    return (
        <Layout>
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
                            {userData?.sources && Object.keys(userData.sources).length > 0
                                ? "We couldn't find any articles from your selected sources. Try activating more sources in the settings."
                                : "You don't have any active news sources. Go to settings to activate some sources."}
                        </p>
                        <Button asChild>
                            <a href="/settings">Manage Sources</a>
                        </Button>
                    </div>
                ) : (
                    <>
                        <div
                            className={
                                userPreferences.cardStyle === "masonry"
                                    ? "card-masonry"
                                    : userPreferences.cardStyle === "list"
                                        ? "card-list"
                                        : "card-grid"
                            }
                        >
                            {renderArticlesWithAds()}
                        </div>

                        {isLoadingArticles && articles.length > 0 && (
                            <div className="flex justify-center py-4">
                                <RefreshCw className="animate-spin text-gray-400" size={24}/>
                            </div>
                        )}

                        {!hasMore && articles.length > 0 && (
                            <div className="text-center py-4 text-gray-500 dark:text-gray-400">
                                You've reached the end of the news feed
                            </div>
                        )}
                    </>
                )}
            </div>
        </Layout>
    );
};

export default Index;
