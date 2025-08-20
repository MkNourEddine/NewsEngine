import React, {useCallback, useEffect, useRef, useState} from 'react';
import {useAuth} from '@/contexts/AuthContext';
import Layout from '@/components/Layout';
import NewsCard from '@/components/NewsCard';
import {Alert, AlertDescription, AlertTitle} from '@/components/ui/alert';
import {AlertTriangle, RefreshCw, Bell} from 'lucide-react';
import {Button} from '@/components/ui/button';
import {articleContainsKeyword} from '@/lib/utils';
import {Tabs, TabsContent, TabsList, TabsTrigger} from '@/components/ui/tabs';
import {Helmet} from "react-helmet-async";
import {fetchArticles} from "@/lib/repos/articleRepo.ts";
import SplashScreen from "@/components/SplashScreen.tsx";
import {useLocation} from "react-router-dom";
import {useDispatch} from "react-redux";
import type {AppDispatch} from "@/store";

const appUrl = import.meta.env.VITE_APP_URL;

const NotificationPage = () => {
    const {pathname} = useLocation();
    const canonical = `${appUrl}${pathname}`;

    const {userData, isLoading} = useAuth();
    const dispatch = useDispatch<AppDispatch>();

    const [articles, setArticles] = useState<any[]>([]);
    const [filteredArticles, setFilteredArticles] = useState<Record<string, any[]>>({});
    const [isLoadingArticles, setIsLoadingArticles] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [activeKeyword, setActiveKeyword] = useState<string | 'all'>('all');
    const [lastDateReceived, setLastDateReceived] = useState<number | null>(null);
    const lastDateReceivedRef = useRef(lastDateReceived);
    const [hasMore, setHasMore] = useState(true);
    const hasMoreRef = useRef(hasMore);

    const observer = useRef<IntersectionObserver | null>(null);

    // keep refs in sync
    useEffect(() => {
        lastDateReceivedRef.current = lastDateReceived;
    }, [lastDateReceived]);
    useEffect(() => {
        hasMoreRef.current = hasMore;
    }, [hasMore]);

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

            // The thunk keeps paging internally until it finds ≥1 article or reaches the end.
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
            setError('Failed to load articles. Please try again later.');
            setIsLoadingArticles(false);
        }
    }, [dispatch, userData]);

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

    // initial fetch once user is ready
    useEffect(() => {
        if (userData && !isLoading) {
            loadArticles();
        }
    }, [userData, isLoading, loadArticles]);

    // Filter by keywords; if current tab has nothing, try to load more (until end)
    useEffect(() => {
        if (!userData?.keywords || !articles.length) {
            if (!isLoadingArticles && hasMoreRef.current && userData?.keywords && Object.keys(userData.keywords).length > 0) {
                loadArticles();
            }
            return;
        }

        const keywordFilters: Record<string, any[]> = {all: []};

        Object.entries(userData.keywords).forEach(([keywordId, keywordData]: [string, any]) => {
            const matches = articles.filter(article =>
                articleContainsKeyword(article, keywordData.keyword)
            );
            keywordFilters[keywordId] = matches;
            keywordFilters.all = [...keywordFilters.all, ...matches];
        });

        // dedupe 'all'
        keywordFilters.all = Array.from(new Map(
            keywordFilters.all.map(a => [`${a.source}-${a.id}`, a])
        ).values());

        // sort by newest
        Object.keys(keywordFilters).forEach(k => {
            keywordFilters[k].sort((a, b) => b.dateReceived - a.dateReceived);
        });

        setFilteredArticles(keywordFilters);

        const current = activeKeyword === "all" ? keywordFilters.all : keywordFilters[activeKeyword];
        if ((current?.length ?? 0) === 0 && !isLoadingArticles && hasMoreRef.current) {
            loadArticles();
        }
    }, [articles, userData?.keywords, isLoadingArticles, hasMore, activeKeyword, loadArticles]);

    // Render helpers (unchanged, minus ads)
    const renderArticlesWithAds = (articlesToRender: any[]) => {
        const items: React.ReactNode[] = [];
        const adInterval = 5 // Show ad every 5 articles for notifications (slightly more frequent)

        articlesToRender.forEach((article, index) => {
            const isLastArticle = articlesToRender.length === index + 1;

            const articleElement = (
                <div key={`article-${article.source}-${article.id}`}>
                    {activeKeyword !== "all" ? (
                        <NewsCard
                            article={article}
                            sourceInfo={userData!.sources[article.source]}
                            variant="compact"
                            highlightKeyword={userData?.keywords[activeKeyword]?.keyword}
                        />
                    ) : (
                        <div>
                            <div className="mb-1 px-3 text-sm">
                                <span className="font-medium">Matched keywords: </span>
                                {Object.entries(userData?.keywords || {})
                                    .filter(([, data]: [string, any]) => articleContainsKeyword(article, (data as any).keyword))
                                    .map(([, data]: [string, any]) => (
                                        <span
                                            key={(data as any).keyword}
                                            className="inline-block bg-blue-100 dark:bg-blue-900 rounded px-2 py-0.5 text-xs mx-1"
                                        >
                                          {(data as any).keyword}
                                        </span>
                                    ))}
                            </div>
                            <NewsCard article={article}
                                      sourceInfo={userData!.sources[article.source]}
                                      variant="compact"/>
                        </div>
                    )}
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
            /*
                        // Add ad after every adInterval articles (but not after the last article)
                        if ((index + 1) % adInterval === 0 && index < articlesToRender.length - 1) {
                            items.push(
                                <div key={`ad-${index}`} className="w-full my-4">
                                    <InFeedAdList/>
                                </div>,
                            )
                        }*/
        });

        return items;
    };

    if (isLoading) {
        return <SplashScreen/>;
    }

    const hasKeywords = userData?.keywords && Object.keys(userData.keywords).length > 0;
    const displayArticles = activeKeyword === 'all'
        ? (filteredArticles.all || [])
        : (filteredArticles[activeKeyword] || []);

    return (
        <Layout>
            <Helmet>
                <title>Notifications | News Engine</title>

                <link rel="canonical" href={canonical}/>
                <meta property="og:url" content={canonical}/>

                <meta property="og:title" content="Notifications | News Engine"/>
                <meta name="twitter:title" content="Notifications | News Engine"/>

                <meta name="description" content="Get the latest alerts and updates on topics you follow."/>
                <meta property="og:description" content="Get the latest alerts and updates on topics you follow."/>
                <meta name="twitter:description" content="Get the latest alerts and updates on topics you follow."/>
            </Helmet>

            <div className="space-y-6">
                <div className="flex justify-between items-center">
                    <h1 className="text-2xl font-bold flex items-center">
                        <Bell className="mr-2" size={20}/> Notifications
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
                        <Button asChild><a href="/settings">Add Keywords</a></Button>
                    </div>
                ) : (
                    <>
                        <Tabs defaultValue="all" value={activeKeyword} onValueChange={(v) => setActiveKeyword(v)}>
                            <TabsList className="mb-4 w-full overflow-x-auto flex-nowrap">
                                <TabsTrigger value="all">All Notifications</TabsTrigger>
                                {userData?.keywords && Object.entries(userData.keywords).map(([id, data]: [string, any]) => (
                                    <TabsTrigger key={id} value={id}>{data.keyword}</TabsTrigger>
                                ))}
                            </TabsList>

                            <TabsContent value={activeKeyword}>
                                {displayArticles.length === 0 && hasMore ? (
                                    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 text-center">
                                        <p className="text-gray-600 dark:text-gray-400">Loading more articles...</p>
                                    </div>
                                ) : displayArticles.length === 0 ? (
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
