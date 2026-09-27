import React, {useCallback, useEffect, useMemo, useRef, useState, useLayoutEffect} from 'react';
import {t} from '@/i18n';
import {useAuth} from '@/contexts/AuthContext';
import {useSources} from '@/contexts/SourcesContext';
import Layout from '@/components/Layout';
import NewsCard from '@/components/NewsCard';
import {Alert, AlertDescription, AlertTitle} from '@/components/ui/alert';
import {AlertTriangle, RefreshCw, Bell, Smartphone, Mouse} from 'lucide-react';
import {Button} from '@/components/ui/button';
import {Tabs, TabsContent, TabsList, TabsTrigger} from '@/components/ui/tabs';
import {Helmet} from 'react-helmet-async';
import {fetchArticles, fetchNewerArticles, hydrateArticlesByIds} from '@/lib/repos/articleRepo.ts';
import {trackEvent} from '@/lib/firebase';
import SplashScreen from '@/components/SplashScreen.tsx';
import {useLocation} from 'react-router-dom';
import {useDispatch, useSelector} from 'react-redux';
import type {AppDispatch, RootState} from '@/store';
import {selectListState, clearListState} from "@/lib/repos/listStateSlice.ts";
import {useScrollPosition} from "@/hooks/useScrollPosition.ts";
import {useRegisterRefresh} from "@/contexts/RefreshContext.tsx";
import PullToRefresh from "@/components/PullToRefresh.tsx";
import Article from "@/types/Article.ts";
import MasonryLayout from "@/components/MasonryLayout";
import CardLayoutToggle from "@/components/CardLayoutToggle";
import {usePageCardLayout} from "@/hooks/usePageCardLayout";

const appUrl = import.meta.env.VITE_APP_URL;

