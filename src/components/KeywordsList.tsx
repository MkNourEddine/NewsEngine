import React from 'react';
import {Button} from "@/components/ui/button";
import {Bell, BellOff, Trash2} from "lucide-react";
import {t} from "@/i18n";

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
    const keywordsList = Object.entries(keywords).map(([id, data]) => ({
        id,
        ...data
    }));

    if (keywordsList.length === 0) {
        return (
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 text-center">
                <p className="text-gray-500 dark:text-gray-400 mb-2">{t('keyword.noKeywords')}</p>
                <p className="text-sm text-gray-400 dark:text-gray-500">
                    {t('keyword.noKeywordsDesc')}
                </p>
            </div>
        );
    }

    return (
        <div className="space-y-3">
            {keywordsList.map((keyword) => (
                <div
                    key={keyword.id}
                    className="flex items-center justify-between bg-white dark:bg-gray-800 p-3 rounded-lg shadow"
                >
                    <div className="font-medium truncate">
                        {keyword.keyword}
                    </div>

                    <div className="flex items-center gap-2">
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
            ))}
        </div>
    );
};

export default KeywordsList;
