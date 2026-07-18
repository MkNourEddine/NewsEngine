import React, {useEffect, useState} from "react";
import {useAuth} from "@/contexts/AuthContext";
import {useParams} from "react-router-dom";
import {trackEvent} from "@/lib/firebase";
import Layout from "@/components/Layout";
import ArticleReader from "@/components/ArticleReader";
import {Skeleton} from "@/components/ui/skeleton";
import {
    Alert,
    AlertDescription,
    AlertTitle,
} from "@/components/ui/alert";
import {AlertTriangle, ExternalLink} from "lucide-react";
import type Article from "@/types/Article.ts";
import {Helmet} from "react-helmet-async";
import {Buffer} from "buffer";
import RelatedArticlesSidebar from "@/components/RelatedArticlesSidebar";
import {useDispatch} from "react-redux";
import type {AppDispatch} from '@/store';
import {
    fetchArticleById,
    getSourceInfoById,
} from "@/lib/repos/articleRepo";
import {t} from "@/i18n";

const appUrl = import.meta.env.VITE_APP_URL;
const backendUrl = import.meta.env.VITE_BACKEND_URL;

const ArticlePage = () => {
    const {sourceId, articleId} = useParams();
    const {user, isLoading: authLoading} = useAuth();

    const dispatch = useDispatch<AppDispatch>();

    const [article, setArticle] = useState<Article | null>(null);
    const [sourceInfo, setSourceInfo] = useState<any | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [countdown, setCountdown] = useState<number | null>(null);
    const [originalUrl, setOriginalUrl] = useState<string>("");

    function decodeBase64Url(input: string): string {
        // Convert base64url to base64
        let base64 = input.replace(/-/g, "+").replace(/_/g, "/");
        // Add padding if needed
        while (base64.length % 4 !== 0) {
            base64 += "=";
        }
        return Buffer.from(base64, "base64").toString("utf-8");
    }

    // Fetch main article + source info
    useEffect(() => {
        // Wait for Firebase auth to complete before fetching
        // (prevents "Permission denied" on direct-link first visits)
        if (authLoading || !user) return;

        const fetchData = async () => {
            if (!sourceId || !articleId) {
                setError(t('article.errorInvalidId'));
                setIsLoading(false);
                return;
            }

            setIsLoading(true);
            setError(null);
            setArticle(null);
            setSourceInfo(null);
            setOriginalUrl("");
            setCountdown(null);

            try {
                const articleObj = await dispatch(
                    fetchArticleById({sourceId, articleId})
                ).unwrap();

                if (!articleObj) {
                    // Article not found – decode original URL & prepare redirect
                    const decodedUrl = decodeBase64Url(articleId);
                    setOriginalUrl(decodedUrl);
                    setError(t('article.notFoundTitle'));
                    setCountdown(5);
                    setIsLoading(false);

                    trackEvent("article_redirected", {
                        source: sourceId,
                        title: decodedUrl,
                        page_location: window.location.href,
                    });

                    return;
                }

                setArticle(articleObj);

                const sourceData = await getSourceInfoById(articleObj.sourceId);

                if (sourceData) {
                    setSourceInfo(sourceData);

                    trackEvent("article_read", {
                        source: sourceData.name,
                        title: articleObj.title,
                        language: sourceData.lang,
                        page_location: window.location.href,
                    });
                }

                setIsLoading(false);
            } catch (err) {
                console.error("Error fetching article:", err);
                setError(t('article.errorLoading'));
                setIsLoading(false);
            }
        };

        fetchData();
    }, [sourceId, articleId, dispatch, authLoading, user]);

    // Countdown effect for redirect
    useEffect(() => {
        if (countdown === null || countdown <= 0) return;

        const timer = setTimeout(() => {
            if (countdown === 1) {
                if (originalUrl) {
                    window.open(originalUrl, "_blank", "noopener,noreferrer");
                }
                setCountdown(null);
            } else {
                setCountdown(countdown - 1);
            }
        }, 1000);

        return () => clearTimeout(timer);
    }, [countdown, originalUrl]);

    const handleRedirectNow = () => {
        if (originalUrl) {
            window.open(originalUrl, "_blank", "noopener,noreferrer");
            setCountdown(null);
        }
    };

    return (
        <Layout>
            {/* SEO meta when article & sourceInfo available */}
            {article && sourceInfo && (
                <Helmet>
                    <title>
                        {`${article.title} | ${sourceInfo.name} | News Engine`}
                    </title>
                    <meta
                        name="description"
                        content={`...${article.text?.slice(10, 300).trim()}...`}
                    />

                    {/* OpenGraph */}
                    <meta property="og:type" content="article"/>
                    <meta property="og:title" content={article.title}/>
                    <meta
                        property="og:description"
                        content={`...${article.text?.slice(10, 300).trim()}...`}
                    />
                    <meta
                        property="og:image"
                        content={article.thumbnail || sourceInfo.icon}
                    />
                    <meta
                        property="og:url"
                        content={`${backendUrl}/article/${article.sourceId}/${article.id}`}
                    />
                    <meta
                        property="article:published_time"
                        content={article.datePub}
                    />

                    {/* Twitter Card */}
                    <meta name="twitter:card" content="summary_large_image"/>
                    <meta name="twitter:title" content={article.title}/>
                    <meta
                        name="twitter:description"
                        content={`...${article.text?.slice(10, 300).trim()}...`}
                    />
                    <meta
                        name="twitter:image"
                        content={article.thumbnail || sourceInfo.icon}
                    />

                    {/* Canonical */}
                    <link
                        rel="canonical"
                        href={`${backendUrl}/article/${article.sourceId}/${article.id}`}
                    />

                    <script type="application/ld+json">
                        {JSON.stringify({
                            "@context": "https://schema.org",
                            "@type": "NewsArticle",
                            headline: article.title,
                            datePublished: article.datePub,
                            author: {
                                "@type": "Organization",
                                name: sourceInfo.name,
                            },
                            publisher: {
                                "@type": "Organization",
                                name: "News Engine",
                                logo: {
                                    "@type": "ImageObject",
                                    url: `${appUrl}/logo.png`,
                                },
                            },
                            image: [article.thumbnail || sourceInfo.icon],
                            mainEntityOfPage: `${backendUrl}/article/${article.sourceId}/${article.id}`,
                        })}
                    </script>
                </Helmet>
            )}

            {/* Loading state */}
            {isLoading ? (
                <div className="max-w-3xl mx-auto bg-white dark:bg-gray-800 rounded-lg shadow-md overflow-hidden p-6">
                    <Skeleton className="h-6 w-1/4 mb-4"/>
                    <Skeleton className="h-10 w-full mb-4"/>
                    <Skeleton className="h-4 w-1/2 mb-2"/>
                    <Skeleton className="h-4 w-1/4 mb-8"/>
                    <Skeleton className="h-60 w-full mb-6"/>
                    <div className="space-y-4">
                        {Array.from({length: 5}).map((_, i) => (
                            <Skeleton key={i} className="h-4 w-full"/>
                        ))}
                    </div>
                </div>
            ) : error && originalUrl ? (
                // Article not found but we know original URL -> redirect UI
                <div className="max-w-3xl mx-auto">
                    <Alert variant="destructive" className="mb-6">
                        <AlertTriangle className="h-4 w-4"/>
                        <AlertTitle>{t('article.notFoundTitle')}</AlertTitle>
                        <AlertDescription>
                            {t('article.notFoundDesc')}
                        </AlertDescription>
                    </Alert>

                    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-8 text-center">
                        <div className="mb-6">
                            <div className="text-6xl font-bold text-blue-600 dark:text-blue-400 mb-2">
                                {countdown}
                            </div>
                            <p className="text-lg text-gray-600 dark:text-gray-300 mb-4">
                                Redirecting to the original article in{" "}
                                {countdown} second{countdown !== 1 ? "s" : ""}...
                            </p>
                        </div>

                        <div className="space-y-4">
                            <button
                                onClick={handleRedirectNow}
                                className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg font-medium transition-colors"
                            >
                                <ExternalLink className="h-4 w-4"/>
                                {t('article.redirectNow')}
                            </button>

                            <div className="text-sm text-gray-500 dark:text-gray-400">
                                <p className="mb-2">{t('article.originalUrl')}</p>
                                <p className="break-all bg-gray-100 dark:bg-gray-700 p-2 rounded text-xs">
                                    {originalUrl}
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            ) : error ? (
                // Generic error
                <Alert variant="destructive" className="max-w-3xl mx-auto">
                    <AlertTriangle className="h-4 w-4"/>
                    <AlertTitle>{t('article.errorGeneric')}</AlertTitle>
                    <AlertDescription>{error}</AlertDescription>
                </Alert>
            ) : article && sourceInfo ? (
                // Main content + right sidebar
                <div className="max-w-6xl mx-auto flex flex-col lg:flex-row gap-6 items-start">
                    <div className="flex-1 min-w-0">
                        <ArticleReader article={article} sourceInfo={sourceInfo}/>
                    </div>

                    <RelatedArticlesSidebar
                        sourceId={article.sourceId}
                        articleId={article.id}
                        articleTitle={article.title}
                    />
                </div>
            ) : null}
        </Layout>
    );
};

export default ArticlePage;