import React, {useEffect, useState} from "react";
import {useDispatch} from "react-redux";
import type {AppDispatch} from '@/store';
import NewsCard from "@/components/NewsCard";
import type Article from "@/types/Article.ts";
import {ChevronLeft, ChevronRight} from "lucide-react";
import {
    fetchArticleById,
    getRelatedRefs,
    getSourceInfoBatch,
    hasRelatedArticles,
    type RelatedRef,
} from "@/lib/repos/articleRepo";
import {performSemanticSearch} from "@/lib/repos/semanticSearchRepo";
import {isModelReady, hasModelFailed, waitForModel} from "@/lib/semanticEmbedding";
import {t} from "@/i18n";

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

    // Related articles state
    const [hasRelated, setHasRelated] = useState<boolean | null>(null);
    const [relatedRefs, setRelatedRefs] = useState<RelatedRef[]>([]);
    const [relatedItems, setRelatedItems] = useState<RelatedItem[]>([]);
    const [currentPage, setCurrentPage] = useState(1);
    const [isRefsLoading, setIsRefsLoading] = useState(false);
    const [isPageLoading, setIsPageLoading] = useState(false);

    // Semantic search state
    const [semanticItems, setSemanticItems] = useState<RelatedItem[]>([]);
    const [isSemanticLoading, setIsSemanticLoading] = useState(false);
    const [semanticSearched, setSemanticSearched] = useState(false);

    // Combined calculations
    const semanticCount = semanticItems.length;
    const totalRelatedCount = relatedRefs.length;


    // Calculate total pages - page 1 is semantic items (if exists), pages 2+ are related items
    const calculateTotalPages = (): number => {
        if (totalRelatedCount === 0 && semanticCount === 0) return 0;

        // If semantic items exist: page 1 for semantic, additional pages for related items
        // If no semantic items: pages are just for related items
        const relatedPages = Math.ceil(totalRelatedCount / PAGE_SIZE);
        if (semanticCount > 0) {
            return 1 + relatedPages; // Page 1 = semantic, pages 2+ = related
        }
        return Math.max(1, relatedPages); // No semantic, just related pages
    };

    const totalPages = calculateTotalPages();

    const isLoading = isRefsLoading || isPageLoading || isSemanticLoading;
    const canGoPrev = currentPage > 1 && !isLoading;
    const canGoNext = currentPage < totalPages && !isLoading;

    // 1) Fetch semantic search results
    useEffect(() => {
        if (!articleTitle) {
            setSemanticItems([]);
            setSemanticSearched(false);
            return;
        }

        let isMounted = true;

        const loadSemanticResults = async () => {
            try {
                setIsSemanticLoading(true);
                setSemanticSearched(false);
                setSemanticItems([]);

                // Wait for the NLP model to be ready before encoding
                if (!isModelReady() && !hasModelFailed()) {
                    await waitForModel();
                }

                // If the model failed, skip semantic search silently
                if (hasModelFailed()) {
                    setSemanticSearched(true);
                    return;
                }

                const results = await performSemanticSearch(articleTitle);

                if (!isMounted || !results || results.length === 0) {
                    if (isMounted) setSemanticSearched(true);
                    return;
                }

                // Fetch source info for all unique sources
                const sourceIds = Array.from(new Set(results.map((r) => r.source)));
                const sourceInfoMap = await getSourceInfoBatch(sourceIds);

                if (!isMounted) return;

                // Fetch full article details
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

                const items: RelatedItem[] = articles
                    .map((article, idx) => {
                        if (!article) return null;
                        const result = results[idx];
                        return {
                            article,
                            sourceInfo: sourceInfoMap[result.source] ?? {id: result.source},
                        };
                    })
                    .filter((x): x is RelatedItem => !!x);

                setSemanticItems(items);
                setSemanticSearched(true);

                // Reset related items and filter relatedRefs to exclude semantic results
                setRelatedItems([]);
                setCurrentPage(1);
                const semanticArticleIds = new Set(items.map((item) => item.article.id));
                setRelatedRefs((prevRefs) =>
                    prevRefs.filter((ref) => !semanticArticleIds.has(ref.relArticleId))
                );
            } catch (error) {
                console.error("Error loading semantic search results:", error);
                if (isMounted) {
                    setSemanticItems([]);
                    setSemanticSearched(true);
                }
            } finally {
                if (isMounted) {
                    setIsSemanticLoading(false);
                }
            }
        };

        loadSemanticResults();

        return () => {
            isMounted = false;
        };
    }, [articleTitle, dispatch]);

    // 2) Check if related articles exist and load refs
    useEffect(() => {
        if (!sourceId || !articleId) return;

        let isMounted = true;

        const checkAndLoadRefs = async () => {
            try {
                setHasRelated(null);
                setRelatedRefs([]);
                setRelatedItems([]);
                setCurrentPage(1);

                const exists = await hasRelatedArticles(sourceId, articleId);
                if (!isMounted) return;

                if (!exists) {
                    setHasRelated(false);
                    return;
                }

                setHasRelated(true);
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

    // 3) Load related articles for current page
    useEffect(() => {
        if (!sourceId || !articleId) return;
        if (hasRelated !== true) return;
        if (relatedRefs.length === 0) return;

        let isMounted = true;

        const loadPage = async () => {
            try {
                setIsPageLoading(true);

                // Page 1 shows semantic items only (if they exist)
                if (currentPage === 1 && semanticCount > 0) {
                    setRelatedItems([]);
                    return;
                }

                // Calculate which related refs to fetch
                const pageOffset = semanticCount > 0 ? currentPage - 2 : currentPage - 1;
                const start = pageOffset * PAGE_SIZE;
                const refsForPage = relatedRefs.slice(start, start + PAGE_SIZE);

                if (refsForPage.length === 0) {
                    setRelatedItems([]);
                    return;
                }

                const sourceIds = Array.from(new Set(refsForPage.map((r) => r.sid)));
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

                const items: RelatedItem[] = articles
                    .map((article, idx) => {
                        if (!article) return null;
                        const ref = refsForPage[idx];
                        return {
                            article,
                            sourceInfo: sourceInfoMap[ref.sid] ?? {id: ref.sid},
                        };
                    })
                    .filter((x): x is RelatedItem => !!x);

                setRelatedItems(items);
            } catch (error) {
                console.error("Error loading related articles page:", error);
                if (isMounted) {
                    setRelatedItems([]);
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
    }, [sourceId, articleId, hasRelated, relatedRefs, currentPage, semanticCount, dispatch]);

    // Hide sidebar only if:
    // - Related check is done (hasRelated === false)
    // - AND semantic search is done (semanticSearched === true)
    // - AND no semantic items found
    if (hasRelated === false && semanticSearched && semanticCount === 0) {
        return null;
    }

    const handlePrev = () => {
        if (!canGoPrev) return;
        setCurrentPage((prev) => Math.max(prev - 1, 1));
    };

    const handleNext = () => {
        if (!canGoNext) return;
        setCurrentPage((prev) => Math.min(prev + 1, totalPages));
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

                {/* Pagination arrows */}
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
                            <span className="hidden sm:inline">{t('common.previous')}</span>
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
                            <span className="hidden sm:inline">{t('common.next')}</span>
                            <ChevronRight className="w-4 h-4"/>
                        </button>
                    </div>
                )}

                <div className="space-y-3">
                    {/* Semantic search skeleton - show ONE at top while loading (first page only) */}
                    {currentPage === 1 && isSemanticLoading && (
                        <div
                            key="semantic-skeleton"
                            className="h-28 rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-100 dark:bg-gray-800 animate-pulse"
                        />
                    )}

                    {/* Semantic items (first page only, unfiltered) */}
                    {currentPage === 1 && !isSemanticLoading &&
                        semanticItems
                            .filter((item) => item.article.id !== articleId)
                            .map(({article, sourceInfo}) => (
                                <NewsCard
                                    key={`semantic-${article.sourceId}-${article.id}`}
                                    article={article}
                                    sourceInfo={sourceInfo}
                                    variant="compact"
                                />
                            ))}

                    {/* Related items (pages 2+ if semantic exists, or all pages otherwise) */}
                    {!isPageLoading &&
                        relatedItems.map(({article, sourceInfo}) => (
                            <NewsCard
                                key={`related-${article.sourceId}-${article.id}`}
                                article={article}
                                sourceInfo={sourceInfo}
                                variant="compact"
                            />
                        ))}

                    {/* Skeletons for related articles while loading */}
                    {isPageLoading &&
                        Array.from({length: PAGE_SIZE}).map((_, idx) => (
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