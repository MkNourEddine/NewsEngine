import React, {useState, useMemo, useEffect} from "react";
import type Source from "@/types/Source";
import SourceCard from "./SourceCard";
import {Input} from "@/components/ui/input";
import {Button} from "@/components/ui/button";
import {
    Search,
    X,
    Newspaper,
    PanelLeftClose,
    PanelLeftOpen,
    ChevronDown,
    ChevronUp,
    Filter,
} from "lucide-react";
import {t} from "@/i18n";
import {getRecentSourceIds, recordRecentSourceId} from "@/lib/storage/recentSources";
import {Tooltip, TooltipContent, TooltipProvider, TooltipTrigger} from "@/components/ui/tooltip";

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
    const [isDesktopCollapsed, setIsDesktopCollapsed] = useState(false);
    const [isMobileExpanded, setIsMobileExpanded] = useState(false);

    // Load recent sources from localStorage on mount
    useEffect(() => {
        setRecentSourceIds(getRecentSourceIds());
    }, []);

    // Handle source selection
    const handleSourceClick = (sourceId: string | null) => {
        if (sourceId) {
            // Update recency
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
                return rankA - rankB; // Recently selected first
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

    const activeCount = Object.keys(sources).length;

    return (
        <TooltipProvider delayDuration={150}>
            {/* ========================================================= */}
            {/* MOBILE VIEW (< lg): Collapses to logos + Expand toggle    */}
            {/* ========================================================= */}
            <div className="block lg:hidden w-full space-y-3">
                {/* Top Control Bar: Logo Strip with Expand Toggle */}
                <div className="flex items-center justify-between gap-2 p-2 rounded-2xl bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border border-slate-200/80 dark:border-slate-800/80 shadow-sm">
                    {/* Collapsed Horizontal Logo Rail */}
                    <div className="flex items-center gap-2 overflow-x-auto scrollbar-none py-1 px-1 flex-1 min-w-0">
                        {/* "All" button in the logo strip */}
                        <button
                            type="button"
                            onClick={() => handleSourceClick(null)}
                            className={`flex h-9 shrink-0 items-center gap-1.5 px-3 rounded-xl text-xs font-semibold transition-all ${
                                selectedSourceId === null
                                    ? "bg-blue-600 text-white shadow-md shadow-blue-500/20"
                                    : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
                            }`}
                        >
                            <Newspaper className="h-4 w-4" />
                            <span>{t("sources.allSources")}</span>
                        </button>

                        {/* Logos only in recency order */}
                        {orderedSources.map((source) => (
                            <SourceCard
                                key={`mobile-logo-${source.id}`}
                                source={source}
                                isSelected={selectedSourceId === source.id}
                                onSelect={handleSourceClick}
                                compact={true}
                            />
                        ))}
                    </div>

                    {/* Expand Option Toggle on Mobile */}
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setIsMobileExpanded(!isMobileExpanded)}
                        className="shrink-0 flex items-center gap-1 px-2.5 h-9 rounded-xl border border-slate-200/80 dark:border-slate-800/80 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                        title={isMobileExpanded ? t("sources.collapse") : t("sources.expand")}
                    >
                        <Filter className="h-3.5 w-3.5 text-blue-500" />
                        <span className="hidden sm:inline">
                            {isMobileExpanded ? t("sources.collapse") : t("sources.expand")}
                        </span>
                        {isMobileExpanded ? (
                            <ChevronUp className="h-3.5 w-3.5" />
                        ) : (
                            <ChevronDown className="h-3.5 w-3.5" />
                        )}
                    </Button>
                </div>

                {/* Mobile Expanded Drawer / Section */}
                {isMobileExpanded && (
                    <div className="rounded-2xl bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-slate-200/80 dark:border-slate-800/80 p-4 shadow-lg animate-in slide-in-from-top-2 duration-200 space-y-3">
                        {/* Search Input on Mobile */}
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 h-4 w-4" />
                            <Input
                                placeholder={t("sources.searchPlaceholder")}
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="pl-9 pr-8 h-10 rounded-xl bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700"
                            />
                            {searchTerm && (
                                <button
                                    type="button"
                                    onClick={() => setSearchTerm("")}
                                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                                >
                                    <X className="h-4 w-4" />
                                </button>
                            )}
                        </div>

                        {/* List of full source cards on Mobile */}
                        <div className="max-h-72 overflow-y-auto space-y-2.5 pr-1">
                            {/* All Sources Reset Option */}
                            <div
                                role="button"
                                tabIndex={0}
                                onClick={() => handleSourceClick(null)}
                                className={`flex items-center justify-between p-3 rounded-2xl border transition-all cursor-pointer ${
                                    selectedSourceId === null
                                        ? "bg-blue-50/80 dark:bg-blue-950/40 border-blue-500 shadow-sm"
                                        : "bg-slate-50/70 dark:bg-slate-800/50 border-slate-200 dark:border-slate-800 hover:bg-slate-100"
                                }`}
                            >
                                <div className="flex items-center gap-2.5">
                                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm">
                                        <Newspaper className="h-4 w-4" />
                                    </div>
                                    <div>
                                        <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                                            {t("sources.allSources")}
                                        </span>
                                    </div>
                                </div>
                                <span className="text-xs px-2 py-0.5 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 font-medium">
                                    {activeCount}
                                </span>
                            </div>

                            {/* Full Source Cards */}
                            {filteredSources.map((source) => (
                                <SourceCard
                                    key={`mobile-full-${source.id}`}
                                    source={source}
                                    isSelected={selectedSourceId === source.id}
                                    onSelect={handleSourceClick}
                                    compact={false}
                                />
                            ))}

                            {filteredSources.length === 0 && (
                                <div className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
                                    {t("sources.noMatch")}
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </div>

            {/* ========================================================= */}
            {/* DESKTOP VIEW (lg:): Sticky sidebar with Rail Collapse     */}
            {/* ========================================================= */}
            <aside
                className={`hidden lg:block shrink-0 transition-all duration-300 ${
                    isDesktopCollapsed ? "w-16" : "w-72 xl:w-80"
                } ${className}`}
            >
                <div className="sticky top-24 space-y-3">
                    {/* Collapsed Desktop View: Logo Rail */}
                    {isDesktopCollapsed ? (
                        <div className="flex flex-col items-center gap-2 p-2 rounded-2xl bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border border-slate-200/80 dark:border-slate-800/80 shadow-sm">
                            {/* Expand button */}
                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        onClick={() => setIsDesktopCollapsed(false)}
                                        className="h-9 w-9 rounded-xl text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800"
                                    >
                                        <PanelLeftOpen className="h-4 w-4" />
                                    </Button>
                                </TooltipTrigger>
                                <TooltipContent side="right">
                                    <p>{t("sources.expand")}</p>
                                </TooltipContent>
                            </Tooltip>

                            <div className="w-8 border-t border-slate-200 dark:border-slate-800 my-1" />

                            {/* All Sources Icon Button */}
                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <button
                                        type="button"
                                        onClick={() => handleSourceClick(null)}
                                        className={`flex h-9 w-9 items-center justify-center rounded-xl transition-all ${
                                            selectedSourceId === null
                                                ? "bg-blue-600 text-white shadow-md shadow-blue-500/20"
                                                : "bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700"
                                        }`}
                                    >
                                        <Newspaper className="h-4 w-4" />
                                    </button>
                                </TooltipTrigger>
                                <TooltipContent side="right">
                                    <p>{t("sources.allSources")}</p>
                                </TooltipContent>
                            </Tooltip>

                            {/* Source Logos in Recency Order */}
                            <div className="flex flex-col items-center gap-2 max-h-[calc(100vh-220px)] overflow-y-auto scrollbar-none py-1">
                                {orderedSources.map((source) => (
                                    <Tooltip key={`desktop-collapsed-${source.id}`}>
                                        <TooltipTrigger asChild>
                                            <div>
                                                <SourceCard
                                                    source={source}
                                                    isSelected={selectedSourceId === source.id}
                                                    onSelect={handleSourceClick}
                                                    compact={true}
                                                />
                                            </div>
                                        </TooltipTrigger>
                                        <TooltipContent side="right">
                                            <p className="font-semibold">{source.name}</p>
                                            {source.host && (
                                                <p className="text-xs text-slate-400">{source.host}</p>
                                            )}
                                        </TooltipContent>
                                    </Tooltip>
                                ))}
                            </div>
                        </div>
                    ) : (
                        /* Expanded Desktop View: Header, Search, Cards */
                        <div className="rounded-2xl bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border border-slate-200/80 dark:border-slate-800/80 p-4 shadow-sm space-y-4">
                            {/* Header */}
                            <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-800/60">
                                <div className="flex items-center gap-2">
                                    <h3 className="font-bold text-base text-slate-900 dark:text-slate-100">
                                        {t("sources.filterTitle")}
                                    </h3>
                                    <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300">
                                        {activeCount}
                                    </span>
                                </div>

                                <Tooltip>
                                    <TooltipTrigger asChild>
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            onClick={() => setIsDesktopCollapsed(true)}
                                            className="h-8 w-8 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                                        >
                                            <PanelLeftClose className="h-4 w-4" />
                                        </Button>
                                    </TooltipTrigger>
                                    <TooltipContent side="left">
                                        <p>{t("sources.collapse")}</p>
                                    </TooltipContent>
                                </Tooltip>
                            </div>

                            {/* Search Input */}
                            <div className="relative">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 h-4 w-4" />
                                <Input
                                    placeholder={t("sources.searchPlaceholder")}
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                    className="pl-9 pr-8 h-9 text-xs rounded-xl bg-slate-50/80 dark:bg-slate-800/50 border-slate-200 dark:border-slate-700"
                                />
                                {searchTerm && (
                                    <button
                                        type="button"
                                        onClick={() => setSearchTerm("")}
                                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                                    >
                                        <X className="h-3.5 w-3.5" />
                                    </button>
                                )}
                            </div>

                            {/* All Sources Card */}
                            <div
                                role="button"
                                tabIndex={0}
                                onClick={() => handleSourceClick(null)}
                                onKeyDown={(e) => {
                                    if (e.key === "Enter" || e.key === " ") {
                                        e.preventDefault();
                                        handleSourceClick(null);
                                    }
                                }}
                                className={`flex items-center justify-between p-3 rounded-2xl border transition-all cursor-pointer ${
                                    selectedSourceId === null
                                        ? "bg-blue-50/90 dark:bg-blue-950/40 border-blue-500 shadow-sm -translate-y-0.5"
                                        : "bg-slate-50/70 dark:bg-slate-800/40 border-slate-200/80 dark:border-slate-800/80 hover:bg-slate-100 hover:-translate-y-0.5"
                                }`}
                            >
                                <div className="flex items-center gap-3">
                                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm">
                                        <Newspaper className="h-4 w-4" />
                                    </div>
                                    <div className="text-left">
                                        <span className="text-sm font-semibold text-slate-900 dark:text-slate-100 block">
                                            {t("sources.allSources")}
                                        </span>
                                        <span className="text-[11px] text-slate-500 dark:text-slate-400">
                                            {t("index.latestNews")}
                                        </span>
                                    </div>
                                </div>
                                <span className="text-xs px-2 py-0.5 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 font-medium">
                                    {activeCount}
                                </span>
                            </div>

                            {/* Source Cards List */}
                            <div className="max-h-[calc(100vh-320px)] overflow-y-auto space-y-2.5 pr-1">
                                {filteredSources.map((source) => (
                                    <SourceCard
                                        key={`desktop-full-${source.id}`}
                                        source={source}
                                        isSelected={selectedSourceId === source.id}
                                        onSelect={handleSourceClick}
                                        compact={false}
                                    />
                                ))}

                                {filteredSources.length === 0 && (
                                    <div className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">
                                        {t("sources.noMatch")}
                                    </div>
                                )}
                            </div>
                        </div>
                    )}
                </div>
            </aside>
        </TooltipProvider>
    );
};

export default SourceSidebar;
