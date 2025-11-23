import React, {useEffect, useState} from "react";
import NewsCard from "@/components/NewsCard";
import type Article from "@/types/Article.ts";
import {ChevronLeft, ChevronRight} from "lucide-react";
import {
    getArticle,
    getRelatedRefs,
    getSourceInfoBatch,
} from "@/lib/repos/articleRepo";

export interface RelatedItem {
    article: Article;
    sourceInfo: any;
}

interface RelatedArticlesSidebarProps {
    sourceId?: string;
    articleId?: string;
    title?: string;
}

const PAGE_SIZE = 10;

const RelatedArticlesSidebar: React.FC<RelatedArticlesSidebarProps> = ({
                                                                           sourceId,
                                                                           articleId,
                                                                           title = "Related articles",
                                                                       }) => {
    const [relatedRefs, setRelatedRefs] = useState<
        { sid: string; relArticleId: string }[]
    >([]);
    const [items, setItems] = useState<RelatedItem[]>([]);
    const [totalCount, setTotalCount] = useState(0);
    const [currentPage, setCurrentPage] = useState(1);
    const [isInitialLoading, setIsInitialLoading] = useState(false);
    const [isPageLoading, setIsPageLoading] = useState(false);

    const isLoading = isInitialLoading || isPageLoading;
    const totalPages =
        totalCount > 0 ? Math.ceil(totalCount / PAGE_SIZE) : 0;

    const canGoPrev = currentPage > 1 && !isLoading;
    const canGoNext =
        totalPages > 0 && currentPage < totalPages && !isLoading;

    // 1) Fetch list of related refs when article changes
    useEffect(() => {
        if (!sourceId || !articleId) return;

        let isMounted = true;

        const loadRelatedRefs = async () => {
            try {
                setIsInitialLoading(true);
                setItems([]);
                setRelatedRefs([]);
                setTotalCount(0);
                setCurrentPage(1);

                const refs = await getRelatedRefs(sourceId, articleId);

                if (!isMounted) return;

                setRelatedRefs(refs);
                setTotalCount(refs.length);
            } catch (error) {
                console.error("Error loading related refs:", error);
                if (isMounted) {
                    setRelatedRefs([]);
                    setTotalCount(0);
                }
            } finally {
                if (isMounted) {
                    setIsInitialLoading(false);
                }
            }
        };

        loadRelatedRefs();

        return () => {
            isMounted = false;
        };
    }, [sourceId, articleId]);

    // 2) Fetch the current page (10 articles per page)
    useEffect(() => {
        if (!sourceId || !articleId) return;
        if (relatedRefs.length === 0) return;

        let isMounted = true;

        const loadPage = async () => {
            try {
                setIsPageLoading(true);

                const totalPagesLocal = Math.max(
                    1,
                    Math.ceil(relatedRefs.length / PAGE_SIZE)
                );
                const safePage = Math.min(currentPage, totalPagesLocal);

                const start = (safePage - 1) * PAGE_SIZE;
                const refsForPage = relatedRefs.slice(
                    start,
                    start + PAGE_SIZE
                );

                const sourceIds = Array.from(
                    new Set(refsForPage.map((r) => r.sid))
                );
                const sourceInfoMap = await getSourceInfoBatch(sourceIds);

                const articles = await Promise.all(
                    refsForPage.map((r) => getArticle(r.sid, r.relArticleId))
                );

                if (!isMounted) return;

                const relatedItems: RelatedItem[] = articles
                    .map((article, idx) => {
                        if (!article) return null;
                        const ref = refsForPage[idx];
                        return {
                            article,
                            sourceInfo:
                                sourceInfoMap[ref.sid] ?? {id: ref.sid},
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
    }, [sourceId, articleId, relatedRefs, currentPage]);

    // Hide completely if nothing to show and not loading
    if (!isLoading && totalCount === 0) {
        return null;
    }

    const skeletonCount =
        isLoading && totalCount === 0
            ? PAGE_SIZE
            : Math.min(PAGE_SIZE, totalCount || PAGE_SIZE);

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
                    {/* Items for current page */}
                    {!isLoading &&
                        items.map(({article, sourceInfo}) => (
                            <NewsCard
                                key={`${article.source}-${article.id}`}
                                article={article}
                                sourceInfo={sourceInfo}
                                variant="compact"
                            />
                        ))}

                    {/* Skeletons when loading */}
                    {isLoading &&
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
