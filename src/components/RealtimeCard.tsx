import React from "react";
import {Link} from "react-router-dom";
import {ExternalLink, Tag} from "lucide-react";
import {getRelativeTime, hexToRgba, mapLanguageToLocale, articleContainsKeyword} from "@/lib/utils";
import {LANGUAGE} from "@/constants/dbSchema";
import type {RealtimeArticle} from "@/lib/repos/realtimeSlice";

// --- Helpers ----------------------------------------------------------------

const escapeRegExp = (str: string) =>
    str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const normalizeKeywords = (
    highlightKeyword?: string | string[]
): string[] | undefined => {
    if (!highlightKeyword) return;
    const arr = Array.isArray(highlightKeyword)
        ? highlightKeyword
        : [highlightKeyword];
    const keywords = arr.map((k) => k.trim()).filter(Boolean);
    return keywords.length ? keywords : undefined;
};

const highlightText = (
    text: string,
    keywords?: string[]
): React.ReactNode => {
    if (!keywords || !keywords.length) return text;

    const parts = text.split(
        new RegExp(`(${keywords.map(escapeRegExp).join("|")})`, "gi")
    );

    const lowerKeywords = keywords.map((k) => k.toLowerCase());

    return parts.map((part, index) => {
        const isMatch = lowerKeywords.some((kw) =>
            part.toLowerCase().includes(kw)
        );
        if (isMatch) {
            return (
                <mark
                    key={index}
                    className="rounded px-0.5 bg-amber-200/80 dark:bg-amber-500/40 font-medium"
                >
                    {part}
                </mark>
            );
        }
        return <React.Fragment key={index}>{part}</React.Fragment>;
    });
};

// --- Component --------------------------------------------------------------

interface RealtimeCardProps {
    article: RealtimeArticle;
    sourceInfo: any;
    highlightKeyword?: string | string[];
    userKeywords?: Record<string, any>;
    variant?: 'standard' | 'compact';
    onNavigate?: () => void;
}

