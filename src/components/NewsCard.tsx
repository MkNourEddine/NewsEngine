import React from 'react';
import {Link} from 'react-router-dom';
import {getRelativeTime, hexToRgba, mapLanguageToLocale} from '@/lib/utils';
import {ExternalLink, ImageOff} from 'lucide-react';
import Article from '@/types/Article.ts';
import {LANGUAGE} from "@/constants/dbSchema.ts";

// --- Helpers --------------------------------------------------------------

const escapeRegExp = (str: string) =>
    str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const normalizeKeywords = (
    highlightKeyword?: string | string[]
): string[] | undefined => {
    if (!highlightKeyword) return;
    const arr = Array.isArray(highlightKeyword)
        ? highlightKeyword
        : [highlightKeyword];
    const keywords = arr.map(k => k.trim()).filter(Boolean);
    return keywords.length ? keywords : undefined;
};

const highlightText = (
    text: string,
    keywords?: string[]
): React.ReactNode => {
    if (!keywords || !keywords.length) return text;

    const lowerKeywords = keywords.map(k => k.toLowerCase());

    const parts = text.split(
        new RegExp(`(${keywords.map(escapeRegExp).join('|')})`, 'gi')
    );

    return parts.map((part, index) => {
        const isMatch = lowerKeywords.some(kw =>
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

const stripHtml = (html: string): string =>
    html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();

const extractSnippet = (
    rawText: string,
    keywords?: string[]
): string | null => {
    if (!keywords || !keywords.length) return null;

    const text = stripHtml(rawText);
    const lower = text.toLowerCase();
    const lowerKeywords = keywords.map(k => k.toLowerCase());

    let bestIndex = -1;
    let bestKeyword = '';

    for (const kw of lowerKeywords) {
        const idx = lower.indexOf(kw);
        if (idx !== -1 && (bestIndex === -1 || idx < bestIndex)) {
            bestIndex = idx;
            bestKeyword = kw;
        }
    }

    if (bestIndex === -1) return null;

    const radius = 80;
    let start = Math.max(0, bestIndex - radius);
    let end = Math.min(text.length, bestIndex + bestKeyword.length + radius);

    const before = text.lastIndexOf('.', bestIndex);
    const after = text.indexOf('.', bestIndex + bestKeyword.length);

    if (before !== -1 && before > start) start = before + 1;
    if (after !== -1 && after < end) end = after + 1;

    let snippet = text.slice(start, end).trim();
    if (start > 0) snippet = '… ' + snippet;
    if (end < text.length) snippet = snippet + ' …';

    return snippet;
};

const formatCommaList = (
    value?: string | string[]
): string | undefined => {
    if (!value) return undefined;

    const items = Array.isArray(value)
        ? value
        : value
            .split(',')
            .map(v => v.trim())
            .filter(Boolean);

    return items.length ? items.join(', ') : undefined;
};

// --- Component ------------------------------------------------------------

interface NewsCardProps {
    article: Article;
    sourceInfo: any;
    highlightKeyword?: string | string[];
    variant?: 'compact' | 'standard';
    onNavigate?: () => void;
}

const NewsCard: React.FC<NewsCardProps> = ({
                                               article,
                                               sourceInfo,
                                               highlightKeyword,
                                               variant = 'standard',
                                               onNavigate,
                                           }) => {
    const [imgError, setImgError] = React.useState(false);

    const isArabic = sourceInfo?.lang === LANGUAGE.Arabic;
    const relativeLocale = mapLanguageToLocale(sourceInfo?.lang);
    const relativeTime = getRelativeTime(article.dateReceived, relativeLocale) ?? '';

    const sourceColor = sourceInfo?.color || '#3366CC';
    const cardAccentStyle =
        variant === 'standard'
            ? {
                borderTop: `3px solid ${sourceColor}`,
                boxShadow: `0 10px 30px ${hexToRgba(sourceColor, 0.18)}`,
            }
            : undefined;

    const keywords = normalizeKeywords(highlightKeyword);

    const sectionLabel = formatCommaList((article as any).section);
    const authorLabel = formatCommaList((article as any).author);

    const snippetSource =
        (article as any).trailText || (article as any).text || '';
    const rawSnippet =
        keywords && snippetSource
            ? extractSnippet(snippetSource, keywords)
            : null;

    const handleImageError = () => {
        setImgError(true);
    };

    const baseCardClasses =
        'news-card group relative flex flex-col overflow-hidden rounded-2xl bg-white/95 dark:bg-slate-950/95 backdrop-blur-sm border border-slate-200/70 dark:border-slate-800 shadow-sm transition-all duration-300 cursor-pointer';
    const variantClasses =
        variant === 'standard'
            ? 'hover:-translate-y-1 hover:shadow-xl'
            : 'hover:shadow-md';

    const rtlClasses = isArabic ? 'font-arabic text-right' : '';

    const imageContent = (
        <>
            {article.thumbnail && !imgError ? (
                <div className="aspect-video overflow-hidden bg-slate-100 dark:bg-slate-900">
                    <img
                        src={article.thumbnail}
                        alt={article.title}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                        loading="lazy"
                        onError={handleImageError}
                    />
                </div>
            ) : (
                <div className="aspect-video flex items-center justify-center bg-slate-100 dark:bg-slate-900">
                    <ImageOff className="h-8 w-8 text-slate-400 dark:text-slate-600"/>
                </div>
            )}

            <Link
                to={`/source/${article.source}`}
                onClick={(e) => e.stopPropagation()}
                className={`absolute bottom-3 ${isArabic ? 'right-3' : 'left-3'
                } z-10 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-2.5 py-1 text-xs font-medium text-slate-800 shadow-sm ring-1 ring-slate-200/80 hover:bg-white hover:shadow-md dark:bg-slate-900/95 dark:text-slate-100 dark:ring-slate-700/80 dark:hover:bg-slate-900 transition-all hover:scale-105`}
                style={{borderLeft: `4px solid ${sourceColor}`}}
                title={sourceInfo?.name || article.source}
            >
                {sourceInfo?.icon ? (
                    <img
                        src={sourceInfo.icon}
                        alt={sourceInfo.name}
                        className="h-4 w-4 shrink-0 object-contain"
                    />
                ) : null}
                <span className="truncate">
                    {sourceInfo?.name || article.source}
                </span>
            </Link>
        </>
    );

    // ---------- STANDARD VARIANT ----------
    const standardContent = (
        <>
            <div className="relative">{imageContent}</div>

            <div className="flex flex-1 flex-col p-4 sm:p-5">
                <h3 className="text-base font-semibold leading-snug text-slate-900 dark:text-slate-50 sm:text-lg">
                    <Link
                        to={`/article/${article.source}/${article.id}`}
                        onClick={() => onNavigate?.()}
                        className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                    >
                        <span className="absolute inset-0" aria-hidden="true" />
                        {keywords
                            ? highlightText(article.title, keywords)
                            : article.title}
                    </Link>
                </h3>

                <div className="mt-2 flex flex-1 flex-col gap-2 sm:mt-3">
                    {rawSnippet && (
                        <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300 sm:text-[15px] line-clamp-3">
                            {highlightText(rawSnippet, keywords)}
                        </p>
                    )}

                    <div
                        className="mt-auto flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 sm:text-[13px]">
                        <div className="flex flex-wrap items-center gap-2">
                            {sectionLabel && (
                                <span
                                    className="inline-flex items-center rounded-full bg-slate-100/90 px-2 py-0.5 text-[11px] font-medium text-slate-800 dark:bg-slate-800/80 dark:text-slate-100">
                                    {sectionLabel}
                                </span>
                            )}
                            {authorLabel && (
                                <span className="inline-flex items-center gap-1 text-xs sm:text-[13px]">
                                    <span className="opacity-70">By</span>
                                    <span className="font-medium text-slate-800 dark:text-slate-100">
                                        {authorLabel}
                                    </span>
                                </span>
                            )}
                        </div>

                        <span className="text-[11px] tabular-nums text-slate-400 dark:text-slate-500 sm:text-xs">
                            {relativeTime}
                        </span>
                    </div>
                </div>
            </div>
        </>
    );

    // ---------- COMPACT VARIANT ----------
    const compactContent = (
        <div className="flex gap-3 sm:gap-4">
            <div className="relative w-24 shrink-0 overflow-hidden rounded-xl bg-slate-100 dark:bg-slate-900 sm:w-32">
                {article.thumbnail && !imgError ? (
                    <img
                        src={article.thumbnail}
                        alt={article.title}
                        className="h-24 w-full object-cover sm:h-32 transition-transform duration-500 group-hover:scale-105"
                        loading="lazy"
                        onError={handleImageError}
                    />
                ) : (
                    <div className="flex h-24 w-full items-center justify-center sm:h-32">
                        <ImageOff className="h-6 w-6 text-slate-400 dark:text-slate-600"/>
                    </div>
                )}
            </div>

            <div className="flex min-w-0 flex-1 flex-col py-2 pr-2 sm:py-2.5 sm:pr-3">
                <h3 className="line-clamp-2 text-sm font-semibold leading-snug text-slate-900 dark:text-slate-50 sm:text-[15px]">
                    <Link
                        to={`/article/${article.source}/${article.id}`}
                        onClick={() => onNavigate?.()}
                        className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                    >
                        <span className="absolute inset-0" aria-hidden="true" />
                        {keywords
                            ? highlightText(article.title, keywords)
                            : article.title}
                    </Link>
                </h3>

                {rawSnippet && (
                    <p className="mt-1 line-clamp-2 text-xs text-slate-700 dark:text-slate-300 sm:text-[13px]">
                        {highlightText(rawSnippet, keywords)}
                    </p>
                )}

                <div
                    className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400 sm:text-xs">
                    <div className="flex flex-wrap items-center gap-2">
                        <Link
                            to={`/source/${article.source}`}
                            onClick={(e) => e.stopPropagation()}
                            className="relative z-10 inline-flex items-center gap-1.5 hover:underline"
                            title={sourceInfo?.name || article.source}
                        >
                            {sourceInfo?.icon ? (
                                <img
                                    src={sourceInfo.icon}
                                    alt={sourceInfo.name}
                                    className="h-4 w-4 object-contain"
                                />
                            ) : null}
                            <span className="max-w-[120px] truncate sm:max-w-[180px]">
                                {sourceInfo?.name || article.source}
                            </span>
                        </Link>
                        {sectionLabel && (
                            <span
                                className="inline-flex items-center rounded-full bg-slate-100/90 px-1.5 py-0.5 text-[10px] font-medium text-slate-800 dark:bg-slate-800/80 dark:text-slate-100">
                                {sectionLabel}
                            </span>
                        )}
                        {authorLabel && (
                            <span className="hidden items-center gap-1 sm:inline-flex">
                                <span className="opacity-70">·</span>
                                <span className="truncate max-w-[140px]">{authorLabel}</span>
                            </span>
                        )}
                    </div>
                    <span className="tabular-nums text-slate-400 dark:text-slate-500">
                        {relativeTime}
                    </span>
                </div>
            </div>
        </div>
    );

    const hoverLabelMarginClass = isArabic
        ? 'sm:group-hover/ext:mr-1.5'
        : 'sm:group-hover/ext:ml-1.5';

    return (
        <div
            dir={isArabic ? 'rtl' : 'ltr'}
            className={`${baseCardClasses} ${variantClasses} ${rtlClasses}`}
            style={cardAccentStyle}
        >
            <div className="flex h-full flex-1 flex-col">
                {variant === 'compact' ? compactContent : standardContent}
            </div>

            {/* External link button with hover text */}
            <a
                href={article.url}
                target="_blank"
                rel="noopener noreferrer"
                referrerPolicy="no-referrer"
                onClick={e => e.stopPropagation()}
                className={`group/ext absolute top-3 ${isArabic ? 'left-3' : 'right-3'
                } z-10 inline-flex items-center rounded-full border border-slate-200/80 bg-white/95 px-2.5 py-1.5 text-xs font-medium text-slate-800 shadow-sm transition-colors hover:bg-slate-50 dark:border-slate-700/80 dark:bg-slate-900/95 dark:text-slate-100 dark:hover:bg-slate-800`}
            >
                <ExternalLink className="h-3.5 w-3.5 shrink-0"/>
                <span
                    className={`
            hidden
            sm:inline-block
            sm:max-w-0
            sm:overflow-hidden
            sm:whitespace-nowrap
            sm:transition-all
            sm:duration-200
            sm:group-hover/ext:max-w-[200px]
            ${hoverLabelMarginClass}
          `}
                >
                    Visit Original Source
                </span>
                <span className="sm:hidden ml-1">Open</span>
            </a>
        </div>
    );
};

export default NewsCard;
