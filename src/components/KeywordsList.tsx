import React, {useState, useMemo} from 'react';
import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";
import {Bell, BellOff, Trash2, Search, X} from "lucide-react";
import {t, isRTL} from "@/i18n";

const hasArabicText = (text?: string): boolean => {
    return !!text && /[\u0600-\u06FF]/.test(text);
};

interface Keyword {
    id: string;
    keyword: string;
    pushNotification: boolean;
}

interface KeywordsListProps {
    keywords: Record<string, Keyword>;
    onDeleteKeyword: (keywordId: string) => void;
    onToggleNotification: (keywordId: string, enabled: boolean) => void;
}

const KeywordsList: React.FC<KeywordsListProps> = ({
                                                       keywords,
                                                       onDeleteKeyword,
                                                       onToggleNotification
                                                   }) => {
    const [searchQuery, setSearchQuery] = useState('');

    const keywordsList = useMemo(() => {
        return Object.entries(keywords).map(([id, data]) => ({
            id,
            ...data
        }));
    }, [keywords]);

    const isSearchArabic = hasArabicText(searchQuery);
    const shouldSearchBeArabic = isSearchArabic || isRTL;

    const filteredKeywords = useMemo(() => {
        if (!searchQuery.trim()) return keywordsList;
        const q = searchQuery.toLowerCase().trim();
        return keywordsList.filter(k => k.keyword.toLowerCase().includes(q));
    }, [keywordsList, searchQuery]);

    if (keywordsList.length === 0) {
        return (
            <div
                className={`bg-white dark:bg-gray-800 rounded-lg shadow p-6 text-center ${isRTL ? 'font-arabic' : ''}`}>
                <p className="text-gray-500 dark:text-gray-400 mb-2">{t('keyword.noKeywords')}</p>
                <p className="text-sm text-gray-400 dark:text-gray-500">
                    {t('keyword.noKeywordsDesc')}
                </p>
            </div>
        );
    }

    return (
        <div className="space-y-3">
            {/* Keyword Search Input */}
            <div className="relative">
                <Search
                    className={`absolute ${isRTL ? 'right-3' : 'left-3'} top-1/2 transform -translate-y-1/2 text-gray-400`}
                    size={16}
                />
                <Input
                    placeholder={t('keyword.searchPlaceholder')}
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    dir={isSearchArabic ? 'rtl' : (isRTL ? 'rtl' : 'ltr')}
                    className={`${isRTL ? 'pr-10 pl-8' : 'pl-10 pr-8'} ${
                        shouldSearchBeArabic ? 'font-arabic' : ''
                    } ${isSearchArabic ? 'text-right' : ''}`}
                />
                {searchQuery && (
                    <button
                        type="button"
                        onClick={() => setSearchQuery('')}
                        className={`absolute ${isRTL ? 'left-3' : 'right-3'} top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors p-0.5`}
                        title="Clear"
                    >
                        <X size={14}/>
                    </button>
                )}
            </div>

            {/* Keywords list */}
            {filteredKeywords.map((keyword) => {
                const isItemArabic = hasArabicText(keyword.keyword);
                return (
                    <div
                        key={keyword.id}
                        className="flex items-center justify-between bg-white dark:bg-gray-800 p-3 rounded-lg shadow gap-3"
                    >
                        <div
                            className={`font-medium truncate flex-1 ${
                                isItemArabic || isRTL ? 'font-arabic' : ''
                            } ${isItemArabic ? 'text-right' : ''}`}
                            dir={isItemArabic ? 'rtl' : 'ltr'}
                        >
                            {keyword.keyword}
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                            <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => onToggleNotification(keyword.id, !keyword.pushNotification)}
                                className={keyword.pushNotification ? 'text-blue-600' : 'text-gray-400'}
                            >
                                {keyword.pushNotification ? <Bell size={16}/> : <BellOff size={16}/>}
                            </Button>

                            <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => onDeleteKeyword(keyword.id)}
                                className="text-red-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20"
                            >
                                <Trash2 size={16}/>
                            </Button>
                        </div>
                    </div>
                );
            })}

            {filteredKeywords.length === 0 && (
                <div
                    className={`p-4 text-center text-sm text-gray-500 dark:text-gray-400 ${isRTL ? 'font-arabic' : ''}`}>
                    {t('keyword.noMatch')}
                </div>
            )}
        </div>
    );
};

export default KeywordsList;
