import React, {useEffect, useState, useRef, useCallback, useMemo, useLayoutEffect} from 'react';
import {useParams, useNavigate, Link} from 'react-router-dom';
import {useAuth} from '@/contexts/AuthContext';
import {t, isRTL, currentLangMeta} from '@/i18n';
import Layout from '@/components/Layout';
import NewsCard from '@/components/NewsCard';
import {Alert, AlertDescription, AlertTitle} from '@/components/ui/alert';
import {
    RefreshCw,
    AlertTriangle,
    Coffee,
    ArrowUp,
    ArrowLeft,
    ArrowRight,
    Globe,
    ExternalLink,
    Smartphone,
    Mouse
} from 'lucide-react';
import {Button} from '@/components/ui/button';
import SplashScreen from '@/components/SplashScreen';
import {useDispatch, useSelector} from 'react-redux';
import type {AppDispatch, RootState} from '@/store';
import {fetchArticles, fetchNewerArticles, hydrateArticlesByIds} from "@/lib/repos/articleRepo.ts";
import {getSourceById} from "@/lib/repos/sourceRepo.ts";
import {useSources} from "@/contexts/SourcesContext.tsx";
import {trackEvent} from "@/lib/firebase";
import {selectListState, clearListState} from "@/lib/repos/listStateSlice.ts";
import {useScrollPosition} from "@/hooks/useScrollPosition.ts";
import {useRegisterRefresh} from "@/contexts/RefreshContext.tsx";
import PullToRefresh from "@/components/PullToRefresh.tsx";
import Article from "@/types/Article.ts";
import type Source from "@/types/Source.ts";
import {Helmet} from "react-helmet-async";
import MasonryLayout from "@/components/MasonryLayout";
import CardLayoutToggle from "@/components/CardLayoutToggle";
import {usePageCardLayout} from "@/hooks/usePageCardLayout";
import SourceSidebar from "@/components/SourceSidebar";
import {DOMAIN, LANGUAGE, LANG_CODE} from "@/constants/dbSchema.ts";

const appUrl = import.meta.env.VITE_APP_URL || (typeof window !== 'undefined' ? window.location.origin : '');

