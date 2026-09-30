import React, {useState, useMemo, useEffect, useRef, useCallback} from "react";
import type Source from "@/types/Source";
import SourceCard from "./SourceCard";
import {Search, X, Newspaper, ChevronLeft, ChevronRight} from "lucide-react";
import {t, isRTL} from "@/i18n";
import {getRecentSourceIds, recordRecentSourceId} from "@/lib/storage/recentSources";

interface SourceSidebarProps {
    sources: Record<string, Source>;
    selectedSourceId: string | null;
    onSelectSource: (sourceId: string | null) => void;
    className?: string;
}

const SourceSidebar: React.FC<SourceSidebarProps> = ({
    sources,
    selectedSourceId,
    onSelectSource,
    className = "",
}) => {
    const [searchTerm, setSearchTerm] = useState("");
    const [recentSourceIds, setRecentSourceIds] = useState<string[]>([]);
    const [isSearchExpanded, setIsSearchExpanded] = useState(false);
    const [fadeStart, setFadeStart] = useState(false);
    const [fadeEnd, setFadeEnd] = useState(false);
    const [canScrollLeft, setCanScrollLeft] = useState(false);
    const [canScrollRight, setCanScrollRight] = useState(false);
    const [isDragging, setIsDragging] = useState(false);

    const trackRef = useRef<HTMLDivElement>(null);
    const searchInputRef = useRef<HTMLInputElement>(null);

    // Drag-to-scroll refs
    const isPointerDownRef = useRef(false);
    const hasDraggedRef = useRef(false);
    const startXRef = useRef(0);
    const startScrollLeftRef = useRef(0);

    // Load recent sources from localStorage on mount
    useEffect(() => {
        setRecentSourceIds(getRecentSourceIds());
    }, []);

    // Handle source selection
    const handleSourceClick = (sourceId: string | null) => {
        if (hasDraggedRef.current) return;
        if (sourceId) {
            const updated = recordRecentSourceId(sourceId);
            setRecentSourceIds(updated);
        }
        onSelectSource(sourceId);
    };

    // Calculate source list ordered by recency
    const orderedSources = useMemo(() => {
        const sourceList = Object.values(sources);
        if (sourceList.length === 0) return [];

        const recencyMap = new Map<string, number>();
        recentSourceIds.forEach((id, index) => {
            recencyMap.set(id, index);
        });

        return [...sourceList].sort((a, b) => {
            const rankA = recencyMap.has(a.id) ? recencyMap.get(a.id)! : Number.MAX_SAFE_INTEGER;
            const rankB = recencyMap.has(b.id) ? recencyMap.get(b.id)! : Number.MAX_SAFE_INTEGER;

            if (rankA !== rankB) {
                return rankA - rankB;
            }
            return a.name.localeCompare(b.name);
        });
    }, [sources, recentSourceIds]);

    // Filter by search term
    const filteredSources = useMemo(() => {
        if (!searchTerm.trim()) return orderedSources;
        const lower = searchTerm.toLowerCase();
        return orderedSources.filter(
            (s) =>
                s.name.toLowerCase().includes(lower) ||
                (s.host && s.host.toLowerCase().includes(lower)) ||
                (s.lang && s.lang.toLowerCase().includes(lower))
        );
    }, [orderedSources, searchTerm]);

    // Update gradient fade indicators and scroll button availability
    const updateScrollMetrics = useCallback(() => {
        const el = trackRef.current;
        if (!el) return;

        const rtl = document.documentElement.dir === "rtl";
        const scrollStart = rtl ? Math.abs(el.scrollLeft) : el.scrollLeft;
        const maxScroll = el.scrollWidth - el.clientWidth;
        const scrollEnd = Math.max(0, maxScroll - scrollStart);

        const hasOverflow = el.scrollWidth > el.clientWidth + 4;
        setFadeStart(hasOverflow && scrollStart > 10);
        setFadeEnd(hasOverflow && scrollEnd > 10);

        if (rtl) {
            setCanScrollRight(hasOverflow && scrollStart > 10);
            setCanScrollLeft(hasOverflow && scrollEnd > 10);
        } else {
            setCanScrollLeft(hasOverflow && scrollStart > 10);
            setCanScrollRight(hasOverflow && scrollEnd > 10);
        }
    }, []);

    // Listen for scroll & resize events
    useEffect(() => {
        const el = trackRef.current;
        if (!el) return;

        updateScrollMetrics();
        el.addEventListener("scroll", updateScrollMetrics, {passive: true});
        window.addEventListener("resize", updateScrollMetrics);

        return () => {
            el.removeEventListener("scroll", updateScrollMetrics);
            window.removeEventListener("resize", updateScrollMetrics);
        };
    }, [updateScrollMetrics, filteredSources]);

    // Mouse wheel horizontal scroll
    useEffect(() => {
        const el = trackRef.current;
        if (!el) return;

        const handleWheel = (e: WheelEvent) => {
            if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
                e.preventDefault();
                el.scrollLeft += e.deltaY;
            }
        };

        el.addEventListener("wheel", handleWheel, {passive: false});
        return () => el.removeEventListener("wheel", handleWheel);
    }, []);

    // Slide left/right buttons
    const handleSlide = (direction: "left" | "right") => {
        const el = trackRef.current;
        if (!el) return;

        const rtl = document.documentElement.dir === "rtl";
        const distance = Math.min(el.clientWidth * 0.7, 340);
        let amount = direction === "right" ? distance : -distance;
        if (rtl) {
            amount = -amount;
        }

        el.scrollBy({left: amount, behavior: "smooth"});
    };

    // Pointer drag-to-scroll handlers
    const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
        if (e.button !== 0) return; // Only main mouse button
        const el = trackRef.current;
        if (!el) return;

        isPointerDownRef.current = true;
        hasDraggedRef.current = false;
        startXRef.current = e.clientX;
        startScrollLeftRef.current = el.scrollLeft;
    };

    const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
        if (!isPointerDownRef.current) return;
        const el = trackRef.current;
        if (!el) return;

        const deltaX = e.clientX - startXRef.current;

        if (!hasDraggedRef.current && Math.abs(deltaX) > 4) {
            hasDraggedRef.current = true;
            setIsDragging(true);
            try {
                el.setPointerCapture(e.pointerId);
            } catch {}
        }

        if (hasDraggedRef.current) {
            el.scrollLeft = startScrollLeftRef.current - deltaX;
        }
    };

    const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
        if (!isPointerDownRef.current) return;
        isPointerDownRef.current = false;
        const el = trackRef.current;
        if (el) {
            try {
                if (el.hasPointerCapture(e.pointerId)) {
                    el.releasePointerCapture(e.pointerId);
                }
            } catch {}
        }

        // Brief delay before resetting hasDragged to prevent click firing on release
        setTimeout(() => {
            hasDraggedRef.current = false;
            setIsDragging(false);
        }, 60);
    };

    const handlePointerCancel = (e: React.PointerEvent<HTMLDivElement>) => {
        isPointerDownRef.current = false;
        const el = trackRef.current;
        if (el) {
            try {
                if (el.hasPointerCapture(e.pointerId)) {
                    el.releasePointerCapture(e.pointerId);
                }
            } catch {}
        }
        setTimeout(() => {
            hasDraggedRef.current = false;
            setIsDragging(false);
        }, 60);
    };

    // Intercept click capture during drag to suppress clicks on chips
    const handleClickCapture = (e: React.MouseEvent) => {
        if (hasDraggedRef.current) {
            e.stopPropagation();
            e.preventDefault();
        }
    };

    // Handle search expand/collapse
    const handleSearchToggle = () => {
        if (isSearchExpanded) {
            setSearchTerm("");
            setIsSearchExpanded(false);
        } else {
            setIsSearchExpanded(true);
            setTimeout(() => searchInputRef.current?.focus(), 100);
        }
    };

    const handleSearchBlur = () => {
        if (!searchTerm) {
            setIsSearchExpanded(false);
        }
    };

    const activeCount = Object.keys(sources).length;

    // Scroll classes for fade indicators
    const scrollClasses = [
        "source-bar-scroll",
        fadeStart && "source-bar-scroll--fade-start",
        fadeEnd && "source-bar-scroll--fade-end",
    ]
        .filter(Boolean)
        .join(" ");

    const allSourcesIsArabic = isRTL;

    return (
        <div
            className={`source-bar ${className}`}
            role="navigation"
            aria-label={t("sources.filterTitle")}
        >
            <div className="source-bar-inner">
                    {/* Left slide button (desktop) */}
                    {canScrollLeft && (
                        <button
                            type="button"
                            onClick={() => handleSlide("left")}
                            className="source-bar-arrow source-bar-arrow--left"
                            aria-label="Scroll left"
                            title="Scroll left"
                        >
                            <ChevronLeft className="h-4 w-4" />
                        </button>
                    )}

                    {/* Scrollable chip area with drag-to-slide */}
                    <div className={scrollClasses} onClickCapture={handleClickCapture}>
                        <div
                            className={`source-bar-track ${isDragging ? "source-bar-track--dragging" : ""}`}
                            ref={trackRef}
                            onPointerDown={handlePointerDown}
                            onPointerMove={handlePointerMove}
                            onPointerUp={handlePointerUp}
                            onPointerCancel={handlePointerCancel}
                        >
                            {/* "All Sources" chip */}
                            <button
                                type="button"
                                onClick={() => handleSourceClick(null)}
                                className={`source-chip ${
                                    selectedSourceId === null ? "source-chip--active" : ""
                                } ${allSourcesIsArabic ? "source-chip--arabic font-arabic" : ""}`}
                            >
                                <Newspaper className="h-4 w-4 shrink-0" />
                                <span className={allSourcesIsArabic ? "source-chip-name source-chip-name--arabic" : "source-chip-name"}>
                                    {t("sources.allSources")}
                                </span>
                                <span className="source-bar-count">{activeCount}</span>
                            </button>

                            {/* Source chips */}
                            {filteredSources.map((source) => (
                                <SourceCard
                                    key={`bar-chip-${source.id}`}
                                    source={source}
                                    isSelected={selectedSourceId === source.id}
                                    onSelect={handleSourceClick}
                                    chip={true}
                                    onDismiss={
                                        selectedSourceId === source.id
                                            ? () => handleSourceClick(null)
                                            : undefined
                                    }
                                />
                            ))}

                            {/* No matches message */}
                            {searchTerm && filteredSources.length === 0 && (
                                <span className="text-sm text-slate-500 dark:text-slate-400 whitespace-nowrap px-3 py-1 font-medium">
                                    {t("sources.noMatch")}
                                </span>
                            )}
                        </div>
                    </div>

                    {/* Right slide button (desktop) */}
                    {canScrollRight && (
                        <button
                            type="button"
                            onClick={() => handleSlide("right")}
                            className="source-bar-arrow source-bar-arrow--right"
                            aria-label="Scroll right"
                            title="Scroll right"
                        >
                            <ChevronRight className="h-4 w-4" />
                        </button>
                    )}

                    {/* Search */}
                    <div
                        className={`source-bar-search ${
                            isSearchExpanded
                                ? "source-bar-search--expanded"
                                : "source-bar-search--collapsed"
                        }`}
                    >
                        {isSearchExpanded ? (
                            <>
                                <Search className="source-bar-search-icon h-4 w-4" />
                                <input
                                    ref={searchInputRef}
                                    type="text"
                                    placeholder={t("sources.searchPlaceholder")}
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    onBlur={handleSearchBlur}
                                    className="source-bar-search-input"
                                />
                                {searchTerm && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setSearchTerm("");
                                            searchInputRef.current?.focus();
                                        }}
                                        className="source-bar-search-clear"
                                    >
                                        <X className="h-3.5 w-3.5" />
                                    </button>
                                )}
                            </>
                        ) : (
                            <button
                                type="button"
                                onClick={handleSearchToggle}
                                className="source-chip source-bar-search-btn"
                                title={t("sources.searchPlaceholder")}
                            >
                                <Search className="h-4 w-4" />
                            </button>
                        )}
                    </div>
                </div>
            </div>
    );
};

export default SourceSidebar;
