import React, {useEffect, useState} from "react";
import {useDispatch} from "react-redux";
import type {AppDispatch} from "@/store";
import NewsCard from "@/components/NewsCard";
import type Article from "@/types/Article.ts";
import {
    fetchArticleById,
    getSourceInfoBatch,
} from "@/lib/repos/articleRepo";
import {
    performSemanticSearch,
    type SemanticSearchResult,
} from "@/lib/repos/semanticSearchRepo";

export interface SemanticItem {
    article: Article;
    sourceInfo: any;
}

interface SemanticSearchResultsProps {
    articleTitle?: string;
}

const SKELETON_COUNT = 5;

const SemanticSearchResults: React.FC<SemanticSearchResultsProps> = ({
                                                                         articleTitle,
                                                                     }) => {
    const dispatch = useDispatch<AppDispatch>();

    const [items, setItems] = useState<SemanticItem[]>([]);
    const [isLoading, setIsLoading] = useState(false);
    const [hasSearched, setHasSearched] = useState(false);

    useEffect(() => {
        if (!articleTitle) {
            setItems([]);
            setHasSearched(false);
            return;
        }

        let isMounted = true;

        const loadSemanticResults = async () => {
            try {
                setIsLoading(true);
                setHasSearched(false);
                setItems([]);

                // Perform semantic search with article title
                const results = await performSemanticSearch([articleTitle]);

                if (!isMounted) return;

                if (!results || results.length === 0) {
                    setHasSearched(true);
                    setIsLoading(false);
                    return;
                }

                // Fetch source info for all unique sources
                const sourceIds = Array.from(
                    new Set(results.map((r) => r.source))
                );
                const sourceInfoMap = await getSourceInfoBatch(sourceIds);

                if (!isMounted) return;

                // Fetch full article details for each result
                const articles = await Promise.all(
                    results.map((r) =>
                        dispatch(
                            fetchArticleById({
                                sourceId: r.source,
                                articleId: r.key,
                            })
                        ).unwrap()
                    )
                );

                if (!isMounted) return;

                // Build items array, filtering out any failed fetches
                const semanticItems: SemanticItem[] = articles
                    .map((article, idx) => {
                        if (!article) return null;
                        const result = results[idx];

                        return {
                            article,
                            sourceInfo: sourceInfoMap[result.source] ?? {id: result.source},
                        };
                    })
                    .filter((x): x is SemanticItem => !!x);

                setItems(semanticItems);
                setHasSearched(true);
            } catch (error) {
                console.error("Error loading semantic search results:", error);
                if (isMounted) {
                    setItems([]);
                    setHasSearched(true);
                }
            } finally {
                if (isMounted) {
                    setIsLoading(false);
                }
            }
        };

        loadSemanticResults();

        return () => {
            isMounted = false;
        };
    }, [articleTitle, dispatch]);

    // Don't render anything if we haven't searched yet or there are no results
    if (!articleTitle) {
        return null;
    }

    // Show skeletons while loading
    if (isLoading) {
        return (
            <div className="space-y-3 mb-6">
                {Array.from({length: SKELETON_COUNT}).map((_, idx) => (
                    <div
                        key={`semantic-skeleton-${idx}`}
                        className="h-28 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-100 dark:bg-gray-800 animate-pulse"
                    />
                ))}
            </div>
        );
    }

    // If we searched but found no results, don't render anything
    if (hasSearched && items.length === 0) {
        return null;
    }

    // Render semantic search results
    return (
        <div className="space-y-3 mb-6">
            {items.map(({article, sourceInfo}) => (
                <NewsCard
                    key={`semantic-${article.sourceId}-${article.id}`}
                    article={article}
                    sourceInfo={sourceInfo}
                    variant="compact"
                />
            ))}
        </div>
    );
};

export default SemanticSearchResults;