const SourcePage: React.FC = () => {
    const {sourceId} = useParams<{ sourceId: string }>();
    const navigate = useNavigate();
    const {user, userData, isLoading: isAuthLoading} = useAuth();
    const [layout, setLayout] = usePageCardLayout('source');

    const dispatch = useDispatch<AppDispatch>();

    const {sources, userSources, getSource, isLoading: isSourcesLoading} = useSources();

    // Source metadata state (dynamically fetched, no hardcoding)
    const [sourceInfo, setSourceInfo] = useState<Source | null>(() => {
        if (!sourceId) return null;
        return sources[sourceId] || null;
    });
    const [isLoadingSource, setIsLoadingSource] = useState<boolean>(!sourceInfo);
    const [sourceNotFound, setSourceNotFound] = useState<boolean>(false);
    const [logoError, setLogoError] = useState<boolean>(false);

    // Fetch source metadata dynamically if not already available in cache
    useEffect(() => {
        if (!sourceId) return;

        const cached = getSource(sourceId);
        if (cached) {
            setSourceInfo(cached);
            setIsLoadingSource(false);
            setSourceNotFound(false);
            return;
        }

        if (isAuthLoading || !user || isSourcesLoading) {
            setIsLoadingSource(true);
            return;
        }

        let isMounted = true;
        setIsLoadingSource(true);
        setSourceNotFound(false);

        getSourceById(sourceId)
            .then((info) => {
                if (!isMounted) return;
                if (info) {
                    setSourceInfo(info as Source);
                    setSourceNotFound(false);
                } else {
                    setSourceNotFound(true);
                }
            })
            .catch((err) => {
                if (!isMounted) return;
                console.error("Error fetching source:", err);
                setSourceNotFound(true);
            })
            .finally(() => {
                if (isMounted) setIsLoadingSource(false);
            });

        return () => {
            isMounted = false;
        };
    }, [sourceId, getSource, isSourcesLoading, isAuthLoading, user]);

    const pageKey = `source_${sourceId}`;
    const canonical = `${appUrl}/source/${sourceId || ''}`;

    // Feed local state
    const [articles, setArticles] = useState<Article[]>([]);
    const [isLoadingArticles, setIsLoadingArticles] = useState(true);
    const [isLoadingNewer, setIsLoadingNewer] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [hasMore, setHasMore] = useState(true);
    const [lastDateReceived, setLastDateReceived] = useState<number | null>(null);
    const [firstDateReceived, setFirstDateReceived] = useState<number | null>(null);

    const observer = useRef<IntersectionObserver | null>(null);
    const lastDateReceivedRef = useRef(lastDateReceived);
    const firstDateReceivedRef = useRef(firstDateReceived);
    const hasMoreRef = useRef(hasMore);
    const restorationAttemptedRef = useRef(false);
    const isLoadingRef = useRef(false);
    const isLoadingNewerRef = useRef(false);
    const [pendingScrollPosition, setPendingScrollPosition] = useState<number | null>(null);

    // Redux selectors
    const cachedListState = useSelector((state: RootState) => selectListState(state, pageKey));

    // Scroll position hook
    const {saveListState} = useScrollPosition({
        pageKey,
        enabled: articles.length > 0,
    });

    useEffect(() => {
        lastDateReceivedRef.current = lastDateReceived;
    }, [lastDateReceived]);

    useEffect(() => {
        firstDateReceivedRef.current = firstDateReceived;
    }, [firstDateReceived]);

    useEffect(() => {
        hasMoreRef.current = hasMore;
    }, [hasMore]);

    // Handle source selection from sidebar navigation
    const handleSelectSource = useCallback((newSourceId: string | null) => {
        if (!newSourceId) {
            navigate('/');
        } else if (newSourceId !== sourceId) {
            navigate(`/source/${newSourceId}`);
        }
    }, [navigate, sourceId]);

    // Build sidebar sources ensuring current source is always present and active
    const sidebarSources = useMemo(() => {
        if (sourceId && sourceInfo && !userSources[sourceId]) {
            return {...userSources, [sourceId]: sourceInfo};
        }
        return userSources;
    }, [userSources, sourceId, sourceInfo]);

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

    // Load articles for this specific source
    const loadArticles = useCallback(async (firstLoad = false) => {
        if (!sourceId || isLoadingRef.current) return;
        if (!hasMoreRef.current) return;
        if (isAuthLoading || !user) return;

        isLoadingRef.current = true;
        setIsLoadingArticles(true);
        setError(null);

        try {
            const result = await dispatch(
                fetchArticles({
                    sourceIds: [sourceId],
                    lastDateReceived: firstLoad ? null : lastDateReceivedRef.current,
                    selectedSourceId: sourceId,
                })
            ).unwrap();

            if (result.articles.length > 0) {
                setArticles(prev => [...prev, ...result.articles]);
                setLastDateReceived(result.lastDateReceived);

                if (firstLoad && result.articles.length > 0) {
                    const newestDate = Math.max(...result.articles.map(a => a.dateReceived));
                    setFirstDateReceived(newestDate);
                }
            }

            setHasMore(!result.reachedEnd);
        } catch (e) {
            console.error('Error loading source articles:', e);
            setError('Failed to load articles. Please try again later.');
        } finally {
            isLoadingRef.current = false;
            setIsLoadingArticles(false);
        }
    }, [dispatch, sourceId, isAuthLoading, user]);

    // Pull-to-refresh: load NEWER articles
    const loadNewerArticles = useCallback(async () => {
        if (!sourceId || isLoadingNewerRef.current) return;
        if (!firstDateReceivedRef.current) return;

        isLoadingNewerRef.current = true;
        setIsLoadingNewer(true);
        setError(null);

        try {
            const result = await dispatch(
                fetchNewerArticles({
                    sourceIds: [sourceId],
                    firstDateReceived: firstDateReceivedRef.current,
                    selectedSourceId: sourceId,
                })
            ).unwrap();

            if (result.articles.length > 0) {
                setArticles(prev => [...result.articles, ...prev]);
                setFirstDateReceived(result.firstDateReceived);
                trackEvent(`pull_to_refresh_source_${sourceId}`);
            }
        } catch (e) {
            console.error('Error loading newer articles for source:', e);
        } finally {
            isLoadingNewerRef.current = false;
            setIsLoadingNewer(false);
        }
    }, [dispatch, sourceId]);

    // Refresh handler
    const handleRefresh = useCallback(() => {
        dispatch(clearListState(pageKey));
        setArticles([]);
        setLastDateReceived(null);
        setFirstDateReceived(null);
        setHasMore(true);
        loadArticles(true);
    }, [dispatch, pageKey, loadArticles]);

    // Register refresh with global action button
    useRegisterRefresh(handleRefresh, isLoadingArticles);

    // Infinite scroll observer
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

    // Initial load & cache restoration
    useEffect(() => {
        if (!sourceId) return;
        if (isAuthLoading || !user) return;

        // Reset state on sourceId change
        restorationAttemptedRef.current = false;
        setArticles([]);
        setLastDateReceived(null);
        setFirstDateReceived(null);
        setHasMore(true);
        setError(null);

        // Try restoring from cache
        if (cachedListState && cachedListState.articleIds.length > 0) {
            restorationAttemptedRef.current = true;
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
                        loadArticles(true);
                    }
                })
                .catch(() => {
                    loadArticles(true);
                });
            return;
        }

        loadArticles(true);
    }, [sourceId, isAuthLoading, user]); // eslint-disable-line react-hooks/exhaustive-deps

    // Restore scroll position after articles are rendered
    useLayoutEffect(() => {
        if (pendingScrollPosition !== null && articles.length > 0) {
            requestAnimationFrame(() => {
                requestAnimationFrame(() => {
                    window.scrollTo(0, pendingScrollPosition);
                    setPendingScrollPosition(null);
                });
            });
        }
    }, [pendingScrollPosition, articles.length]);

    useEffect(() => {
        return () => {
            observer.current?.disconnect();
        };
    }, []);

    // Render articles with layout support
    const renderArticles = () => {
        return articles.map((article, index) => {
            const isLastArticle = articles.length === index + 1;
            const articleElement = (
                <div key={`source-article-${article.source}-${article.id}`} className="relative">
                    <NewsCard
                        article={article}
                        sourceInfo={sourceInfo || sources[article.source] || {id: article.source, name: article.source}}
                        variant={layout === "list" ? "compact" : "standard"}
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
                return (
                    <div key={`last-article-${index}`} ref={lastArticleRef}>
                        {articleElement}
                    </div>
                );
            }
            return articleElement;
        });
    };

    if (isAuthLoading && !sourceInfo) {
        return <SplashScreen/>;
    }

    const isSourceArabic =
        sourceInfo?.lang === LANGUAGE.Arabic ||
        sourceInfo?.lang === LANG_CODE.Arabic ||
        (sourceInfo?.name && /[\u0600-\u06FF]/.test(sourceInfo.name));

    const sourceName = sourceInfo?.name || sourceId || '';
    const pageTitle = `${sourceName} — ${t('meta.sourceTitle')}`;
    const pageDesc = t('meta.sourceDesc').replace('{source}', sourceName);
    const sourceColor = sourceInfo?.color || '#3b82f6';

    return (
        <Layout
            subHeader={
                <SourceSidebar
                    sources={sidebarSources}
                    selectedSourceId={sourceId || null}
                    onSelectSource={handleSelectSource}
                />
            }
        >
            {/* Dynamic SEO Meta Tags with Source Logo */}
            {sourceInfo && (
                <Helmet prioritizeSeoTags>
                    <title>{pageTitle}</title>
                    <meta name="description" content={pageDesc}/>
                    <meta name="keywords"
                          content={`${sourceName}, ${sourceName} news, ${sourceName} headlines, world news, breaking news, ${sourceInfo.lang || ''}`}/>
                    <link rel="canonical" href={canonical}/>

                    {/* Multilingual Hreflang Alternates */}
                    <link rel="alternate" hrefLang="en" href={`https://${DOMAIN.English}/source/${sourceInfo.id}`}/>
                    <link rel="alternate" hrefLang="fr" href={`https://${DOMAIN.French}/source/${sourceInfo.id}`}/>
                    <link rel="alternate" hrefLang="es" href={`https://${DOMAIN.Spanish}/source/${sourceInfo.id}`}/>
                    <link rel="alternate" hrefLang="ar" href={`https://${DOMAIN.Arabic}/source/${sourceInfo.id}`}/>
                    <link rel="alternate" hrefLang="x-default"
                          href={`https://${DOMAIN.English}/source/${sourceInfo.id}`}/>

                    {/* Open Graph with Source Logo */}
                    <meta property="og:title" content={`${sourceName} — News Engine`}/>
                    <meta property="og:description" content={pageDesc}/>
                    <meta property="og:type" content="website"/>
                    <meta property="og:url" content={canonical}/>
                    <meta property="og:site_name" content="News Engine"/>
                    <meta property="og:locale" content={currentLangMeta.locale.replace('-', '_')}/>
                    {sourceInfo.icon && (
                        <>
                            <meta property="og:image" content={sourceInfo.icon}/>
                            <meta property="og:image:alt" content={`${sourceName} logo`}/>
                        </>
                    )}

                    {/* Twitter Cards with Source Logo */}
                    <meta name="twitter:card" content="summary"/>
                    <meta name="twitter:title" content={`${sourceName} — News Engine`}/>
                    <meta name="twitter:description" content={pageDesc}/>
                    {sourceInfo.icon && (
                        <>
                            <meta name="twitter:image" content={sourceInfo.icon}/>
                            <meta name="twitter:image:alt" content={`${sourceName} logo`}/>
                        </>
                    )}

                    {/* Schema.org CollectionPage & NewsMediaOrganization JSON-LD */}
                    <script type="application/ld+json">
                        {JSON.stringify({
                            "@context": "https://schema.org",
                            "@type": "CollectionPage",
                            "name": pageTitle,
                            "description": pageDesc,
                            "url": canonical,
                            "inLanguage": currentLangMeta.locale,
                            "publisher": {
                                "@type": "Organization",
                                "name": "News Engine",
                                "logo": {
                                    "@type": "ImageObject",
                                    "url": `${appUrl}/logo.png`,
                                },
                            },
                            "about": {
                                "@type": "NewsMediaOrganization",
                                "name": sourceInfo.name,
                                "url": sourceInfo.url || canonical,
                                "logo": sourceInfo.icon ? {
                                    "@type": "ImageObject",
                                    "url": sourceInfo.icon,
                                } : undefined,
                            },
                        })}
                    </script>
                </Helmet>
            )}

            <div className="space-y-6 mt-4">
                {/* Source Header Banner */}
                {sourceInfo && (
                    <div
                        className="relative overflow-hidden rounded-2xl p-5 sm:p-6 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border border-slate-200/80 dark:border-slate-800 shadow-sm transition-all"
                        style={{
                            borderTop: `4px solid ${sourceColor}`,
                        }}
                    >
                        {/* Background subtle color glow */}
                        <div
                            className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full blur-3xl opacity-15 dark:opacity-20"
                            style={{backgroundColor: sourceColor}}
                        />

                        <div
                            className="relative flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                            {/* Logo & Source Info */}
                            <div className="flex items-center gap-4 min-w-0">
                                <div
                                    className="relative flex h-14 w-14 sm:h-16 sm:w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-white dark:bg-slate-800 shadow-md p-1.5"
                                    style={{
                                        border: `2px solid ${sourceColor}`,
                                    }}
                                >
                                    {sourceInfo.icon && !logoError ? (
                                        <img
                                            src={sourceInfo.icon}
                                            alt={sourceInfo.name}
                                            className="h-full w-full object-contain"
                                            onError={() => setLogoError(true)}
                                        />
                                    ) : (
                                        <span
                                            className="text-xl font-bold"
                                            style={{color: sourceColor}}
                                        >
                                            {sourceName.charAt(0).toUpperCase()}
                                        </span>
                                    )}
                                </div>

                                <div className="min-w-0">
                                    <div className="flex items-center gap-2 flex-wrap">
                                        <h1
                                            className={`text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 ${
                                                isSourceArabic || isRTL ? "font-arabic" : ""
                                            }`}
                                        >
                                            {sourceInfo.name}
                                        </h1>
                                        {sourceInfo.lang && (
                                            <span
                                                className="inline-flex items-center rounded-full bg-slate-100 dark:bg-slate-800 px-2.5 py-0.5 text-xs font-medium text-slate-600 dark:text-slate-300">
                                                {sourceInfo.lang}
                                            </span>
                                        )}
                                    </div>

                                    {/* Official Website Link */}
                                    {sourceInfo.url && (
                                        <a
                                            href={sourceInfo.url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            referrerPolicy="no-referrer"
                                            className="mt-1 inline-flex items-center gap-1.5 text-xs text-blue-600 dark:text-blue-400 hover:underline opacity-90 transition-opacity"
                                        >
                                            <Globe className="h-3.5 w-3.5 shrink-0"/>
                                            <span className="truncate">{sourceInfo.host || sourceInfo.url}</span>
                                            <ExternalLink className="h-3 w-3 shrink-0 opacity-75"/>
                                        </a>
                                    )}
                                </div>
                            </div>

                            {/* Actions: Back to All Sources & Layout Toggle */}
                            <div
                                className="flex items-center gap-2 self-stretch sm:self-auto justify-between sm:justify-end">
                                <Button
                                    variant="outline"
                                    size="sm"
                                    asChild
                                    className="rounded-full gap-1.5 text-xs"
                                >
                                    <Link to="/">
                                        {isRTL ? (
                                            <ArrowRight className="h-3.5 w-3.5"/>
                                        ) : (
                                            <ArrowLeft className="h-3.5 w-3.5"/>
                                        )}
                                        <span>{t('sources.backToAll')}</span>
                                    </Link>
                                </Button>
                                <CardLayoutToggle value={layout} onChange={setLayout}/>
                            </div>
                        </div>
                    </div>
                )}

                {/* Source Not Found Error State */}
                {sourceNotFound && (
                    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-8 text-center max-w-lg mx-auto">
                        <AlertTriangle className="h-10 w-10 text-amber-500 mx-auto mb-3"/>
                        <h2 className="text-xl font-semibold mb-2">{t('sources.noMatch')}</h2>
                        <p className="text-gray-600 dark:text-gray-400 mb-6 text-sm">
                            The requested source could not be found.
                        </p>
                        <Button asChild>
                            <Link to="/">{t('sources.backToAll')}</Link>
                        </Button>
                    </div>
                )}

                {/* Error Alert */}
                {error && (
                    <Alert variant="destructive">
                        <AlertTriangle className="h-4 w-4"/>
                        <AlertTitle>{t('common.error')}</AlertTitle>
                        <AlertDescription>{error}</AlertDescription>
                    </Alert>
                )}

                {/* Feed Content */}
                {!sourceNotFound && articles.length === 0 && !isLoadingArticles ? (
                    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-8 text-center">
                        <h2 className="text-xl font-semibold mb-2">{t('index.noArticles')}</h2>
                        <p className="text-gray-600 dark:text-gray-400 mb-4">
                            {t('index.errorLoading')}
                        </p>
                        <Button asChild>
                            <Link to="/">{t('sources.backToAll')}</Link>
                        </Button>
                    </div>
                ) : !sourceNotFound && (
                    <>
                        <PullToRefresh onRefresh={loadNewerArticles} isLoading={isLoadingNewer}>
                            {/* Device-aware hint for getting newer articles */}
                            {articles.length > 0 && (
                                <div
                                    className="flex items-center justify-center gap-2 py-3 mb-4 text-sm text-gray-500 dark:text-gray-400 bg-gradient-to-r from-transparent via-gray-100/50 dark:via-gray-800/50 to-transparent rounded-lg">
                                    {'ontouchstart' in window || navigator.maxTouchPoints > 0 ? (
                                        <>
                                            <Smartphone className="w-4 h-4"/>
                                            <span>{t('index.pullDownHint')}</span>
                                        </>
                                    ) : (
                                        <>
                                            <Mouse className="w-4 h-4"/>
                                            <span>{t('index.scrollUpHint')}</span>
                                        </>
                                    )}
                                </div>
                            )}

                            {layout === "masonry" ? (
                                <MasonryLayout>
                                    {renderArticles()}
                                </MasonryLayout>
                            ) : (
                                <div className={layout === "list" ? "card-list" : "card-grid"}>
                                    {renderArticles()}
                                </div>
                            )}

                            {/* Sentinel for infinite scroll */}
                            <div ref={lastArticleRef} className="h-4 w-full pointer-events-none"/>
                        </PullToRefresh>

                        {/* Loading indicator for older articles */}
                        {isLoadingArticles && articles.length > 0 && (
                            <div className="flex items-center justify-center gap-2 py-4">
                                <RefreshCw className="animate-spin text-gray-400" size={24}/>
                                <span className="text-sm text-gray-500 dark:text-gray-400">
                                    {t('index.loadingMore')}
                                </span>
                            </div>
                        )}

                        {/* End of Archives */}
                        {!hasMore && articles.length > 0 && (
                            <div className="relative overflow-hidden rounded-2xl mt-4">
                                <div
                                    className="absolute inset-0 bg-gradient-to-r from-slate-500/10 via-gray-500/10 to-zinc-500/10 dark:from-slate-500/20 dark:via-gray-500/20 dark:to-zinc-500/20"/>
                                <div
                                    className="relative backdrop-blur-sm bg-white/50 dark:bg-gray-800/50 border border-slate-200/50 dark:border-slate-700/50 rounded-2xl p-6">
                                    <div className="flex flex-col items-center gap-3">
                                        <div className="relative">
                                            <div
                                                className="absolute inset-0 bg-slate-400/30 dark:bg-slate-500/30 rounded-full blur-xl animate-pulse"/>
                                            <div
                                                className="relative bg-gradient-to-br from-slate-400 to-gray-500 p-3 rounded-full">
                                                <Coffee className="w-6 h-6 text-white"/>
                                            </div>
                                        </div>
                                        <div className="text-center">
                                            <h3 className="font-semibold text-gray-800 dark:text-gray-100 mb-1">
                                                {t('index.endOfArchives')}
                                            </h3>
                                            <p className="text-sm text-gray-600 dark:text-gray-400">
                                                {t('index.readAllHeadlines')}
                                            </p>
                                        </div>
                                        <button
                                            onClick={() => window.scrollTo({top: 0, behavior: 'smooth'})}
                                            className="flex items-center gap-2 mt-2 px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300 bg-slate-100/50 dark:bg-slate-900/30 hover:bg-slate-200/50 dark:hover:bg-slate-800/30 rounded-full transition-all duration-200 hover:scale-105"
                                        >
                                            <ArrowUp className="w-4 h-4"/>
                                            {t('index.backToTop')}
                                        </button>
                                    </div>
                                </div>
                            </div>
                        )}
                    </>
                )}
            </div>
        </Layout>
    );
};

export default SourcePage;
