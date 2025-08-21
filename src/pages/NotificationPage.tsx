import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {useAuth} from '@/contexts/AuthContext';
import Layout from '@/components/Layout';
import NewsCard from '@/components/NewsCard';
import {Alert, AlertDescription, AlertTitle} from '@/components/ui/alert';
import {AlertTriangle, RefreshCw, Bell} from 'lucide-react';
import {Button} from '@/components/ui/button';
import {Tabs, TabsContent, TabsList, TabsTrigger} from '@/components/ui/tabs';
import {Helmet} from 'react-helmet-async';
import {fetchArticles} from '@/lib/repos/articleRepo.ts';
import SplashScreen from '@/components/SplashScreen.tsx';
import {useLocation} from 'react-router-dom';
import {useDispatch} from 'react-redux';
import type {AppDispatch} from '@/store';

const appUrl = import.meta.env.VITE_APP_URL;

const NotificationPage = () => {
    const {pathname} = useLocation();
    const canonical = `${appUrl}${pathname}`;

    const {userData, isLoading} = useAuth();
    const dispatch = useDispatch<AppDispatch>();

    // Articles for the CURRENT tab only (no local keyword filtering)
    const [articles, setArticles] = useState<any[]>([]);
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

    const keywordsKey = useMemo(() => {
        const keywords = userData?.keywords;
        if (!keywords || Object.keys(keywords).length === 0) return null;
        return activeKeyword + JSON.stringify(Object.keys(keywords).sort());
    }, [activeKeyword, userData?.keywords]);

    const fetchedKeyRef = useRef<string | null>(null);

    // Derive the keyword arg for articleRepo from the active tab
    const getKeywordArg = useCallback((): string | string[] | undefined => {
        const hasKeywords = userData?.keywords && Object.keys(userData.keywords).length > 0;
        if (!hasKeywords) return undefined;

        if (activeKeyword === 'all') {
            // Union of all user keywords
            return Object.values(userData!.keywords).map((k: any) => k.keyword);
        }

        return userData!.keywords[activeKeyword]?.keyword;
    }, [userData?.keywords, activeKeyword]);

    const loadArticles = useCallback(async (firstLoad = false) => {

        if (!userData?.sources || Object.keys(userData.sources).length === 0) {
            setIsLoadingArticles(false);
            return;
        }
        if (!hasMoreRef.current) return;

        setIsLoadingArticles(true);
        setError(null);

        try {
            const sourceIds = Object.keys(userData.sources);
            const keyword = getKeywordArg();

            // The thunk keeps paging internally until it finds ≥1 matching article or reaches the end.
            const res = await dispatch(
                fetchArticles({
                    sourceIds,
                    lastDateReceived: firstLoad ? null : lastDateReceivedRef.current,
                    keyword,
                })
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
    }, [dispatch, userData, getKeywordArg]);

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

    // When the active keyword tab changes, reset pagination and data and refetch using repo-level filtering
    useEffect(() => {
        // Skip on first render where articles are already being loaded
        if (isLoading) return;

        if (!keywordsKey) {
            setArticles([]);
            setLastDateReceived(null);
            setHasMore(true);
        }

        if (fetchedKeyRef.current === keywordsKey) return;

        fetchedKeyRef.current = keywordsKey;

        setArticles([]);
        setLastDateReceived(null);
        setHasMore(true);

        loadArticles(true);
    }, [isLoading, keywordsKey]); // intentionally NOT depending on loadArticles

    useEffect(() => () => observer.current?.disconnect(), []);

    // Render helpers (ads removed — unchanged pattern)
    const renderArticlesWithAds = (articlesToRender: any[]) => {
        const items: React.ReactNode[] = [];
        const adInterval = 5 // Show ad every 5 articles for notifications (slightly more frequent)

        articlesToRender.forEach((article, index) => {
            const isLastArticle = articlesToRender.length === index + 1;

            const articleElement = (
                <div key={`article-${article.source}-${article.id}`}>
                    <NewsCard
                        article={article}
                        sourceInfo={userData!.sources[article.source]}
                        variant="compact"
                        // We can still highlight the current keyword in the card (purely presentational)
                        highlightKeyword={activeKeyword !== 'all' ? userData?.keywords[activeKeyword]?.keyword : undefined}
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
                                {articles.length === 0 && hasMore ? (
                                    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 text-center">
                                        <p className="text-gray-600 dark:text-gray-400">Loading more articles...</p>
                                    </div>
                                ) : articles.length === 0 ? (
                                    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 text-center">
                                        <p className="text-gray-600 dark:text-gray-400">
                                            No articles found
                                            for {activeKeyword === 'all' ? 'any keywords' : `"${userData?.keywords[activeKeyword]?.keyword}"`}
                                        </p>
                                    </div>
                                ) : (
                                    <div className="space-y-4">{renderArticlesWithAds(articles)}</div>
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
