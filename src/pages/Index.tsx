import React, {useEffect, useState, useRef, useCallback, useMemo} from 'react';
import {useAuth} from '@/contexts/AuthContext';
import Layout from '@/components/Layout';
import NewsCard from '@/components/NewsCard';
import {Alert, AlertDescription, AlertTitle} from '@/components/ui/alert';
import {RefreshCw, AlertTriangle} from 'lucide-react';
import {Button} from '@/components/ui/button';
import SplashScreen from '@/components/SplashScreen';
import {useDispatch} from 'react-redux';
import type {AppDispatch} from '@/store';
import {fetchArticles, fetchArticlesOldestFirst} from "@/lib/repos/articleRepo.ts";
import Article from "@/types/Article.ts";
import {Helmet} from "react-helmet-async";
import {useLocation} from "react-router-dom";

const appUrl = import.meta.env.VITE_APP_URL;

const Index = () => {
    const {pathname} = useLocation();
    const canonical = `${appUrl}${pathname}`;
    const {userData, isLoading, preferences} = useAuth();

    const dispatch = useDispatch<AppDispatch>();

    const [articles, setArticles] = useState<Article[]>([]);
    const [isLoadingArticles, setIsLoadingArticles] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [hasMore, setHasMore] = useState(true);
    const [lastDateReceived, setLastDateReceived] = useState<number | null>(null);

    const observer = useRef<IntersectionObserver | null>(null);
    const lastDateReceivedRef = useRef(lastDateReceived);
    const hasMoreRef = useRef(hasMore);

    useEffect(() => {
        lastDateReceivedRef.current = lastDateReceived;
    }, [lastDateReceived]);

    useEffect(() => {
        hasMoreRef.current = hasMore;
    }, [hasMore]);

    const sourcesKey = useMemo(() => {
        const sources = userData?.sources;
        if (!sources || Object.keys(sources).length === 0) return null;
        return JSON.stringify(Object.keys(sources).sort());
    }, [userData?.sources]);

    const fetchedKeyRef = useRef<string | null>(null);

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

            // ⬇️ call the thunk; it will keep paging until it finds >=1 article or reaches the end
            const result = await dispatch(
                fetchArticles({sourceIds, lastDateReceived: firstLoad ? null : lastDateReceivedRef.current})
                //fetchArticlesOldestFirst({sourceIds, lastDateReceived: firstLoad ? null : lastDateReceivedRef.current})
            ).unwrap();

            if (result.articles.length > 0) {
                setArticles(prev => [...prev, ...result.articles]);
                setLastDateReceived(result.lastDateReceived);
            }

            // rely on reachedEnd from the thunk
            setHasMore(!result.reachedEnd);
            setIsLoadingArticles(false);
        } catch (e) {
            console.error('Error loading articles:', e);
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

    useEffect(() => {
        if (isLoading) return;

        if (!sourcesKey) {
            setArticles([]);
            setLastDateReceived(null);
            return;
        }

        if (fetchedKeyRef.current === sourcesKey) return;

        fetchedKeyRef.current = sourcesKey;

        setArticles([]);
        setLastDateReceived(null);

        loadArticles(true);
    }, [isLoading, sourcesKey]); // intentionally NOT depending on loadArticles

    useEffect(() => () => observer.current?.disconnect(), []);

    // Function to render articles with ads (unchanged)
    const renderArticles = () => {
        const items: React.ReactNode[] = [];

        articles.forEach((article, index) => {
            const isLastArticle = articles.length === index + 1;
            const articleElement = (
                <div key={`article-${article.source}-${article.id}`} className="relative">
                    {preferences.cardStyle === "masonry" && (
                        <span
                            className="absolute top-2 left-2 bg-black/70 text-white text-xs px-2 py-1 rounded-full z-10">
                            {index + 1}
                        </span>
                    )}
                    <NewsCard
                        article={article}
                        sourceInfo={userData!.sources[article.source]}
                        variant={preferences.cardStyle === "list" ? "compact" : "standard"}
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
        <Layout>
            <Helmet>
                <title>Latest News | News Engine - Global News Aggregator</title>

                <link rel="canonical" href={canonical}/>
                <meta property="og:url" content={canonical}/>
                <meta name="description"
                      content="Stay informed with real-time news from trusted sources worldwide. News Engine delivers personalized, multilingual news aggregation with AI-powered search."/>
                <meta name="keywords"
                      content="latest news, breaking news, world news today, real-time news updates, news aggregator, global news, personalized news feed, live news, trending news, international news"/>
                <meta property="og:title" content="Latest News | News Engine - Global News Aggregator"/>
                <meta property="og:description"
                      content="Stay informed with real-time news from trusted sources worldwide. News Engine delivers personalized, multilingual news aggregation with AI-powered search."/>
                <meta name="twitter:title" content="Latest News | News Engine - Global News Aggregator"/>
                <meta name="twitter:description"
                      content="Stay informed with real-time news from trusted sources worldwide. News Engine delivers personalized, multilingual news aggregation with AI-powered search."/>
            </Helmet>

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
                            {userData.sources && Object.keys(userData.sources).length > 0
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
                                preferences.cardStyle === "masonry"
                                    ? "card-masonry"
                                    : preferences.cardStyle === "list"
                                        ? "card-list"
                                        : "card-grid"
                            }
                        >
                            {renderArticles()}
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
