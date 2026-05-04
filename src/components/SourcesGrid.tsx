import React, {useMemo, useRef, useState} from 'react';
import {Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle} from "@/components/ui/card";
import {Switch} from "@/components/ui/switch";
import {Label} from "@/components/ui/label";
import {Button} from "@/components/ui/button";
import {Input} from "@/components/ui/input";
import {Search, Bell, BellOff} from "lucide-react";
import {t, currentLangMeta} from "@/i18n";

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

interface SourcesGridProps {
    sources: Record<string, Source>;
    userSources: Record<string, any>;
    onToggleSource: (sourceId: string, enabled: boolean) => void;
    onToggleNotification: (sourceId: string, enabled: boolean) => void;
}

const SourcesGrid: React.FC<SourcesGridProps> = ({
                                                     sources,
                                                     userSources,
                                                     onToggleSource,
                                                     onToggleNotification
                                                 }) => {
    const [searchTerm, setSearchTerm] = useState('');
    const [languageFilter, setLanguageFilter] = useState<string | null>(null);
    const hasInitializedFilter = useRef(false);

    React.useEffect(() => {
        if (!hasInitializedFilter.current && Object.keys(sources).length > 0) {
            const hasCurrentLang = Object.values(sources).some(source => source.lang === currentLangMeta.name);
            if (hasCurrentLang) {
                setLanguageFilter(currentLangMeta.name);
            }
            hasInitializedFilter.current = true;
        }
    }, [sources]);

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

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                <div className="relative flex-grow">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={16}/>
                    <Input
                        placeholder={t('sources.searchPlaceholder')}
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="pl-10"
                    />
                </div>

                <div className="flex flex-wrap gap-2">
                    <Button
                        variant={languageFilter === null ? "default" : "outline"}
                        size="sm"
                        onClick={() => setLanguageFilter(null)}
                        className="text-xs"
                    >
                        {t('common.all')}
                    </Button>
                    {languages.map(lang => (
                        <Button
                            key={lang}
                            variant={languageFilter === lang ? "default" : "outline"}
                            size="sm"
                            onClick={() => setLanguageFilter(lang)}
                            className="text-xs"
                        >
                            {lang}
                        </Button>
                    ))}
                </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredSources.map(source => {
                    const isActive = userSources[source.id] !== undefined;
                    const notificationsEnabled = isActive && userSources[source.id].pushNotification;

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
                            <CardHeader className="p-4 pb-2 flex flex-row items-center justify-between">
                                <div className="flex items-center space-x-3">
                                    <div
                                        className="w-16 h-9 flex items-center justify-center overflow-hidden bg-gray-100 dark:bg-gray-700 rounded">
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
                                                <span className="text-white font-bold">{source.name.charAt(0)}</span>
                                            </div>
                                        )}
                                    </div>
                                    <div>
                                        <CardTitle className="text-base">{source.name}</CardTitle>
                                        <CardDescription className="text-xs">{source.lang}</CardDescription>
                                    </div>
                                </div>

                                <Switch
                                    checked={isActive}
                                    onCheckedChange={(checked) => onToggleSource(source.id, checked)}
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
                                            className="text-xs text-gray-600 dark:text-gray-400 cursor-pointer"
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
                    <p className="text-gray-500 dark:text-gray-400">{t('sources.noMatch')}</p>
                </div>
            )}
        </div>
    );
};

export default SourcesGrid;
