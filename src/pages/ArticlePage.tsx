import React, {useEffect, useState} from 'react';
import {useParams} from 'react-router-dom';
import {get, ref} from 'firebase/database';
import {database, trackEvent} from '@/lib/firebase';
import Layout from '@/components/Layout';
import ArticleReader from '@/components/ArticleReader';
import {Skeleton} from '@/components/ui/skeleton';
import {Alert, AlertDescription, AlertTitle} from '@/components/ui/alert';
import {AlertTriangle, ExternalLink} from 'lucide-react';
import type Article from "@/types/Article.ts";
import {Helmet} from "react-helmet-async";
import {Buffer} from "buffer";

const appUrl = import.meta.env.VITE_APP_URL;
const backendUrl = import.meta.env.VITE_BACKEND_URL;

const ArticlePage = () => {
    const {sourceId, articleId} = useParams();
    const [article, setArticle] = useState<Article | null>(null);
    const [sourceInfo, setSourceInfo] = useState<any | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [countdown, setCountdown] = useState<number | null>(null);
    const [originalUrl, setOriginalUrl] = useState<string>("");

    function decodeBase64Url(input: string): string {
        // Convert base64url to base64
        let base64 = input.replace(/-/g, '+').replace(/_/g, '/');
        // Add padding if needed
        while (base64.length % 4 !== 0) {
            base64 += '=';
        }
        return Buffer.from(base64, 'base64').toString('utf-8');
    }

    useEffect(() => {
        const fetchArticle = async () => {
            if (!sourceId || !articleId) {
                setError('Invalid article or source ID');
                setIsLoading(false);
                return;
            }

            setIsLoading(true);
            setError(null);

            try {
                const articleRef = ref(database, `articles/${sourceId}/${articleId}`);
                let articleSnapshot = await get(articleRef);

                // Fallback to "articles_archive" if not found
                if (!articleSnapshot.exists()) {
                    const archiveRef = ref(database, `articles_archive/${sourceId}/${articleId}`);
                    articleSnapshot = await get(archiveRef);
                }

                if (!articleSnapshot.exists()) {
                    // Decode the articleId to get the original URL
                    const decodedUrl = decodeBase64Url(articleId);
                    setOriginalUrl(decodedUrl);

                    setError("Article not found");
                    setCountdown(5);
                    setIsLoading(false);

                    trackEvent('article_redirected', {
                        source: sourceId,
                        title: decodedUrl,
                        page_location: window.location.href
                    });

                    return;
                }

                const articleData = articleSnapshot.val();
                setArticle({id: articleId, sourceId, ...articleData});

                // Fetch source info
                const sourceRef = ref(database, `sources/${sourceId}`);
                const sourceSnapshot = await get(sourceRef);

                if (!sourceSnapshot.exists()) {
                    setIsLoading(false);
                    return;
                }

                const sourceData = sourceSnapshot.val();
                setSourceInfo(sourceData);

                setIsLoading(false);

                trackEvent('article_read', {
                    source: sourceData.name,
                    title: articleData.title,
                    language: sourceData.lang,
                    page_location: window.location.href
                });
            } catch (error) {
                console.error('Error fetching article:', error);
                setError('Failed to load article. Please try again later.');
                setIsLoading(false);
            }
        };

        fetchArticle();
    }, [sourceId, articleId]);

    // Countdown effect for redirect
    useEffect(() => {
        if (countdown === null || countdown <= 0) return;

        const timer = setTimeout(() => {
            if (countdown === 1) {
                // Redirect to original URL
                if (originalUrl) {
                    window.open(originalUrl, '_blank', 'noopener,noreferrer');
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
            window.open(originalUrl, '_blank', 'noopener,noreferrer');
            setCountdown(null);
        }
    }

    return (
        <Layout>
            {article && sourceInfo && (
                <Helmet>
                    <title>{`${article.title} | ${sourceInfo.name} | News Engine`}</title>
                    <meta name="description" content={`...${article.text?.slice(10, 300).trim()}...`}/>

                    {/* OpenGraph (used by Facebook, LinkedIn, etc.) */}
                    <meta property="og:type" content="article"/>
                    <meta property="og:title" content={article.title}/>
                    <meta property="og:description" content={`...${article.text?.slice(10, 300).trim()}...`}/>
                    <meta property="og:image" content={article.thumbnail || sourceInfo.icon}/>
                    <meta property="og:url"
                          content={`${backendUrl}/article/${article.sourceId}/${article.id}`}/>
                    <meta property="article:published_time" content={article.datePub}/>

                    {/* Twitter Card */}
                    <meta name="twitter:card" content="summary_large_image"/>
                    <meta name="twitter:title" content={article.title}/>
                    <meta name="twitter:description" content={`...${article.text?.slice(10, 300).trim()}...`}/>
                    <meta name="twitter:image" content={article.thumbnail || sourceInfo.icon}/>

                    {/* Canonical Link (SEO best practice) */}
                    <link rel="canonical" href={`${backendUrl}/article/${article.sourceId}/${article.id}`}/>

                    <script type="application/ld+json">
                        {JSON.stringify({
                            "@context": "https://schema.org",
                            "@type": "NewsArticle",
                            "headline": article.title,
                            "datePublished": article.datePub,
                            "author": {
                                "@type": "Organization",
                                "name": sourceInfo.name
                            },
                            "publisher": {
                                "@type": "Organization",
                                "name": "News Engine",
                                "logo": {
                                    "@type": "ImageObject",
                                    "url": `${appUrl}/logo.png`
                                }
                            },
                            "image": [article.thumbnail || sourceInfo.icon],
                            "mainEntityOfPage": `${backendUrl}/article/${article.sourceId}/${article.id}`
                        })}
                    </script>

                    <script async
                            src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-0000000000000000"
                            crossOrigin="anonymous"></script>
                </Helmet>
            )}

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
                <div className="max-w-3xl mx-auto">
                    <Alert variant="destructive" className="mb-6">
                        <AlertTriangle className="h-4 w-4"/>
                        <AlertTitle>Article Not Found</AlertTitle>
                        <AlertDescription>The article you're looking for doesn't exist in our
                            database.</AlertDescription>
                    </Alert>

                    <div className="bg-white dark:bg-gray-800 rounded-lg shadow-md p-8 text-center">
                        <div className="mb-6">
                            <div className="text-6xl font-bold text-blue-600 dark:text-blue-400 mb-2">{countdown}</div>
                            <p className="text-lg text-gray-600 dark:text-gray-300 mb-4">
                                Redirecting to the original article in {countdown} second{countdown !== 1 ? "s" : ""}...
                            </p>
                        </div>

                        <div className="space-y-4">
                            <button
                                onClick={handleRedirectNow}
                                className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg font-medium transition-colors"
                            >
                                <ExternalLink className="h-4 w-4"/>
                                Go to Original Article Now
                            </button>

                            <div className="text-sm text-gray-500 dark:text-gray-400">
                                <p className="mb-2">Original URL:</p>
                                <p className="break-all bg-gray-100 dark:bg-gray-700 p-2 rounded text-xs">{decodeURIComponent(originalUrl)}</p>
                            </div>
                        </div>
                    </div>
                </div>
            ) : error ? (
                <Alert variant="destructive" className="max-w-3xl mx-auto">
                    <AlertTriangle className="h-4 w-4"/>
                    <AlertTitle>Error</AlertTitle>
                    <AlertDescription>{error}</AlertDescription>
                </Alert>
            ) : article ? (
                <ArticleReader article={article} sourceInfo={sourceInfo}/>
            ) : null}
        </Layout>
    );
};

export default ArticlePage;
