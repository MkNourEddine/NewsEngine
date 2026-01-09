import React, {useEffect, useState} from "react";
import {useDispatch} from "react-redux";
import type {AppDispatch} from '@/store';
import NewsCard from "@/components/NewsCard";
import SemanticSearchResults from "@/components/SemanticSearchResults";
import type Article from "@/types/Article.ts";
import {ChevronLeft, ChevronRight} from "lucide-react";
import {
    fetchArticleById,
    getRelatedRefs,
    getSourceInfoBatch,
    hasRelatedArticles,
    type RelatedRef,
} from "@/lib/repos/articleRepo";

export interface RelatedItem {
    article: Article;
    sourceInfo: any;
}

interface RelatedArticlesSidebarProps {
    sourceId?: string;
    articleId?: string;
    articleTitle?: string;
    title?: string;
}

const PAGE_SIZE = 10;

const RelatedArticlesSidebar: React.FC<RelatedArticlesSidebarProps> = ({
                                                                           sourceId,
                                                                           articleId,
                                                                           articleTitle,
                                                                           title = "Related articles",
                                                                       }) => {
    const dispatch = useDispatch<AppDispatch>();

    const [hasRelated, setHasRelated] = useState<boolean | null>(null); // null = still checking
    const [relatedRefs, setRelatedRefs] = useState<RelatedRef[]>([]);
    const [items, setItems] = useState<RelatedItem[]>([]);
    const [currentPage, setCurrentPage] = useState(1);

    const [isRefsLoading, setIsRefsLoading] = useState(false);
    const [isPageLoading, setIsPageLoading] = useState(false);

    const totalCount = relatedRefs.length;
    const totalPages = totalCount > 0 ? Math.ceil(totalCount / PAGE_SIZE) : 0;

    const canGoPrev =
        currentPage > 1 && !isRefsLoading && !isPageLoading && totalPages > 0;
    const canGoNext =
        totalPages > 0 &&
        currentPage < totalPages &&
        !isRefsLoading &&
        !isPageLoading;

    const showSkeletons =
        !!hasRelated && (isRefsLoading || isPageLoading || items.length === 0);
    const skeletonCount = showSkeletons ? PAGE_SIZE : 0;

    // 1) First: check if related exists at all
    useEffect(() => {
        if (!sourceId || !articleId) return;

        let isMounted = true;

        const checkAndLoadRefs = async () => {
            try {
                setHasRelated(null);
                setRelatedRefs([]);
                setItems([]);
                setCurrentPage(1);

                // Step 1: check existence
                const exists = await hasRelatedArticles(sourceId, articleId);
                if (!isMounted) return;

                if (!exists) {
                    setHasRelated(false);
                    return;
                }

                // We now KNOW related exists → we can start showing skeletons
                setHasRelated(true);

                // Step 2: fetch full relatedRefs
                setIsRefsLoading(true);
                const refs = await getRelatedRefs(sourceId, articleId);
                if (!isMounted) return;

                setRelatedRefs(refs);
            } catch (error) {
                console.error("Error checking/loading related refs:", error);
                if (isMounted) {
                    setHasRelated(false);
                    setRelatedRefs([]);
                }
            } finally {
                if (isMounted) {
                    setIsRefsLoading(false);
                }
            }
        };

        checkAndLoadRefs();

        return () => {
            isMounted = false;
        };
    }, [sourceId, articleId]);

    // 2) When we have relatedRefs, fetch the current page (10 per page)
    useEffect(() => {
        if (!sourceId || !articleId) return;
        if (!hasRelated) return; // false or null → nothing to do
        if (relatedRefs.length === 0) return;

        let isMounted = true;

        const loadPage = async () => {
            try {
                setIsPageLoading(true);

                const totalPagesLocal = Math.max(
                    1,
                    Math.ceil(relatedRefs.length / PAGE_SIZE)
                );
                // Keep page in bounds
                const page = Math.min(currentPage, totalPagesLocal);
                const start = (page - 1) * PAGE_SIZE;
                const refsForPage = relatedRefs.slice(start, start + PAGE_SIZE);

                const sourceIds = Array.from(
                    new Set(refsForPage.map((r) => r.sid))
                );
                const sourceInfoMap = await getSourceInfoBatch(sourceIds);

                const articles = await Promise.all(
                    refsForPage.map((r) =>
                        dispatch(
                            fetchArticleById({
                                sourceId: r.sid,
                                articleId: r.relArticleId,
                            })
                        ).unwrap()
                    )
                );

                if (!isMounted) return;

                const relatedItems: RelatedItem[] = articles
                    .map((article, idx) => {
                        if (!article) return null;
                        const ref = refsForPage[idx];

                        return {
                            article,
                            sourceInfo: sourceInfoMap[ref.sid] ?? {id: ref.sid},
                        };
                    })
                    .filter((x): x is RelatedItem => !!x);

                setItems(relatedItems);
            } catch (error) {
                console.error("Error loading related articles page:", error);
                if (isMounted) {
                    setItems([]);
                }
            } finally {
                if (isMounted) {
                    setIsPageLoading(false);
                }
            }
        };

        loadPage();

        return () => {
            isMounted = false;
        };
    }, [sourceId, articleId, hasRelated, relatedRefs, currentPage, dispatch]);

    // If we finished checking and there are definitely no related → hide sidebar
    if (hasRelated === false) {
        return null;
    }

    const handlePrev = () => {
        if (!canGoPrev) return;
        setCurrentPage((prev) => Math.max(prev - 1, 1));
    };

    const handleNext = () => {
        if (!canGoNext) return;
        setCurrentPage((prev) =>
            Math.min(prev + 1, totalPages || prev + 1)
        );
    };

    return (
        <aside className="w-full lg:w-80 xl:w-96 shrink-0">
            <div className="sticky top-24 space-y-4">
                {/* Semantic search results appear at top */}
                <SemanticSearchResults articleTitle={articleTitle}/>

                <div className="flex items-center justify-between">
                    <h2 className="text-sm font-semibold tracking-wide uppercase text-gray-500 dark:text-gray-400">
                        {title}
                    </h2>

                    {totalPages > 1 && (
                        <span className="text-[11px] font-medium text-gray-500 dark:text-gray-400">
                            Page {currentPage} / {totalPages}
                        </span>
                    )}
                </div>

                {/* Pagination arrows at top */}
                {totalPages > 1 && (
                    <div className="flex items-center justify-between mb-2">
                        <button
                            type="button"
                            onClick={handlePrev}
                            disabled={!canGoPrev}
                            className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-medium shadow-sm backdrop-blur transition-all duration-200
              bg-white/80 dark:bg-gray-900/80
              border-gray-200 dark:border-gray-700
              hover:-translate-y-0.5 hover:shadow-md hover:bg-gray-50/90 dark:hover:bg-gray-800
              active:scale-95
              disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:shadow-none disabled:hover:translate-y-0`}
                        >
                            <ChevronLeft className="w-4 h-4"/>
                            <span className="hidden sm:inline">Previous</span>
                        </button>

                        <button
                            type="button"
                            onClick={handleNext}
                            disabled={!canGoNext}
                            className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs font-medium shadow-sm backdrop-blur transition-all duration-200
              bg-white/80 dark:bg-gray-900/80
              border-gray-200 dark:border-gray-700
              hover:-translate-y-0.5 hover:shadow-md hover:bg-gray-50/90 dark:hover:bg-gray-800
              active:scale-95
              disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:shadow-none disabled:hover:translate-y-0`}
                        >
                            <span className="hidden sm:inline">Next</span>
                            <ChevronRight className="w-4 h-4"/>
                        </button>
                    </div>
                )}

                <div className="space-y-3">
                    {/* Actual related items (once loaded) */}
                    {!isPageLoading &&
                        items.map(({article, sourceInfo}) => (
                            <NewsCard
                                key={`${article.sourceId}-${article.id}`}
                                article={article}
                                sourceInfo={sourceInfo}
                                variant="compact"
                            />
                        ))}

                    {/* Skeletons – ONLY after hasRelatedArticles() said "true" */}
                    {skeletonCount > 0 &&
                        Array.from({length: skeletonCount}).map((_, idx) => (
                            <div
                                key={`skeleton-${idx}`}
                                className="h-28 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-100 dark:bg-gray-800 animate-pulse"
                            />
                        ))}
                </div>
            </div>
        </aside>
    );
};

export default RelatedArticlesSidebar;