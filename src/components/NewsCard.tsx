import React from 'react';
import {Link} from 'react-router-dom';
import {getRelativeTime, hexToRgba} from '@/lib/utils';
import {useAuth} from '@/contexts/AuthContext';
import {ExternalLink, ImageOff} from 'lucide-react';
import {Tooltip, TooltipContent, TooltipProvider, TooltipTrigger} from '@/components/ui/tooltip';

interface Article {
    id: string;
    title: string;
    thumbnail?: string;
    date?: string;
    datePub?: string;
    dateReceived: number;
    source: string;
    sourceId: string;
    url: string;
    section?: string;
    author?: string;
}

interface NewsCardProps {
    article: Article;
    sourceInfo: any;
    highlightKeyword?: string;
    variant?: 'compact' | 'standard';
}

const NewsCard: React.FC<NewsCardProps> = ({
                                               article,
                                               sourceInfo,
                                               highlightKeyword,
                                               variant = 'standard'
                                           }) => {
    const {userPreferences} = useAuth();
    const [imgError, setImgError] = React.useState(false);

    // Format the date
    const formattedDate = article.datePub && article.datePub !== "0001-01-01T00:00:00+00:00"
        ? getRelativeTime(article.datePub)
        : article.date
            ? article.date
            : getRelativeTime(article.dateReceived);

    // Create a style with the source color
    const sourceColor = sourceInfo?.color || '#3366CC';
    const cardAccentStyle = {
        borderTop: `3px solid ${sourceColor}`,
        boxShadow: `0 2px 8px ${hexToRgba(sourceColor, 0.1)}`
    };

    // Highlight keywords in title if provided
    const highlightText = (text: string, keyword?: string) => {
        if (!keyword) return text;

        const regex = new RegExp(`(${keyword})`, 'gi');
        const parts = text.split(regex);

        return parts.map((part, index) =>
                regex.test(part) ? (
                    <span key={index} className="bg-yellow-200 dark:bg-yellow-700 font-medium">
          {part}
        </span>
                ) : (
                    part
                )
        );
    };

    const handleImageError = () => {
        setImgError(true);
    };

    const content = (
        <>
            <div className="relative">
                {article.thumbnail && !imgError ? (
                    <div className="aspect-video overflow-hidden">
                        <img
                            src={article.thumbnail}
                            alt={article.title}
                            className="w-full h-full object-cover transition-transform hover:scale-105 duration-300"
                            loading="lazy"
                            onError={handleImageError}
                        />
                    </div>
                ) : (
                    <div className="aspect-video bg-gray-200 dark:bg-gray-700 flex items-center justify-center">
                        <ImageOff className="text-gray-400 dark:text-gray-500" size={32}/>
                    </div>
                )}

                {/* Source badge */}
                <div
                    className="absolute bottom-2 left-2 flex items-center bg-white dark:bg-gray-800 px-2 py-1 rounded-md shadow-sm"
                    style={{borderLeft: `4px solid ${sourceColor}`}}
                >
                    {sourceInfo?.icon ? (
                        <img
                            src={sourceInfo.icon}
                            alt={sourceInfo.name}
                            className="w-5 h-5 mr-1 object-contain"
                        />
                    ) : null}
                    <span className="text-xs font-medium">{sourceInfo?.name || article.source}</span>
                </div>
            </div>

            <div className="p-4">
                <h3 className="text-lg font-semibold mb-2 line-clamp-2">
                    {highlightKeyword ? highlightText(article.title, highlightKeyword) : article.title}
                </h3>

                <div className="flex items-center justify-between text-sm text-gray-500 dark:text-gray-400">
                    <div className="flex items-center">
                        {article.section && (
                            <span className="mr-2 px-2 py-0.5 bg-gray-100 dark:bg-gray-700 rounded text-xs">
                {article.section}
              </span>
                        )}
                        {article.author && <span className="mr-2">{article.author}</span>}
                    </div>
                    <span>{formattedDate}</span>
                </div>
            </div>
        </>
    );

    const compactContent = (
        <div className="flex">
            {article.thumbnail && !imgError ? (
                <div className="w-24 h-24 sm:w-32 sm:h-32 shrink-0">
                    <img
                        src={article.thumbnail}
                        alt={article.title}
                        className="w-full h-full object-cover"
                        loading="lazy"
                        onError={handleImageError}
                    />
                </div>
            ) : (
                <div
                    className="w-24 h-24 sm:w-32 sm:h-32 shrink-0 bg-gray-200 dark:bg-gray-700 flex items-center justify-center">
                    <ImageOff className="text-gray-400 dark:text-gray-500" size={24}/>
                </div>
            )}

            <div className="p-3 flex-grow">
                <h3 className="text-sm sm:text-base font-semibold mb-1 line-clamp-2">
                    {highlightKeyword ? highlightText(article.title, highlightKeyword) : article.title}
                </h3>

                <div
                    className="flex flex-col sm:flex-row sm:items-center sm:justify-between text-xs text-gray-500 dark:text-gray-400">
                    <div className="flex items-center mb-1 sm:mb-0">
                        {sourceInfo?.icon ? (
                            <img
                                src={sourceInfo.icon}
                                alt={sourceInfo.name}
                                className="w-4 h-4 mr-1 object-contain"
                            />
                        ) : null}
                        <span>{sourceInfo?.name || article.source}</span>
                        {article.section && (
                            <span className="ml-2 px-1.5 py-0.5 bg-gray-100 dark:bg-gray-700 rounded text-xs">
                {article.section}
              </span>
                        )}
                    </div>
                    <span>{formattedDate}</span>
                </div>
            </div>
        </div>
    );

    return (
        <div
            className="news-card overflow-hidden flex flex-col group relative bg-white dark:bg-gray-800"
            style={variant === 'standard' ? cardAccentStyle : undefined}
        >
            <Link
                to={`/article/${article.source}/${article.id}`}
                className="flex-grow"
            >
                {variant === 'compact' ? compactContent : content}
            </Link>

            <TooltipProvider>
                <Tooltip>
                    <TooltipTrigger asChild>
                        <a
                            href={article.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="absolute top-2 right-2 bg-white dark:bg-gray-800 p-1.5 rounded-full shadow-md opacity-0 group-hover:opacity-100 transition-opacity"
                            onClick={(e) => e.stopPropagation()}
                        >
                            <ExternalLink size={16} className="text-gray-700 dark:text-gray-300"/>
                        </a>
                    </TooltipTrigger>
                    <TooltipContent>
                        <p>Visit Original Source</p>
                    </TooltipContent>
                </Tooltip>
            </TooltipProvider>
        </div>
    );
};

export default NewsCard;
