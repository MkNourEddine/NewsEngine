import React, {useMemo, useRef, useState} from 'react';
import {Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle} from "@/components/ui/card";
import {Switch} from "@/components/ui/switch";
import {Label} from "@/components/ui/label";
import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";
import {Search, Bell, BellOff, CheckCheck, X} from "lucide-react";
import {t, currentLangMeta, isRTL} from "@/i18n";
import {LANGUAGE, LANG_CODE} from "@/constants/dbSchema";
import {getSettingsSourceLanguage, setSettingsSourceLanguage} from "@/lib/storage/preferences";

const hasArabicText = (text?: string): boolean => {
    return !!text && /[\u0600-\u06FF]/.test(text);
};

interface Source {
    id: string;
    name: string;
    icon: string;
    color: string;
    lang: string;
    url: string;
    host: string;
    priority: number;
    pushNotification?: boolean;
}

const isArabicSource = (source: Source): boolean => {
    return (
        source.lang === LANGUAGE.Arabic ||
        source.lang === LANG_CODE.Arabic ||
        source.lang === 'العربية' ||
        source.lang?.toLowerCase() === 'arabic' ||
        hasArabicText(source.name)
    );
};

interface SourcesGridProps {
    sources: Record<string, Source>;
    userSources: Record<string, any>;
    onToggleSource: (sourceId: string, enabled: boolean) => void;
    onToggleNotification: (sourceId: string, enabled: boolean) => void;
    onSelectAll?: (sourceIds: string[]) => void;
    onDeselectAll?: (sourceIds: string[]) => void;
    isSaving?: boolean;
}

