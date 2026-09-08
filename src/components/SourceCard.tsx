import React, {useState} from "react";
import type Source from "@/types/Source";
import {getSourceCardTheme} from "@/lib/utils";
import {ExternalLink, Check, Globe, X as XIcon} from "lucide-react";
import {t} from "@/i18n";
import {useAuth} from "@/contexts/AuthContext";
import {LANGUAGE, LANG_CODE} from "@/constants/dbSchema";

interface SourceCardProps {
    source: Source;
    isSelected: boolean;
    onSelect: (sourceId: string) => void;
    compact?: boolean;
    /** Render as a horizontal chip (for SourceBar) */
    chip?: boolean;
    /** Called when the dismiss "×" is clicked on an active chip */
    onDismiss?: () => void;
}

const SourceCard: React.FC<SourceCardProps> = ({
    source,
    isSelected,
    onSelect,
    compact = false,
    chip = false,
    onDismiss,
}) => {
    const {preferences} = useAuth();
    const isDark = Boolean(preferences.darkMode);
    const [imgError, setImgError] = useState(false);

    const theme = getSourceCardTheme(source.color, isDark);

    const handleWebsiteClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
        // Prevent selecting the source when clicking the official website link
        e.stopPropagation();
    };

    // ── Chip variant ──────────────────────────────────────────────────
    if (chip) {
        const isArabic =
            source.lang === LANGUAGE.Arabic ||
            source.lang === LANG_CODE.Arabic ||
            /[\u0600-\u06FF]/.test(source.name);

        const chipClasses = [
            "source-chip",
            isArabic && "source-chip--arabic font-arabic",
            isSelected && "source-chip--active",
            isSelected && source.color && "source-chip--branded",
        ]
            .filter(Boolean)
            .join(" ");

        const chipStyle: React.CSSProperties = isSelected && source.color
            ? {
                backgroundColor: theme.brandColor,
                borderColor: theme.brandColor,
                boxShadow: `0 4px 16px ${theme.brandColor}50`,
            }
            : {};

        return (
            <button
                type="button"
                data-source-id={source.id}
                onClick={() => onSelect(source.id)}
                className={chipClasses}
                style={chipStyle}
                title={source.name}
                dir={isArabic ? "rtl" : "ltr"}
            >
                {/* Logo */}
                {source.icon && !imgError ? (
                    <img
                        src={source.icon}
                        alt=""
                        className="source-chip-logo"
                        loading="lazy"
                        onError={() => setImgError(true)}
                    />
                ) : (
                    <span
                        className="source-chip-initial"
                        style={{
                            backgroundColor: isSelected ? "rgba(255,255,255,0.2)" : theme.brandColor,
                            color: isSelected ? "#fff" : theme.contrastText,
                        }}
                    >
                        {source.name.charAt(0).toUpperCase()}
                    </span>
                )}

                {/* Name */}
                <span className={isArabic ? "source-chip-name source-chip-name--arabic" : "source-chip-name"}>
                    {source.name}
                </span>

                {/* Dismiss × on active chip */}
                {isSelected && onDismiss && (
                    <span
                        role="button"
                        tabIndex={0}
                        className="source-chip-dismiss"
                        onClick={(e) => {
                            e.stopPropagation();
                            onDismiss();
                        }}
                        onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                                e.preventDefault();
                                e.stopPropagation();
                                onDismiss();
                            }
                        }}
                        title={t("sources.clearFilter")}
                    >
                        <XIcon className="h-2.5 w-2.5" />
                    </span>
                )}
            </button>
        );
    }

    // ── Compact variant (icon only) ───────────────────────────────────
    if (compact) {
        return (
            <button
                type="button"
                onClick={() => onSelect(source.id)}
                title={`${source.name} - ${t("sources.officialWebsite")}`}
                className={`group relative flex items-center justify-center rounded-xl p-2 transition-all duration-200 outline-none focus-visible:ring-2 focus-visible:ring-offset-2 ${
                    isSelected
                        ? "shadow-md scale-105"
                        : "hover:scale-105 hover:shadow-sm opacity-85 hover:opacity-100"
                }`}
                style={{
                    backgroundColor: isSelected ? theme.activeBgTint : "transparent",
                    border: isSelected
                        ? `2px solid ${theme.activeBorderColor}`
                        : `1px solid ${theme.borderColor}`,
                    boxShadow: isSelected ? theme.glowShadow : undefined,
                }}
            >
                {/* Logo or Initial */}
                <div
                    className="relative flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-white/90 dark:bg-slate-800/90 shadow-inner"
                    style={{
                        border: `1.5px solid ${theme.brandColor}`,
                    }}
                >
                    {source.icon && !imgError ? (
                        <img
                            src={source.icon}
                            alt={source.name}
                            className="h-full w-full object-contain p-1 transition-transform duration-200 group-hover:scale-110"
                            loading="lazy"
                            onError={() => setImgError(true)}
                        />
                    ) : (
                        <div
                            className="flex h-full w-full items-center justify-center font-bold text-xs"
                            style={{
                                backgroundColor: theme.brandColor,
                                color: theme.contrastText,
                            }}
                        >
                            {source.name.charAt(0).toUpperCase()}
                        </div>
                    )}
                </div>

                {/* Active Indicator Dot */}
                {isSelected && (
                    <span
                        className="absolute -top-1 -right-1 flex h-3.5 w-3.5 items-center justify-center rounded-full text-[9px] font-bold shadow"
                        style={{
                            backgroundColor: theme.brandColor,
                            color: theme.contrastText,
                        }}
                    >
                        ✓
                    </span>
                )}
            </button>
        );
    }

    // ── Full card variant ─────────────────────────────────────────────
    return (
        <div
            role="button"
            tabIndex={0}
            onClick={() => onSelect(source.id)}
            onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onSelect(source.id);
                }
            }}
            className={`group relative flex flex-col rounded-2xl p-3.5 transition-all duration-200 cursor-pointer select-none text-left outline-none focus-visible:ring-2 focus-visible:ring-offset-2 ${
                isSelected
                    ? "shadow-md -translate-y-0.5"
                    : "hover:-translate-y-0.5 hover:shadow-md bg-white/70 dark:bg-slate-900/60"
            }`}
            style={{
                backgroundColor: isSelected
                    ? theme.activeBgTint
                    : isDark
                    ? "rgba(15, 23, 42, 0.6)"
                    : "rgba(255, 255, 255, 0.8)",
                border: isSelected
                    ? `2px solid ${theme.activeBorderColor}`
                    : `1px solid ${theme.borderColor}`,
                boxShadow: isSelected ? theme.glowShadow : undefined,
            }}
        >
            {/* Top brand color accent bar */}
            <div
                className="absolute top-0 left-4 right-4 h-1 rounded-b-full transition-opacity duration-200"
                style={{
                    backgroundColor: theme.brandColor,
                    opacity: isSelected ? 1 : 0.6,
                }}
            />

            <div className="flex items-start justify-between gap-3 mt-1">
                {/* Logo and Name */}
                <div className="flex items-center gap-3 min-w-0 flex-1">
                    <div
                        className="relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white dark:bg-slate-800 shadow-sm transition-transform duration-200 group-hover:scale-105"
                        style={{
                            border: `2px solid ${theme.brandColor}`,
                        }}
                    >
                        {source.icon && !imgError ? (
                            <img
                                src={source.icon}
                                alt={source.name}
                                className="h-full w-full object-contain p-1"
                                loading="lazy"
                                onError={() => setImgError(true)}
                            />
                        ) : (
                            <div
                                className="flex h-full w-full items-center justify-center font-bold text-sm"
                                style={{
                                    backgroundColor: theme.brandColor,
                                    color: theme.contrastText,
                                }}
                            >
                                {source.name.charAt(0).toUpperCase()}
                            </div>
                        )}
                    </div>

                    <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                            <h4 className="text-sm font-semibold truncate text-slate-900 dark:text-slate-100 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                                {source.name}
                            </h4>
                        </div>
                        {source.lang && (
                            <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                                {source.lang}
                            </span>
                        )}
                    </div>
                </div>

                {/* Selected Checkmark Badge */}
                {isSelected && (
                    <span
                        className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full shadow-sm animate-in zoom-in-75 duration-200"
                        style={{
                            backgroundColor: theme.brandColor,
                            color: theme.contrastText,
                        }}
                        title={t("sources.filteredBy")}
                    >
                        <Check className="h-3.5 w-3.5 stroke-[3]" />
                    </span>
                )}
            </div>

            {/* Official Website Link Footer */}
            {source.url && (
                <div className="mt-3 pt-2.5 border-t border-slate-200/60 dark:border-slate-800/60 flex items-center justify-between">
                    <a
                        href={source.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        referrerPolicy="no-referrer"
                        onClick={handleWebsiteClick}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:underline hover:opacity-100 opacity-85 transition-all max-w-full truncate"
                        title={`${t("sources.officialWebsite")}: ${source.host || source.url}`}
                    >
                        <Globe className="h-3 w-3 shrink-0 text-slate-400 dark:text-slate-500" />
                        <span className="truncate">{source.host || t("sources.visitWebsite")}</span>
                        <ExternalLink className="h-2.5 w-2.5 shrink-0 opacity-70" />
                    </a>

                    {/* Color dot indicator */}
                    <span
                        className="h-2 w-2 rounded-full shrink-0 shadow-sm ml-2"
                        style={{backgroundColor: theme.brandColor}}
                        title={`Brand: ${source.color}`}
                    />
                </div>
            )}
        </div>
    );
};

export default SourceCard;