const RealtimeCard: React.FC<RealtimeCardProps> = ({
                                                       article,
                                                       sourceInfo,
                                                       highlightKeyword,
                                                       userKeywords,
                                                       variant = 'standard',
                                                       onNavigate,
                                                   }) => {
    const [imgError, setImgError] = React.useState(false);
    const [imgLoaded, setImgLoaded] = React.useState(false);

    const isArabic = sourceInfo?.lang === LANGUAGE.Arabic;
    const relativeLocale = mapLanguageToLocale(sourceInfo?.lang);
    const relativeTime =
        getRelativeTime(article.dateReceived, relativeLocale) ?? "";
    const sourceColor = sourceInfo?.color || "#3366CC";
    const keywords = normalizeKeywords(highlightKeyword);

    // Find which user keywords match this article
    const matchingKeywords = React.useMemo(() => {
        if (!userKeywords) return [];
        return Object.values(userKeywords)
            .map((k: any) => k.keyword as string)
            .filter((kw) => articleContainsKeyword(article, kw));
    }, [article, userKeywords]);

    const hasImage = !!article.thumbnail && !imgError;

    const sectionLabel = article.section || undefined;
    const authorLabel = article.author || undefined;

    const rtlClasses = isArabic ? "font-arabic text-right" : "";

    // Compact row variant (for list view)
    if (variant === "compact") {
        return (
            <div
                dir={isArabic ? "rtl" : "ltr"}
                className={`realtime-card group relative overflow-hidden rounded-xl bg-white/95 dark:bg-slate-950/95 backdrop-blur-sm border border-slate-200/70 dark:border-slate-800 shadow-sm transition-all duration-300 hover:shadow-md ${rtlClasses} ${
                    article.isNew ? "realtime-card-new" : ""
                }`}
                style={{
                    borderLeft: `4px solid ${sourceColor}`,
                }}
            >
                <Link
                    to={`/article/${article.source}/${article.id}`}
                    className="flex p-3 gap-3 items-center"
                    onClick={() => onNavigate?.()}
                >
                    {hasImage ? (
                        <div className="relative w-20 h-20 sm:w-24 sm:h-24 shrink-0 overflow-hidden rounded-lg bg-slate-100 dark:bg-slate-900">
                            <img
                                src={article.thumbnail}
                                alt={article.title}
                                className="h-full w-full object-cover"
                                loading="lazy"
                                onError={() => setImgError(true)}
                            />
                        </div>
                    ) : null}
                    <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5 mb-1">
                            {sourceInfo?.icon && (
                                <img
                                    src={sourceInfo.icon}
                                    alt={sourceInfo.name}
                                    className="h-4 w-4 shrink-0 object-contain"
                                />
                            )}
                            <span className="truncate max-w-[140px] text-xs font-semibold text-slate-700 dark:text-slate-200">
                                {sourceInfo?.name || article.source}
                            </span>
                            <span className="ms-auto text-[10px] tabular-nums text-slate-400 dark:text-slate-500">
                                {relativeTime}
                            </span>
                        </div>
                        <h3 className="text-sm font-semibold leading-snug text-slate-900 dark:text-slate-50 line-clamp-2">
                            {keywords ? highlightText(article.title, keywords) : article.title}
                        </h3>
                        {article.trailText && (
                            <p className="mt-1 line-clamp-1 text-xs text-slate-600 dark:text-slate-400">
                                {keywords ? highlightText(article.trailText, keywords) : article.trailText}
                            </p>
                        )}
                    </div>
                </Link>
                <a
                    href={article.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    referrerPolicy="no-referrer"
                    onClick={(e) => e.stopPropagation()}
                    className={`absolute top-2 ${
                        isArabic ? "left-2" : "right-2"
                    } inline-flex items-center rounded-full border border-slate-200/80 bg-white/90 p-1.5 text-slate-600 shadow-sm transition-colors hover:bg-slate-50 dark:border-slate-700/80 dark:bg-slate-900/90 dark:text-slate-300 dark:hover:bg-slate-800 opacity-0 group-hover:opacity-100`}
                    title="Visit source"
                >
                    <ExternalLink className="h-3 w-3" />
                </a>
            </div>
        );
    }

    // Card with image — shows full thumbnail with overlay
    if (hasImage) {
        return (
            <div
                dir={isArabic ? "rtl" : "ltr"}
                className={`realtime-card group relative overflow-hidden rounded-xl bg-white/95 dark:bg-slate-950/95 backdrop-blur-sm border border-slate-200/70 dark:border-slate-800 shadow-sm transition-all duration-300 hover:shadow-xl hover:-translate-y-0.5 ${rtlClasses} ${article.isNew ? "realtime-card-new" : ""
                }`}
                style={{
                    borderTop: `3px solid ${sourceColor}`,
                    boxShadow: article.isNew
                        ? `0 0 20px rgba(234, 179, 8, 0.4)`
                        : `0 6px 20px ${hexToRgba(sourceColor, 0.12)}`,
                }}
            >
                <Link
                    to={`/article/${article.source}/${article.id}`}
                    className="flex flex-col"
                    onClick={() => onNavigate?.()}
                >
                    {/* Source at top */}
                    <div className="flex items-center gap-1.5 px-2.5 pt-2 pb-1 lg:px-3 lg:pt-2.5 lg:pb-1.5">
                        {sourceInfo?.icon && (
                            <img
                                src={sourceInfo.icon}
                                alt={sourceInfo.name}
                                className="h-5 w-5 lg:h-6 lg:w-6 shrink-0 object-contain"
                            />
                        )}
                        <span
                            className="truncate max-w-[140px] text-xs lg:text-sm font-semibold text-slate-700 dark:text-slate-200">
                            {sourceInfo?.name || article.source}
                        </span>
                        <span
                            className="ms-auto text-[10px] lg:text-xs tabular-nums text-slate-400 dark:text-slate-500">
                            {relativeTime}
                        </span>
                    </div>

                    {/* Image */}
                    <div className="relative overflow-hidden bg-slate-100 dark:bg-slate-900">
                        <img
                            src={article.thumbnail}
                            alt={article.title}
                            className={`w-full object-cover transition-transform duration-500 group-hover:scale-105 ${imgLoaded ? "opacity-100" : "opacity-0"
                            }`}
                            loading="lazy"
                            onError={() => setImgError(true)}
                            onLoad={() => setImgLoaded(true)}
                        />
                        {!imgLoaded && (
                            <div className="absolute inset-0 animate-pulse bg-slate-200 dark:bg-slate-800"/>
                        )}
                    </div>

                    {/* Content */}
                    <div className="p-2.5 lg:p-3.5">
                        <h3 className="text-xs font-semibold leading-snug text-slate-900 dark:text-slate-50 line-clamp-2 sm:text-sm lg:text-base">
                            {keywords
                                ? highlightText(article.title, keywords)
                                : article.title}
                        </h3>

                        {article.trailText && (
                            <p className="mt-1 text-[11px] lg:text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
                                {article.trailText.replace(/<[^>]*>/g, " ").trim()}
                            </p>
                        )}

                        <div
                            className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[10px] text-slate-500 dark:text-slate-400">
                            {sectionLabel && (
                                <span
                                    className="inline-flex items-center rounded-full bg-slate-100/90 px-1.5 py-0.5 text-[10px] font-medium text-slate-700 dark:bg-slate-800/80 dark:text-slate-200">
                                    {sectionLabel}
                                </span>
                            )}
                        </div>

                        {/* Matching keywords */}
                        {matchingKeywords.length > 0 && (
                            <div className="mt-2 flex flex-wrap gap-1">
                                {matchingKeywords.map((kw) => (
                                    <span
                                        key={kw}
                                        className="inline-flex items-center gap-0.5 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-medium text-amber-800 dark:bg-amber-900/40 dark:text-amber-300"
                                    >
                                        <Tag className="h-2.5 w-2.5"/>
                                        {kw}
                                    </span>
                                ))}
                            </div>
                        )}
                    </div>
                </Link>

                {/* External link */}
                <a
                    href={article.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    referrerPolicy="no-referrer"
                    onClick={(e) => e.stopPropagation()}
                    className={`absolute top-2 ${isArabic ? "left-2" : "right-2"
                    } inline-flex items-center rounded-full border border-slate-200/80 bg-white/90 p-1.5 text-slate-600 shadow-sm transition-colors hover:bg-slate-50 dark:border-slate-700/80 dark:bg-slate-900/90 dark:text-slate-300 dark:hover:bg-slate-800 opacity-0 group-hover:opacity-100`}
                    title="Visit source"
                >
                    <ExternalLink className="h-3 w-3"/>
                </a>
            </div>
        );
    }

    // Card without image — compact text-only card
    return (
        <div
            dir={isArabic ? "rtl" : "ltr"}
            className={`realtime-card group relative overflow-hidden rounded-xl bg-white/95 dark:bg-slate-950/95 backdrop-blur-sm border border-slate-200/70 dark:border-slate-800 shadow-sm transition-all duration-300 hover:shadow-lg hover:-translate-y-0.5 ${rtlClasses} ${article.isNew ? "realtime-card-new" : ""
            }`}
            style={{
                borderLeft: `4px solid ${sourceColor}`,
                boxShadow: article.isNew
                    ? `0 0 20px rgba(234, 179, 8, 0.4)`
                    : undefined,
            }}
        >
            <Link
                to={`/article/${article.source}/${article.id}`}
                className="block p-2.5 lg:p-3.5"
                onClick={() => onNavigate?.()}
            >
                {/* Source at top */}
                <div className="flex items-center gap-1.5 mb-1.5">
                    {sourceInfo?.icon && (
                        <img
                            src={sourceInfo.icon}
                            alt={sourceInfo.name}
                            className="h-5 w-5 lg:h-6 lg:w-6 shrink-0 object-contain"
                        />
                    )}
                    <span
                        className="truncate max-w-[140px] text-xs lg:text-sm font-semibold text-slate-700 dark:text-slate-200">
                        {sourceInfo?.name || article.source}
                    </span>
                    <span className="ms-auto text-[10px] lg:text-xs tabular-nums text-slate-400 dark:text-slate-500">
                        {relativeTime}
                    </span>
                </div>

                <h3 className="text-xs font-semibold leading-snug text-slate-900 dark:text-slate-50 line-clamp-3 sm:text-sm lg:text-base">
                    {keywords
                        ? highlightText(article.title, keywords)
                        : article.title}
                </h3>

                {article.trailText && (
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 line-clamp-2">
                        {article.trailText.replace(/<[^>]*>/g, " ").trim()}
                    </p>
                )}

                <div
                    className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[10px] text-slate-500 dark:text-slate-400 sm:text-[11px]">
                    {sectionLabel && (
                        <>
                            <span className="truncate max-w-[80px]">
                                {sectionLabel}
                            </span>
                        </>
                    )}

                    {authorLabel && (
                        <>
                            {sectionLabel && <span className="opacity-50">·</span>}
                            <span className="truncate max-w-[100px]">
                                {authorLabel}
                            </span>
                        </>
                    )}
                </div>

                {/* Matching keywords */}
                {matchingKeywords.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1">
                        {matchingKeywords.map((kw) => (
                            <span
                                key={kw}
                                className="inline-flex items-center gap-0.5 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-medium text-amber-800 dark:bg-amber-900/40 dark:text-amber-300"
                            >
                                <Tag className="h-2.5 w-2.5"/>
                                {kw}
                            </span>
                        ))}
                    </div>
                )}
            </Link>

            <a
                href={article.url}
                target="_blank"
                rel="noopener noreferrer"
                referrerPolicy="no-referrer"
                onClick={(e) => e.stopPropagation()}
                className={`absolute top-2 ${isArabic ? "left-2" : "right-2"
                } inline-flex items-center rounded-full border border-slate-200/80 bg-white/90 p-1.5 text-slate-600 shadow-sm transition-colors hover:bg-slate-50 dark:border-slate-700/80 dark:bg-slate-900/90 dark:text-slate-300 dark:hover:bg-slate-800 opacity-0 group-hover:opacity-100`}
                title="Visit source"
            >
                <ExternalLink className="h-3 w-3"/>
            </a>
        </div>
    );
};

export default RealtimeCard;