const SourcesGrid: React.FC<SourcesGridProps> = ({
                                                     sources,
                                                     userSources,
                                                     onToggleSource,
                                                     onToggleNotification,
                                                     onSelectAll,
                                                     onDeselectAll,
                                                     isSaving = false,
                                                 }) => {
    const [searchTerm, setSearchTerm] = useState('');
    const [languageFilter, setLanguageFilter] = useState<string | null>(() => {
        const saved = getSettingsSourceLanguage();
        if (saved !== undefined) {
            return saved;
        }
        const hasCurrentLang = Object.values(sources).some(source => source.lang === currentLangMeta.name);
        return hasCurrentLang ? currentLangMeta.name : null;
    });
    const hasInitializedFilter = useRef(false);

    React.useEffect(() => {
        if (!hasInitializedFilter.current && Object.keys(sources).length > 0) {
            const saved = getSettingsSourceLanguage();
            if (saved !== undefined) {
                if (saved === null || Object.values(sources).some(source => source.lang === saved)) {
                    setLanguageFilter(saved);
                    hasInitializedFilter.current = true;
                    return;
                }
            }

            const hasCurrentLang = Object.values(sources).some(source => source.lang === currentLangMeta.name);
            if (hasCurrentLang) {
                setLanguageFilter(currentLangMeta.name);
                setSettingsSourceLanguage(currentLangMeta.name);
            }
            hasInitializedFilter.current = true;
        }
    }, [sources]);

    const handleLanguageChange = (lang: string | null) => {
        setLanguageFilter(lang);
        setSettingsSourceLanguage(lang);
    };

    // Get unique languages
    const languages = Array.from(new Set(Object.values(sources).map(source => source.lang)));

    // One-time initial order (computed on first render only)
    const initialOrderRef = useRef<string[] | null>(null);

    // Helper to keep the original order; new/late sources go to the end
    const orderIndex = (id: string) => {
        const idx = initialOrderRef.current?.indexOf(id) ?? -1;
        return idx === -1 ? Number.MAX_SAFE_INTEGER : idx;
    };

    if (!initialOrderRef.current && Object.keys(sources).length) {
        initialOrderRef.current = Object.values(sources)
            .sort((a, b) => {
                const aActive = userSources[a.id] !== undefined;
                const bActive = userSources[b.id] !== undefined;
                if (aActive !== bActive) return bActive ? 1 : -1;
                if (a.priority !== b.priority) return b.priority - a.priority;
                return a.name.localeCompare(b.name);
            })
            .map(s => s.id);
    }

    const filteredSources = useMemo(() => {
        return Object.values(sources)
            .filter(source => {
                const matchesSearch =
                    searchTerm === '' ||
                    source.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                    source.lang.toLowerCase().includes(searchTerm.toLowerCase());

                const matchesLanguage = languageFilter === null || source.lang === languageFilter;
                return matchesSearch && matchesLanguage;
            })
            // stable: keeps the first-load order
            .sort((a, b) => orderIndex(a.id) - orderIndex(b.id));
        // Intentionally NOT depending on userSources so toggling doesn't reshuffle
    }, [sources, searchTerm, languageFilter]);

    const filteredSourceIds = useMemo(() => filteredSources.map(s => s.id), [filteredSources]);
    const activeFilteredCount = useMemo(() => {
        return filteredSources.filter(s => userSources[s.id] !== undefined).length;
    }, [filteredSources, userSources]);

    const allFilteredActive = filteredSources.length > 0 && activeFilteredCount === filteredSources.length;
    const noneFilteredActive = activeFilteredCount === 0;

    const handleSelectAll = () => {
        if (onSelectAll) {
            onSelectAll(filteredSourceIds);
        } else {
            filteredSourceIds.forEach(id => {
                if (userSources[id] === undefined) {
                    onToggleSource(id, true);
                }
            });
        }
    };

    const handleDeselectAll = () => {
        if (onDeselectAll) {
            onDeselectAll(filteredSourceIds);
        } else {
            filteredSourceIds.forEach(id => {
                if (userSources[id] !== undefined) {
                    onToggleSource(id, false);
                }
            });
        }
    };

    const isSearchArabic = hasArabicText(searchTerm);
    const shouldSearchBeArabic = isSearchArabic || isRTL;

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                <div className="relative flex-grow">
                    <Search
                        className={`absolute ${isRTL ? 'right-3' : 'left-3'} top-1/2 transform -translate-y-1/2 text-gray-400`}
                        size={16}
                    />
                    <Input
                        placeholder={t('sources.searchPlaceholder')}
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        dir={isSearchArabic ? 'rtl' : (isRTL ? 'rtl' : 'ltr')}
                        className={`${isRTL ? 'pr-10 pl-8' : 'pl-10 pr-8'} ${
                            shouldSearchBeArabic ? 'font-arabic' : ''
                        } ${isSearchArabic ? 'text-right' : ''}`}
                    />
                    {searchTerm && (
                        <button
                            type="button"
                            onClick={() => setSearchTerm('')}
                            className={`absolute ${isRTL ? 'left-3' : 'right-3'} top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors p-0.5`}
                            title="Clear"
                        >
                            <X size={14}/>
                        </button>
                    )}
                </div>

                <div className="flex flex-wrap gap-2">
                    <Button
                        variant={languageFilter === null ? "default" : "outline"}
                        size="sm"
                        onClick={() => handleLanguageChange(null)}
                        className={`text-xs ${hasArabicText(t('common.all')) || isRTL ? 'font-arabic' : ''}`}
                        dir={hasArabicText(t('common.all')) || isRTL ? 'rtl' : 'ltr'}
                    >
                        {t('common.all')}
                    </Button>
                    {languages.map(lang => {
                        const isLangArabic = lang === LANGUAGE.Arabic || lang === 'العربية' || lang === 'ar' || hasArabicText(lang);
                        return (
                            <Button
                                key={lang}
                                variant={languageFilter === lang ? "default" : "outline"}
                                size="sm"
                                onClick={() => handleLanguageChange(lang)}
                                className={`text-xs ${isLangArabic ? 'font-arabic' : ''}`}
                                dir={isLangArabic ? 'rtl' : 'ltr'}
                            >
                                {lang}
                            </Button>
                        );
                    })}
                </div>
            </div>

            {/* Select All / Deselect Bar */}
            <div
                className="flex flex-wrap items-center justify-between gap-3 pt-1 border-b border-gray-100 dark:border-gray-800 pb-3">
                <div
                    className={`text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1.5 ${isRTL ? 'font-arabic' : ''}`}
                    dir={isRTL ? 'rtl' : 'ltr'}
                >
                    <span>
                        <strong
                            className="text-gray-700 dark:text-gray-200">{activeFilteredCount}</strong> / {filteredSources.length} {t('settings.sourcesCount')}
                    </span>
                    {languageFilter && (
                        <span
                            className={`text-[11px] px-1.5 py-0.5 rounded bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 ${
                                languageFilter === 'العربية' || hasArabicText(languageFilter) ? 'font-arabic' : ''
                            }`}
                            dir={languageFilter === 'العربية' || hasArabicText(languageFilter) ? 'rtl' : 'ltr'}
                        >
                            ({languageFilter})
                        </span>
                    )}
                </div>

                <div className="flex items-center gap-2">
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={handleSelectAll}
                        disabled={isSaving || allFilteredActive || filteredSources.length === 0}
                        className={`text-xs h-8 gap-1.5 hover:bg-blue-50 dark:hover:bg-blue-900/20 hover:text-blue-600 dark:hover:text-blue-400 transition-colors ${
                            isRTL ? 'font-arabic' : ''
                        }`}
                        dir={isRTL ? 'rtl' : 'ltr'}
                    >
                        <CheckCheck size={14} className="text-blue-600 dark:text-blue-400"/>
                        <span>{t('settings.selectAll')}</span>
                    </Button>
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={handleDeselectAll}
                        disabled={isSaving || noneFilteredActive || filteredSources.length === 0}
                        className={`text-xs h-8 gap-1.5 text-gray-600 dark:text-gray-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors ${
                            isRTL ? 'font-arabic' : ''
                        }`}
                        dir={isRTL ? 'rtl' : 'ltr'}
                    >
                        <X size={14}/>
                        <span>{t('settings.deselectAll')}</span>
                    </Button>
                </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredSources.map(source => {
                    const isActive = userSources[source.id] !== undefined;
                    const notificationsEnabled = isActive && userSources[source.id].pushNotification;
                    const isSourceItemArabic = isArabicSource(source);
                    const isLangNameArabic = source.lang === LANGUAGE.Arabic || source.lang === 'العربية' || hasArabicText(source.lang);

                    return (
                        <Card
                            key={source.id}
                            className={`overflow-hidden transition-all ${
                                isActive
                                    ? 'border-blue-200 dark:border-blue-800 shadow-md'
                                    : 'opacity-70 hover:opacity-100'
                            }`}
                            style={{borderTop: isActive ? `3px solid ${source.color}` : undefined}}
                        >
                            <CardHeader className="p-4 pb-2 flex flex-row items-center justify-between gap-3">
                                <div className="flex items-center gap-3 min-w-0 flex-1">
                                    <div
                                        className="w-16 h-9 shrink-0 flex items-center justify-center overflow-hidden bg-gray-100 dark:bg-gray-700 rounded">
                                        {source.icon ? (
                                            <img
                                                src={source.icon}
                                                alt={source.name}
                                                className="w-full h-full object-contain"
                                            />
                                        ) : (
                                            <div
                                                className="w-full h-full flex items-center justify-center"
                                                style={{backgroundColor: source.color}}
                                            >
                                                <span
                                                    className={`text-white font-bold ${isSourceItemArabic ? 'font-arabic' : ''}`}>
                                                    {source.name.charAt(0)}
                                                </span>
                                            </div>
                                        )}
                                    </div>
                                    <div
                                        className={`min-w-0 flex-1 ${isSourceItemArabic ? 'text-right' : 'text-left'}`}
                                        dir={isSourceItemArabic ? 'rtl' : 'ltr'}
                                    >
                                        <CardTitle
                                            className={`text-base truncate ${isSourceItemArabic ? 'font-arabic' : ''}`}>
                                            {source.name}
                                        </CardTitle>
                                        <CardDescription
                                            className={`text-xs ${isLangNameArabic ? 'font-arabic' : ''}`}
                                            dir={isLangNameArabic ? 'rtl' : 'ltr'}
                                        >
                                            {source.lang}
                                        </CardDescription>
                                    </div>
                                </div>

                                <Switch
                                    checked={isActive}
                                    onCheckedChange={(checked) => onToggleSource(source.id, checked)}
                                    className="shrink-0"
                                />
                            </CardHeader>

                            <CardContent className="p-4 pt-2">
                                <a
                                    href={source.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    referrerPolicy="no-referrer"
                                    className="text-xs text-blue-600 dark:text-blue-400 hover:underline"
                                >
                                    {source.host}
                                </a>
                            </CardContent>

                            {isActive && (
                                <CardFooter className="p-4 pt-0 flex justify-between items-center">
                                    <div className="flex items-center">
                                        <Label
                                            htmlFor={`notifications-${source.id}`}
                                            className={`text-xs text-gray-600 dark:text-gray-400 cursor-pointer ${isRTL ? 'font-arabic' : ''}`}
                                        >
                                            {t('sources.notifications')}
                                        </Label>
                                    </div>
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        onClick={() => onToggleNotification(source.id, !notificationsEnabled)}
                                        className={notificationsEnabled ? 'text-blue-600' : 'text-gray-400'}
                                    >
                                        {notificationsEnabled ? <Bell size={16}/> : <BellOff size={16}/>}
                                    </Button>
                                </CardFooter>
                            )}
                        </Card>
                    );
                })}
            </div>

            {filteredSources.length === 0 && (
                <div className="text-center py-8">
                    <p className={`text-gray-500 dark:text-gray-400 ${isRTL ? 'font-arabic' : ''}`}>
                        {t('sources.noMatch')}
                    </p>
                </div>
            )}
        </div>
    );
};

export default SourcesGrid;
