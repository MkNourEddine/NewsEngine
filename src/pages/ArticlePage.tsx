import React, {useEffect, useState} from 'react';
import {useParams} from 'react-router-dom';
import {get, ref} from 'firebase/database';
import {database} from '@/lib/firebase';
import Layout from '@/components/Layout';
import ArticleReader from '@/components/ArticleReader';
import {Skeleton} from '@/components/ui/skeleton';
import {Alert, AlertDescription, AlertTitle} from '@/components/ui/alert';
import {AlertTriangle} from 'lucide-react';
import Article from "@/types/Article.ts";
import {Helmet} from "react-helmet-async";

const ArticlePage = () => {
    const {sourceId, articleId} = useParams();
    const [article, setArticle] = useState<Article | null>(null);
    const [sourceInfo, setSourceInfo] = useState<any | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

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
                // Fetch article data
                const articleRef = ref(database, `articles/${sourceId}/${articleId}`);
                const articleSnapshot = await get(articleRef);

                if (!articleSnapshot.exists()) {
                    setError('Article not found');
                    setIsLoading(false);
                    return;
                }

                const articleData = articleSnapshot.val();
                setArticle({id: articleId, sourceId, ...articleData});

                // Fetch source info
                const sourceRef = ref(database, `sources/${sourceId}`);
                const sourceSnapshot = await get(sourceRef);

                if (sourceSnapshot.exists()) {
                    setSourceInfo(sourceSnapshot.val());
                }

                setIsLoading(false);
            } catch (error) {
                console.error('Error fetching article:', error);
                setError('Failed to load article. Please try again later.');
                setIsLoading(false);
            }
        };

        fetchArticle();
    }, [sourceId, articleId]);

    return (
        <Layout>
            {article && (
                <Helmet>
                    <title>{article.title} | News Engine</title>
                    <meta name="description" content={`${article.text?.slice(0, 300)}...`}/>

                    {/* OpenGraph (used by Facebook, LinkedIn, etc.) */}
                    <meta property="og:type" content="article"/>
                    <meta property="og:title" content={article.title}/>
                    <meta property="og:description" content={`${article.text?.slice(0, 300)}...`}/>
                    <meta property="og:image" content={article.thumbnail || sourceInfo.thumbnail}/>
                    <meta property="og:url"
                          content={`https://newsengine.co/article/${article.sourceId}/${article.id}`}/>
                    <meta property="og:site_name" content="News Engine"/>
                    <meta property="article:published_time" content={article.datePub}/>

                    {/* Twitter Card */}
                    <meta name="twitter:card" content="summary_large_image"/>
                    <meta name="twitter:title" content={article.title}/>
                    <meta name="twitter:description" content={`${article.text?.slice(0, 300)}...`}/>
                    <meta name="twitter:image" content={article.thumbnail || sourceInfo.thumbnail}/>

                    {/* Canonical Link (SEO best practice) */}
                    <link rel="canonical" href={`https://newsengine.co/article/${article.sourceId}/${article.id}`}/>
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
