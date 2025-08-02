import React, {useCallback, useEffect, useRef, useState} from 'react';
import {useAuth} from '@/contexts/AuthContext';
import Layout from '@/components/Layout';
import NewsCard from '@/components/NewsCard';
import {Skeleton} from '@/components/ui/skeleton';
import {Alert, AlertDescription, AlertTitle} from '@/components/ui/alert';
import {fetchArticles, fetchSources} from '@/lib/firebase';
import {AlertTriangle, RefreshCw, Bell} from 'lucide-react';
import {Button} from '@/components/ui/button';
import {articleContainsKeyword} from '@/lib/utils';
import {Tabs, TabsContent, TabsList, TabsTrigger} from '@/components/ui/tabs';
import InFeedAdList from "@/components/GoogleAd/InFeedAdList"
import {Helmet} from "react-helmet-async";

const NotificationPage = () => {
    const {userData, isLoading} = useAuth();
    const [articles, setArticles] = useState<any[]>([]);
    const [filteredArticles, setFilteredArticles] = useState<Record<string, any[]>>({});
    const [sources, setSources] = useState<any>({});
    const [isLoadingArticles, setIsLoadingArticles] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [activeKeyword, setActiveKeyword] = useState<string | 'all'>('all');
    const [lastDateReceived, setLastDateReceived] = useState<number | null>(null);
    const lastDateReceivedRef = useRef(lastDateReceived);
    const [hasMore, setHasMore] = useState(true);
    const hasMoreRef = useRef(hasMore);

    const observer = useRef<IntersectionObserver | null>(null);

    const loadArticles = useCallback(async () => {
        if (!userData?.sources || Object.keys(userData.sources).length === 0) {
            setIsLoadingArticles(false);
            return;
        }
        if (!hasMoreRef.current) return;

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
            setError('Failed to load articles. Please try again later.');
            setIsLoadingArticles(false);
        }
    }, [userData]); // userData is a dependency for loadArticles

    const lastArticleRef = useCallback((node: HTMLDivElement) => {
        if (isLoadingArticles) return;

        if (observer.current) observer.current.disconnect();

        observer.current = new IntersectionObserver(entries => {
            if (entries[0].isIntersecting && hasMoreRef.current) {
                loadArticles();
            }
        });

        if (node) observer.current.observe(node);
    }, [isLoadingArticles, loadArticles]); // isLoadingArticles and loadArticles are dependencies for lastArticleRef

    useEffect(() => {
        lastDateReceivedRef.current = lastDateReceived;
    }, [lastDateReceived]); // Updates lastDateReceivedRef when lastDateReceived changes
    useEffect(() => {
        hasMoreRef.current = hasMore;
    }, [hasMore]); // Updates hasMoreRef when hasMore changes

    // Fetch sources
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
                setError('Failed to load news sources. Please try again later.');
            }
        };

        loadSources();
    }, []); // Empty dependency array means this runs once on mount

    // Fetch articles when userData changes
    useEffect(() => {
        if (userData && !isLoading) {
            loadArticles();
        }
    }, [userData, isLoading, loadArticles]); // userData, isLoading, and loadArticles are dependencies

    // Filter articles by keywords when articles or userData changes
    useEffect(() => {
        // If no keywords are set for the user, or no articles have been fetched yet,
        // and we are not currently loading articles, and there might be more to fetch,
        // and the user actually has keywords defined, try to load more.
        if (!userData?.keywords || !articles.length) { // Checks for keywords and articles
            if (!isLoadingArticles && hasMoreRef.current && userData?.keywords && Object.keys(userData.keywords).length > 0) { // Conditions to recall loadArticles
                loadArticles(); // Recalls loadArticles
            }
            return;
        }

        const keywordFilters: Record<string, any[]> = {all: []}; // Initializes keywordFilters

        // For each keyword, filter articles that contain it
        Object.entries(userData.keywords).forEach(([keywordId, keywordData]: [string, any]) => {
            const matchingArticles = articles.filter(article =>
                articleContainsKeyword(article, keywordData.keyword)
            );

            keywordFilters[keywordId] = matchingArticles;
            keywordFilters.all = [...keywordFilters.all, ...matchingArticles];
        });

        // Remove duplicates from 'all' category
        keywordFilters.all = Array.from(new Map(
            keywordFilters.all.map(article => [`${article.source}-${article.id}`, article])
        ).values());

        // Sort by dateReceived
        Object.keys(keywordFilters).forEach(key => {
            keywordFilters[key].sort((a, b) => b.dateReceived - a.dateReceived);
        });

        setFilteredArticles(keywordFilters); // Sets the filtered articles state

        // After filtering, if the currently active tab has no articles
        // and we are not currently loading articles from the database
        // and there's a possibility of more articles (hasMoreRef.current is true),
        // then trigger another load.
        const currentDisplayArticles = activeKeyword === "all" ? keywordFilters.all : keywordFilters[activeKeyword]

        if (currentDisplayArticles.length === 0 && !isLoadingArticles && hasMoreRef.current) {
            loadArticles()
        }
    }, [articles, userData?.keywords, isLoadingArticles, hasMore, activeKeyword, loadArticles])

    // Function to render articles with ads
    const renderArticlesWithAds = (articlesToRender: any[]) => {
        const items = []
        const adInterval = 5 // Show ad every 5 articles for notifications (slightly more frequent)

        articlesToRender.forEach((article, index) => {
            const isLastArticle = articlesToRender.length === index + 1

            // Create the article element
            const articleElement = (
                <div key={`article-${article.source}-${article.id}`}>
                    {activeKeyword !== "all" ? (
                        <NewsCard
                            article={article}
                            sourceInfo={sources[article.source]}
                            variant="compact"
                            highlightKeyword={userData?.keywords[activeKeyword]?.keyword}
                        />
                    ) : (
                        <div>
                            {/* Find which keyword(s) matched this article */}
                            <div className="mb-1 px-3 text-sm">
                                <span className="font-medium">Matched keywords: </span>
                                {Object.entries(userData?.keywords || {})
                                    .filter(([, data]: [string, any]) => articleContainsKeyword(article, (data as any).keyword))
                                    .map(([, data]: [string, any], index, arr) => (
                                        <span
                                            key={(data as any).keyword}
                                            className="inline-block bg-blue-100 dark:bg-blue-900 rounded px-2 py-0.5 text-xs mx-1"
                                        >
                                          {(data as any).keyword}
                                        </span>
                                    ))}
                            </div>
                            <NewsCard article={article} sourceInfo={sources[article.source]} variant="compact"/>
                        </div>
                    )}
                </div>
            )

            // Add the article (with ref if it's the last one)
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
            if ((index + 1) % adInterval === 0 && index < articlesToRender.length - 1) {
                items.push(
                    <div key={`ad-${index}`} className="w-full my-4">
                        <InFeedAdList/>
                    </div>,
                )
            }
        })

        return items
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

    // Check if user has keywords
    const hasKeywords = userData?.keywords && Object.keys(userData.keywords).length > 0;
    const displayArticles = activeKeyword === 'all'
        ? filteredArticles.all || []
        : filteredArticles[activeKeyword] || [];

    return (
        <Layout>

            <Helmet>
                <title>Notifications | News Engine</title>
                <meta property="og:title" content="Notifications | News Engine"/>
                <meta name="twitter:title" content="Notifications | News Engine"/>

                <meta name="description" content="Get the latest alerts and updates on topics you follow."/>
                <meta property="og:description" content="Get the latest alerts and updates on topics you follow."/>
                <meta name="twitter:description" content="Get the latest alerts and updates on topics you follow."/>
            </Helmet>

            <div className="space-y-6">
                <div className="flex justify-between items-center">
                    <h1 className="text-2xl font-bold flex items-center">
                        <Bell className="mr-2" size={20}/>
                        Notifications
                    </h1>
                    {isLoadingArticles && <RefreshCw className="animate-spin text-gray-400" size={20}/>}
                </div>

                {error && (
                    <Alert variant="destructive">
                        <AlertTriangle className="h-4 w-4"/>
                        <AlertTitle>Error</AlertTitle>
                        <AlertDescription>{error}</AlertDescription>
                    </Alert>
                )}

                {!hasKeywords ? (
                    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-8 text-center">
                        <h2 className="text-xl font-semibold mb-2">No Keywords Found</h2>
                        <p className="text-gray-600 dark:text-gray-400 mb-4">
                            You don't have any keywords set up. Add keywords to receive notifications about specific
                            topics.
                        </p>
                        <Button asChild>
                            <a href="/settings">Add Keywords</a>
                        </Button>
                    </div>
                ) : (
                    <>
                        <Tabs defaultValue="all" value={activeKeyword}
                              onValueChange={(value) => setActiveKeyword(value)}>
                            <TabsList className="mb-4 w-full overflow-x-auto flex-nowrap">
                                <TabsTrigger value="all">All Notifications</TabsTrigger>
                                {userData?.keywords && Object.entries(userData.keywords).map(([id, data]: [string, any]) => (
                                    <TabsTrigger key={id} value={id}>
                                        {data.keyword}
                                    </TabsTrigger>
                                ))}
                            </TabsList>

                            <TabsContent value={activeKeyword}>
                                {displayArticles.length === 0 && hasMore ? ( // Shows loading message if no articles but more can be fetched
                                    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 text-center">
                                        <p className="text-gray-600 dark:text-gray-400">
                                            Loading more articles...
                                        </p>
                                    </div>
                                ) : displayArticles.length === 0 ? ( // Shows no articles found if no articles and no more can be fetched
                                    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 text-center">
                                        <p className="text-gray-600 dark:text-gray-400">
                                            No articles found
                                            for {activeKeyword === 'all' ? 'any keywords' : `"${userData?.keywords[activeKeyword]?.keyword}"`}
                                        </p>
                                    </div>
                                ) : (
                                    <div className="space-y-4">{renderArticlesWithAds(displayArticles)}</div>
                                )}
                            </TabsContent>
                        </Tabs>
                    </>
                )}
            </div>
        </Layout>
    );
};

export default NotificationPage;