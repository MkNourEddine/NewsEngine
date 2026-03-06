import type React from "react";
import {useState} from "react";
import {ArrowLeft, MinusSquare, PlusSquare, ExternalLink, Share2} from "lucide-react";
import {Button} from "@/components/ui/button";
import {Separator} from "@/components/ui/separator";
import {Link, useNavigate} from "react-router-dom";
import {useAuth} from "@/contexts/AuthContext";
import {toast} from "@/hooks/use-toast";
import type Article from "@/types/Article.ts";
import {formatDate} from "@/lib/utils.ts";
import {LANGUAGE} from "@/constants/dbSchema.ts";
import AdsterraAd from "@/components/AdsterraAd";
import {getSubscriptionLimits} from "@/lib/subscription";

interface ArticleReaderProps {
    article: Article;
    sourceInfo: any;
}

const ArticleReader: React.FC<ArticleReaderProps> = ({article, sourceInfo}) => {
    const navigate = useNavigate();
    const {preferences, customerData, isLoading} = useAuth();
    const {hasAds} = getSubscriptionLimits(customerData);
    const [fontSize, setFontSize] = useState(preferences.fontSize);

    const appUrl = import.meta.env.VITE_APP_URL;
    const backendUrl = import.meta.env.VITE_BACKEND_URL;

    const formattedDate = formatDate(article.datePub, article.date);
    const isArabic = sourceInfo.lang === LANGUAGE.Arabic;

    const authors = article.author
        ? article.author
            .split(",")
            .map((a) => a.trim())
            .filter(Boolean)
        : [];

    const sections = article.section
        ? article.section
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean)
        : [];

    const increaseFontSize = () => {
        if (fontSize < 24) {
            setFontSize((prev) => prev + 1);
        }
    };

    const decreaseFontSize = () => {
        if (fontSize > 12) {
            setFontSize((prev) => prev - 1);
        }
    };

    const shareArticle = async () => {
        const shareData = {
            title: article.title,
            text: `Check out this article: ${article.title}`,
            url: window.location.href,
        };

        // Use backend URL instead of app url on share
        if (appUrl && backendUrl && shareData.url.includes(appUrl)) {
            shareData.url = shareData.url.replace(appUrl, backendUrl);
        }

        try {
            if (navigator.share) {
                await navigator.share(shareData);
            } else {
                await navigator.clipboard.writeText(shareData.url);
                toast({
                    title: "Link Copied!",
                    description: "Article link copied to clipboard",
                    duration: 3000,
                });
            }
        } catch (error) {
            console.error("Error sharing:", error);
        }
    };

    const formatArticleText = (text: string) => {
        return text.split("\n").map((paragraph, index) =>
            paragraph.trim() ? (
                <p
                    key={index}
                    className={`mb-4 ${isArabic ? "font-arabic text-right" : ""}`}
                    dir={isArabic ? "rtl" : "ltr"}
                >
                    {paragraph}
                </p>
            ) : null,
        );
    };

    return (
        <div className="w-full bg-white dark:bg-gray-800 rounded-lg shadow-md overflow-hidden">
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
                            <a
                                href={article.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                referrerPolicy="no-referrer"
                            >
                                <ExternalLink size={16}/>
                            </a>
                        </Button>
                    </div>
                </div>

                {/* Source */}
                <div
                    className={`flex items-center mb-4 gap-4 ${isArabic ? "font-arabic text-right" : ""}`}
                    dir={isArabic ? "rtl" : "ltr"}
                >
                    {sourceInfo.icon && (
                        <img
                            src={sourceInfo.icon || "/placeholder.svg"}
                            alt={sourceInfo.name}
                            className="w-20 h-20 object-contain mr-4"
                        />
                    )}
                    <div>
                        <h4 className="font-medium">{sourceInfo.name || article.source}</h4>
                        <Link
                            to={article.url}
                            className="text-sm text-blue-600 dark:text-blue-400 hover:underline"
                            target="_blank"
                            dir="ltr"
                            referrerPolicy="no-referrer"
                        >
                            {sourceInfo.url || article.url}
                        </Link>
                    </div>
                </div>

                {/* Title */}
                <h1
                    className={`text-2xl sm:text-3xl font-bold mb-3 ${isArabic ? "font-arabic text-right" : ""
                    }`}
                    dir={isArabic ? "rtl" : "ltr"}
                >
                    {article.title}
                </h1>

                {/* trailText */}
                {article.trailText && (
                    <p
                        className={`mb-4 text-gray-700 dark:text-gray-300 ${isArabic ? "font-arabic text-right" : ""
                        }`}
                        dir={isArabic ? "rtl" : "ltr"}
                    >
                        {article.trailText}
                    </p>
                )}

                {/* Meta */}
                <div
                    className={`flex flex-col text-sm text-gray-600 dark:text-gray-400 mb-4 ${isArabic ? "font-arabic text-right items-end" : "items-start"
                    }`}
                    dir={isArabic ? "rtl" : "ltr"}
                >
                    {/* Date */}
                    {formattedDate && <span className="mb-1">{formattedDate}</span>}

                    {/* Authors */}
                    {authors.length > 0 && (
                        <span className="mb-1">
                            {authors.join(", ")}
                        </span>
                    )}

                    {/* Sections */}
                    {sections.length > 0 && (
                        <div className="flex flex-wrap gap-2 mt-1">
                            {sections.map((section) => (
                                <span
                                    key={section}
                                    className="px-2 py-1 bg-gray-100 dark:bg-gray-700 rounded-md"
                                >
                                    {section}
                                </span>
                            ))}
                        </div>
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

                {/* Adsterra Ad for free users (wait for subscription data before rendering) */}
                {!isLoading && hasAds && (
                    <div className="mb-6">
                        <AdsterraAd/>
                    </div>
                )}

                {/* Article Content */}
                <div
                    className="article-text prose dark:prose-invert max-w-none"
                    style={{fontSize: `${fontSize}px`}}
                >
                    {article.text ? (
                        formatArticleText(article.text)
                    ) : (
                        <div className="text-center py-8 text-gray-500 dark:text-gray-400">
                            <p>This article content is not available.</p>
                            <Button variant="outline" className="mt-4 bg-transparent" asChild>
                                <a
                                    href={article.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    referrerPolicy="no-referrer"
                                >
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
