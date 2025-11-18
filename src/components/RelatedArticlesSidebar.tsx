import React from "react";
import NewsCard from "@/components/NewsCard";
import type Article from "@/types/Article.ts";

export interface RelatedItem {
    article: Article;
    sourceInfo: any;
}

interface RelatedArticlesSidebarProps {
    items: RelatedItem[];
    loading: boolean;
    title?: string;
    totalCount?: number;
}

const RelatedArticlesSidebar: React.FC<RelatedArticlesSidebarProps> = ({
                                                                           items,
                                                                           loading,
                                                                           title = "Related articles",
                                                                           totalCount = 0,
                                                                       }) => {
    // Hide completely if nothing to show and not loading
    if (!loading && items.length === 0) {
        return null;
    }

    // While loading, show skeletons for the remaining "upcoming" articles.
    const remaining = Math.max(totalCount - items.length, 0);
    const skeletonCount = loading ? Math.min(Math.max(remaining, 1), 4) : 0;

    return (
        <aside className="w-full lg:w-80 xl:w-96 shrink-0">
            <div className="sticky top-24 space-y-4">
                <h2 className="text-sm font-semibold tracking-wide uppercase text-gray-500 dark:text-gray-400">
                    {title}
                </h2>

                <div className="space-y-3">
                    {items.map(({article, sourceInfo}) => (
                        <NewsCard
                            key={`${article.source}-${article.id}`}
                            article={article}
                            sourceInfo={sourceInfo}
                            variant="compact"
                        />
                    ))}

                    {/* Skeletons for upcoming articles */}
                    {skeletonCount > 0 && (
                        <>
                            {Array.from({length: skeletonCount}).map((_, idx) => (
                                <div
                                    key={`skeleton-${idx}`}
                                    className="h-28 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-100 dark:bg-gray-800 animate-pulse"
                                />
                            ))}
                        </>
                    )}
                </div>
            </div>
        </aside>
    );
};

export default RelatedArticlesSidebar;
