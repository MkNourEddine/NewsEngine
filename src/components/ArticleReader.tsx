import React, {useState} from 'react';
import {ArrowLeft, MinusSquare, PlusSquare, ExternalLink, Share2} from 'lucide-react';
import {Button} from '@/components/ui/button';
import {Separator} from '@/components/ui/separator';
import {Link, useNavigate} from 'react-router-dom';
import {useAuth} from '@/contexts/AuthContext';
import {getRelativeTime} from '@/lib/utils';
import {toast} from "@/hooks/use-toast";
import InArticleAd from "@/components/GoogleAd/InArticleAd.tsx";

interface ArticleReaderProps {
    article: any;
    sourceInfo: any;
}

const ArticleReader: React.FC<ArticleReaderProps> = ({article, sourceInfo}) => {
    const navigate = useNavigate();
    const {userPreferences} = useAuth();
    const [fontSize, setFontSize] = useState(userPreferences.fontSize);

    // Format the date
    const formattedDate = article.datePub && article.datePub !== "0001-01-01T00:00:00+00:00"
        ? getRelativeTime(article.datePub)
        : article.date
            ? article.date
            : getRelativeTime(article.dateReceived);

    // Increase font size
    const increaseFontSize = () => {
        if (fontSize < 24) {
            setFontSize(prev => prev + 1);
        }
    };

    // Decrease font size
    const decreaseFontSize = () => {
        if (fontSize > 12) {
            setFontSize(prev => prev - 1);
        }
    };

    // Share article
    const shareArticle = async () => {
        const shareData = {
            title: article.title,
            text: `Check out this article: ${article.title}`,
            url: window.location.href
        };

        try {
            if (navigator.share) {
                await navigator.share(shareData);
            } else {
                // Fallback to copying the URL
                await navigator.clipboard.writeText(window.location.href);
                toast({
                    title: "Link Copied!",
                    description: "Article link copied to clipboard",
                    duration: 3000
                });
            }
        } catch (error) {
            console.error('Error sharing:', error);
        }
    };

    // Format article text with proper line breaks
    const formatArticleText = (text: string) => {
        return text.split('\n').map((paragraph, index) => (
            paragraph.trim() ? (
                <p
                    key={index}
                    className={`mb-4 ${
                        article.lang === 'العربية' ||
                        sourceInfo.lang === 'العربية' ?
                            'font-arabic text-right' : ''
                    }`}
                    dir={
                        article.lang === 'العربية' ||
                        sourceInfo.lang === 'العربية' ?
                            'rtl' : 'ltr'
                    }
                >
                    {paragraph}
                </p>
            ) : null
        ));
    };

    return (
        <div className="max-w-3xl mx-auto bg-white dark:bg-gray-800 rounded-lg shadow-md overflow-hidden">
            {/* Article Header */}
            <div className="p-4 sm:p-6">
                <div className="flex items-center justify-between mb-4">
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => navigate(-1)}
                        className="flex items-center text-gray-600 dark:text-gray-400"
                    >
                        <ArrowLeft size={16} className="mr-1"/>
                        Back
                    </Button>

                    <div className="flex items-center gap-2">
                        <Button variant="ghost" size="icon" onClick={decreaseFontSize}>
                            <MinusSquare size={16}/>
                        </Button>
                        <Button variant="ghost" size="icon" onClick={increaseFontSize}>
                            <PlusSquare size={16}/>
                        </Button>
                        <Button variant="ghost" size="icon" onClick={shareArticle}>
                            <Share2 size={16}/>
                        </Button>
                        <Button variant="ghost" size="icon" asChild>
                            <a href={article.url} target="_blank" rel="noopener noreferrer">
                                <ExternalLink size={16}/>
                            </a>
                        </Button>
                    </div>
                </div>

                {/* Source */}
                <div className="flex items-center mb-4">
                    {sourceInfo?.icon && (
                        <img
                            src={sourceInfo.icon}
                            alt={sourceInfo.name}
                            className="w-8 h-8 object-contain mr-2"
                        />
                    )}
                    <div>
                        <h4 className="font-medium">{sourceInfo?.name || article.source}</h4>
                        <Link
                            to={sourceInfo?.url || '#'}
                            className="text-sm text-blue-600 dark:text-blue-400 hover:underline"
                            target="_blank"
                        >
                            {sourceInfo?.url || article.url}
                        </Link>
                    </div>
                </div>

                {/* Title */}
                <h1 className="text-2xl sm:text-3xl font-bold mb-3">
                    {article.title}
                </h1>

                {/* Article Meta */}
                <div className="flex flex-wrap items-center text-sm text-gray-600 dark:text-gray-400 mb-4">
                    {article.author && (
                        <span className="mr-3">By {article.author}</span>
                    )}
                    <span className="mr-3">{formattedDate}</span>
                    {article.section && (
                        <span className="px-2 py-1 bg-gray-100 dark:bg-gray-700 rounded-md">
              {article.section}
            </span>
                    )}
                </div>

                {/* Featured Image */}
                {article.thumbnail && (
                    <div className="mb-6">
                        <img
                            src={article.thumbnail}
                            alt={article.title}
                            className="w-full rounded-lg"
                        />
                    </div>
                )}

                <Separator className="my-6"/>

                <InArticleAd />

                <Separator className="my-6"/>

                {/* Article Content */}
                <div
                    className="article-text prose dark:prose-invert max-w-none"
                    style={{fontSize: `${fontSize}px`}}
                >
                    {article.text ? formatArticleText(article.text) : (
                        <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                            <p>This article content is not available.</p>
                            <Button
                                variant="outline"
                                className="mt-4"
                                asChild
                            >
                                <a href={article.url} target="_blank" rel="noopener noreferrer">
                                    Read at Source
                                    <ExternalLink size={16} className="ml-2"/>
                                </a>
                            </Button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default ArticleReader;