const NotificationPage = () => {
    const {pathname} = useLocation();
    const canonical = `${appUrl}${pathname}`;
    const {userData, isLoading} = useAuth();
    const {sources, getSource} = useSources();
    const [layout, setLayout] = usePageCardLayout('notifications');
    const dispatch = useDispatch<AppDispatch>();

    // Articles for the CURRENT tab only (no local keyword filtering)
    const [articles, setArticles] = useState<Article[]>([]);
    const [isLoadingArticles, setIsLoadingArticles] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [activeKeyword, setActiveKeyword] = useState<string | 'all'>('all');
    const [lastDateReceived, setLastDateReceived] = useState<number | null>(null);
    const lastDateReceivedRef = useRef(lastDateReceived);
    const [hasMore, setHasMore] = useState(true);
    const hasMoreRef = useRef(hasMore);
    const restorationAttemptedRef = useRef(false);
    const isLoadingRef = useRef(false);
    const [pendingScrollPosition, setPendingScrollPosition] = useState<number | null>(null);

    // Newer articles state
    const [firstDateReceived, setFirstDateReceived] = useState<number | null>(null);
    const firstDateReceivedRef = useRef(firstDateReceived);
    const [isLoadingNewer, setIsLoadingNewer] = useState(false);
    const isLoadingNewerRef = useRef(false);

    const observer = useRef<IntersectionObserver | null>(null);

    // Page key for Redux cache (includes active keyword)
    const pageKey = `notifications_${activeKeyword}`;

    // Redux selectors
    const cachedListState = useSelector((state: RootState) => selectListState(state, pageKey));

    // Scroll position hook
    const {saveListState} = useScrollPosition({
        pageKey,
        enabled: articles.length > 0,
    });

    // keep refs in sync
    useEffect(() => {
        lastDateReceivedRef.current = lastDateReceived;
    }, [lastDateReceived]);

    useEffect(() => {
        hasMoreRef.current = hasMore;
    }, [hasMore]);

    useEffect(() => {
        firstDateReceivedRef.current = firstDateReceived;
    }, [firstDateReceived]);

    // Save list state before unmounting
    useEffect(() => {
        return () => {
            if (articles.length > 0) {
                saveListState({
                    articleIds: articles.map(a => a.id),
                    lastDateReceived: lastDateReceivedRef.current,
                    firstDateReceived: firstDateReceivedRef.current,
                    hasMore: hasMoreRef.current,
                });
            }
        };
    }, [articles, saveListState]);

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
        // Prevent duplicate concurrent calls
        if (isLoadingRef.current) return;

        if (!userData?.sources || Object.keys(userData.sources).length === 0) {
            setIsLoadingArticles(false);
            return;
        }
        if (!hasMoreRef.current) return;

        isLoadingRef.current = true;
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
                // Set first date received on first load for pull-to-refresh
                // Use the newest article's date (first in the sorted array)
                if (firstLoad) {
                    setFirstDateReceived(res.articles[0].dateReceived);
                }
            }

            setHasMore(!res.reachedEnd);
        } catch (e) {
            setError('Failed to load articles. Please try again later.');
        } finally {
            isLoadingRef.current = false;
            setIsLoadingArticles(false);
        }
    }, [dispatch, userData, getKeywordArg]);

    // Load NEWER articles (pull-to-refresh)
    const loadNewerArticles = useCallback(async () => {
        if (isLoadingNewerRef.current) return;

        if (!userData?.sources || Object.keys(userData.sources).length === 0) {
            return;
        }

        if (!firstDateReceivedRef.current) return;

        isLoadingNewerRef.current = true;
        setIsLoadingNewer(true);

        try {
            const sourceIds = Object.keys(userData.sources);
            const keyword = getKeywordArg();

            const result = await dispatch(
                fetchNewerArticles({sourceIds, firstDateReceived: firstDateReceivedRef.current, keyword})
            ).unwrap();

            if (result.articles.length > 0) {
                // Prepend newer articles
                setArticles(prev => [...result.articles, ...prev]);
                setFirstDateReceived(result.firstDateReceived);
                trackEvent('pull_to_refresh_notifications');
            }
        } catch (e) {
            console.error('Error loading newer articles:', e);
        } finally {
            isLoadingNewerRef.current = false;
            setIsLoadingNewer(false);
        }
    }, [dispatch, userData, getKeywordArg]);

    // Refresh handler for the RefreshButton
    const handleRefresh = useCallback(() => {
        dispatch(clearListState(pageKey));
        setArticles([]);
        setLastDateReceived(null);
        setFirstDateReceived(null);
        setHasMore(true);
        fetchedKeyRef.current = null;
        restorationAttemptedRef.current = true; // Skip restoration after refresh
        loadArticles(true);
    }, [dispatch, pageKey, loadArticles]);

    // Register this page's refresh handler with the global FloatingActions
    useRegisterRefresh(handleRefresh, isLoadingArticles);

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

    // When the active keyword tab changes, reset pagination and try to restore from cache
    useEffect(() => {
        if (isLoading) return;

        if (!keywordsKey) {
            setArticles([]);
            setLastDateReceived(null);
            setHasMore(true);
            return;
        }

        if (fetchedKeyRef.current === keywordsKey) return;

        fetchedKeyRef.current = keywordsKey;

        // Reset restoration flag when switching tabs
        restorationAttemptedRef.current = false;

        // Try to restore from cache
        if (cachedListState && cachedListState.articleIds.length > 0) {
            restorationAttemptedRef.current = true;

            // Hydrate articles from cache, re-fetching any evicted by FIFO cap
            dispatch(hydrateArticlesByIds({articleIds: cachedListState.articleIds}))
                .unwrap()
                .then((restoredArticles) => {
                    if (restoredArticles.length > 0) {
                        setArticles(restoredArticles);
                        setLastDateReceived(cachedListState.lastDateReceived);
                        setFirstDateReceived(cachedListState.firstDateReceived);
                        setHasMore(cachedListState.hasMore);
                        setIsLoadingArticles(false);
                        setPendingScrollPosition(cachedListState.scrollPosition);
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
    }, [isLoading, keywordsKey, cachedListState, loadArticles, dispatch]);

    // Restore scroll position after articles are rendered
    useLayoutEffect(() => {
        if (pendingScrollPosition !== null && articles.length > 0) {
            // Double RAF ensures DOM is fully painted before scrolling
            requestAnimationFrame(() => {
                requestAnimationFrame(() => {
                    window.scrollTo(0, pendingScrollPosition);
                    setPendingScrollPosition(null);
                });
            });
        }
    }, [pendingScrollPosition, articles.length]);

    useEffect(() => () => observer.current?.disconnect(), []);

    // Render helpers
    const renderArticles = (articlesToRender: Article[]) => {
        const items: React.ReactNode[] = [];

        articlesToRender.forEach((article, index) => {
            const isLastArticle = articlesToRender.length === index + 1;

            const highlightKeyword =
                activeKeyword === 'all'
                    ? Object.values(userData!.keywords).map((k: any) => k.keyword)
                    : userData?.keywords[activeKeyword]?.keyword;

            const articleElement = (
                <div key={`article-${article.source}-${article.id}`}>
                    <NewsCard
                        article={article}
                        sourceInfo={sources[article.source] || getSource(article.source) || {
                            id: article.source,
                            name: article.source
                        }}
                        variant={layout === 'list' ? 'compact' : 'standard'}
                        highlightKeyword={highlightKeyword}
                        onNavigate={() => {
                            saveListState({
                                articleIds: articles.map(a => a.id),
                                lastDateReceived: lastDateReceivedRef.current,
                                hasMore: hasMoreRef.current,
                            });
                        }}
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

    if (isLoading) {
        return <SplashScreen/>;
    }

    const hasKeywords = userData?.keywords && Object.keys(userData.keywords).length > 0;

    return (
        <Layout>
            <Helmet>
                <title>{t('meta.notifTitle')}</title>

                <link rel="canonical" href={canonical}/>
                <meta property="og:url" content={canonical}/>

                <meta property="og:title" content={t('meta.notifTitle')}/>
                <meta name="twitter:title" content={t('meta.notifTitle')}/>
            </Helmet>

            <div className="space-y-6">
                <div className="flex justify-between items-center gap-4">
                    <h1 className="text-2xl font-bold flex items-center">
                        <Bell className="mr-2" size={20}/> {t('notif.title')}
                    </h1>
                    <div className="flex items-center gap-3">
                        {isLoadingArticles && <RefreshCw className="animate-spin text-gray-400" size={20}/>}
                        <CardLayoutToggle value={layout} onChange={setLayout}/>
                    </div>
                </div>

                {error && (
                    <Alert variant="destructive">
                        <AlertTriangle className="h-4 w-4"/>
                        <AlertTitle>{t('settings.error')}</AlertTitle>
                        <AlertDescription>{error}</AlertDescription>
                    </Alert>
                )}

                {!hasKeywords ? (
                    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-8 text-center">
                        <h2 className="text-xl font-semibold mb-2">{t('notif.noKeywords')}</h2>
                        <p className="text-gray-600 dark:text-gray-400 mb-4">
                            {t('notif.noKeywordsDesc')}
                        </p>
                        <Button asChild><a href="/settings">{t('notif.goToSettings')}</a></Button>
                    </div>
                ) : (
                    <>
                        <Tabs defaultValue="all" value={activeKeyword} onValueChange={(v) => setActiveKeyword(v)}>
                            <TabsList className="mb-4 w-full overflow-x-auto flex-nowrap">
                                <TabsTrigger value="all">{t('notif.allNotifications')}</TabsTrigger>
                                {userData?.keywords && Object.entries(userData.keywords).map(([id, data]: [string, any]) => (
                                    <TabsTrigger key={id} value={id}>{data.keyword}</TabsTrigger>
                                ))}
                            </TabsList>

                            <TabsContent value={activeKeyword}>
                                {articles.length === 0 && hasMore ? (
                                    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 text-center">
                                        <p className="text-gray-600 dark:text-gray-400">{t('index.loadingMore')}</p>
                                    </div>
                                ) : articles.length === 0 ? (
                                    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-6 text-center">
                                        <p className="text-gray-600 dark:text-gray-400">
                                            {activeKeyword === 'all'
                                                ? t('notif.noArticlesAnyKeyword')
                                                : `${t('notif.noArticlesFor')} "${userData?.keywords[activeKeyword]?.keyword}"`}
                                        </p>
                                    </div>
                                ) : (
                                    <PullToRefresh onRefresh={loadNewerArticles} isLoading={isLoadingNewer}>
                                        {/* Device-aware hint for getting newer articles */}
                                        <div
                                            className="flex items-center justify-center gap-2 py-3 mb-4 text-sm text-gray-500 dark:text-gray-400 bg-gradient-to-r from-transparent via-gray-100/50 dark:via-gray-800/50 to-transparent rounded-lg">
                                            {'ontouchstart' in window || navigator.maxTouchPoints > 0 ? (
                                                <>
                                                    <Smartphone className="w-4 h-4"/>
                                                    <span>{t('notif.pullDownHint')}</span>
                                                </>
                                            ) : (
                                                <>
                                                    <Mouse className="w-4 h-4"/>
                                                    <span>{t('notif.scrollUpHint')}</span>
                                                </>
                                            )}
                                        </div>
                                        {layout === "masonry" ? (
                                            <MasonryLayout>
                                                {renderArticles(articles)}
                                            </MasonryLayout>
                                        ) : layout === "grid" ? (
                                            <div className="card-grid">
                                                {renderArticles(articles)}
                                            </div>
                                        ) : (
                                            <div className="card-list flex flex-col gap-4">
                                                {renderArticles(articles)}
                                            </div>
                                        )}
                                        <div ref={lastArticleRef} className="h-4 w-full pointer-events-none"></div>
                                    </PullToRefresh>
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
