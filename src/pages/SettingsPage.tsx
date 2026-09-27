import React, {useEffect, useState} from 'react';
import {t} from '@/i18n';
import {useAuth} from '@/contexts/AuthContext';
import Layout from '@/components/Layout';
import {Tabs, TabsContent, TabsList, TabsTrigger} from '@/components/ui/tabs';
import {Label} from '@/components/ui/label';
import {Switch} from '@/components/ui/switch';
import {Slider} from '@/components/ui/slider';
import {Select, SelectContent, SelectItem, SelectTrigger, SelectValue} from '@/components/ui/select';
import {Button} from '@/components/ui/button';
import {Alert, AlertDescription, AlertTitle} from '@/components/ui/alert';
import {
    AlertTriangle,
    ExternalLink,
    Loader2,
    RefreshCw,
    Rss,
    Bell,
    SlidersHorizontal,
    User,
    Newspaper,
    Crown,
    Search,
    LayoutDashboard,
    LayoutGrid,
    List
} from 'lucide-react';
import SourcesGrid from '@/components/SourcesGrid';
import KeywordsList from '@/components/KeywordsList';
import KeywordForm from '@/components/KeywordForm';
import {useToast} from '@/hooks/use-toast';
import {Helmet} from "react-helmet-async";
import {useSources} from "@/contexts/SourcesContext";
import {
    addUserKeyword,
    deleteUserKeyword, resetUserData,
    saveUserSources,
    updateUserKeywordNotification
} from "@/lib/repos/userRepo.ts";
import SplashScreen from "@/components/SplashScreen.tsx";
import {useLocation, useSearchParams} from "react-router-dom";
import {trackEvent} from "@/lib/firebase";
import {
    type CardStyle,
    type PageLayoutKey,
    getPageCardStyle,
    setPageCardStyle,
    getSettingsTab,
    setSettingsTab,
    VALID_SETTINGS_TABS
} from "@/lib/storage/preferences";

const appUrl = import.meta.env.VITE_APP_URL;

const SettingsPage = () => {

    const {pathname} = useLocation();
    const [searchParams] = useSearchParams();
    const canonical = `${appUrl}${pathname}`;

    const {user, userData, customerData, isLoading, preferences, updatePreferences} = useAuth();
    const {sources, isLoading: isLoadingSources} = useSources();
    const [error, setError] = useState<string | null>(null);
    const [isSaving, setIsSaving] = useState(false);
    const [isResetting, setIsResetting] = useState(false);

    const [activeTab, setActiveTab] = useState<string>(() => {
        const tabParam = searchParams.get('tab');
        if (tabParam && (VALID_SETTINGS_TABS as readonly string[]).includes(tabParam)) {
            return tabParam;
        }
        return getSettingsTab();
    });

    useEffect(() => {
        const tabParam = searchParams.get('tab');
        if (tabParam && (VALID_SETTINGS_TABS as readonly string[]).includes(tabParam)) {
            setActiveTab(tabParam);
            setSettingsTab(tabParam);
        }
    }, [searchParams]);

    const handleTabChange = (value: string) => {
        setActiveTab(value);
        setSettingsTab(value);
    };

    const {toast} = useToast();

    // Toggle source active state
    const handleToggleSource = async (sourceId: string, enabled: boolean) => {
        if (!user || !userData) return;

        try {
            setIsSaving(true);
            const updatedSources = {...userData.sources};

            if (enabled) {
                // Add source to user's sources using ONLY the ID and notification preference
                updatedSources[sourceId] = {
                    id: sourceId,
                    pushNotification: true
                };
            } else {
                // Remove source from user's sources
                delete updatedSources[sourceId];
            }

            await saveUserSources(user.uid, updatedSources);
            trackEvent(`source_toggled_${enabled ? 'on' : 'off'}`);

            const sourceName = sources[sourceId]?.name || sourceId;
            toast({
                title: enabled ? t('settings.sourceAdded') : t('settings.sourceRemoved'),
                description: enabled ? `${sourceName} ${t('settings.sourceAddedDesc')}` : `${sourceName} ${t('settings.sourceRemovedDesc')}`
            });
        } catch (error) {
            console.error('Error updating source:', error);
            toast({
                title: t('settings.error'),
                description: t('settings.errorUpdatingSource'),
                variant: "destructive"
            });
        } finally {
            setIsSaving(false);
        }
    };

    // Toggle notifications for a source
    const handleToggleSourceNotification = async (sourceId: string, enabled: boolean) => {
        if (!user || !userData?.sources) return;

        try {
            setIsSaving(true);
            const updatedSources = {...userData.sources};

            if (updatedSources[sourceId]) {
                updatedSources[sourceId] = {
                    id: sourceId,
                    pushNotification: enabled
                };
            }

            await saveUserSources(user.uid, updatedSources);

            const sourceName = sources[sourceId]?.name || sourceId;
            toast({
                title: t('settings.notificationsUpdated'),
                description: enabled ? `${t('settings.notificationsEnabled')}${sourceName}` : `${t('settings.notificationsDisabled')}${sourceName}`
            });
        } catch (error) {
            console.error('Error updating source notifications:', error);
            toast({
                title: t('settings.error'),
                description: t('settings.errorUpdatingNotifications'),
                variant: "destructive"
            });
        } finally {
            setIsSaving(false);
        }
    };

    // Select all visible sources
    const handleSelectAllSources = async (sourceIds: string[]) => {
        if (!user || !userData) return;

        try {
            setIsSaving(true);
            const updatedSources = {...(userData.sources || {})};

            sourceIds.forEach(id => {
                if (!updatedSources[id]) {
                    updatedSources[id] = {
                        id,
                        pushNotification: true
                    };
                }
            });

            await saveUserSources(user.uid, updatedSources);
            trackEvent('sources_select_all');

            toast({
                title: t('settings.selectAllSuccess'),
                description: `${sourceIds.length} ${t('settings.sourcesEnabled')}`
            });
        } catch (error) {
            console.error('Error selecting all sources:', error);
            toast({
                title: t('settings.error'),
                description: t('settings.errorUpdatingSource'),
                variant: "destructive"
            });
        } finally {
            setIsSaving(false);
        }
    };

    // Deselect all visible sources
    const handleDeselectAllSources = async (sourceIds: string[]) => {
        if (!user || !userData) return;

        try {
            setIsSaving(true);
            const updatedSources = {...(userData.sources || {})};

            sourceIds.forEach(id => {
                delete updatedSources[id];
            });

            await saveUserSources(user.uid, updatedSources);
            trackEvent('sources_deselect_all');

            toast({
                title: t('settings.deselectAllSuccess'),
                description: `${sourceIds.length} ${t('settings.sourcesDisabled')}`
            });
        } catch (error) {
            console.error('Error deselecting sources:', error);
            toast({
                title: t('settings.error'),
                description: t('settings.errorUpdatingSource'),
                variant: "destructive"
            });
        } finally {
            setIsSaving(false);
        }
    };

    // Add a keyword
    const handleAddKeyword = async (keyword: string, notificationEnabled: boolean) => {
        if (!user) return;

        await addUserKeyword(user.uid, keyword, notificationEnabled);
        trackEvent('keyword_added');
    };

    // Delete a keyword
    const handleDeleteKeyword = async (keywordId: string) => {
        if (!user || !userData?.keywords) return;

        try {
            setIsSaving(true);
            const updatedKeywords = {...userData.keywords};
            delete updatedKeywords[keywordId];

            await deleteUserKeyword(user.uid, keywordId);

            toast({
                title: t('settings.keywordDeleted'),
                description: t('settings.keywordDeletedDesc')
            });
            trackEvent('keyword_deleted');
        } catch (error) {
            console.error('Error deleting keyword:', error);
            toast({
                title: t('settings.error'),
                description: t('settings.errorDeletingKeyword'),
                variant: "destructive"
            });
        } finally {
            setIsSaving(false);
        }
    };

    // Toggle notifications for a keyword
    const handleToggleKeywordNotification = async (keywordId: string, enabled: boolean) => {
        if (!user || !userData?.keywords) return;

        try {
            setIsSaving(true);
            const updatedKeywords = {...userData.keywords};

            if (updatedKeywords[keywordId]) {
                updatedKeywords[keywordId] = {
                    ...updatedKeywords[keywordId],
                    pushNotification: enabled
                };
            }

            await updateUserKeywordNotification(user.uid, keywordId, enabled);

            toast({
                title: t('settings.notificationsUpdated'),
                description: enabled ? t('settings.keywordNotificationsEnabled') : t('settings.keywordNotificationsDisabled')
            });
        } catch (error) {
            console.error('Error updating keyword notifications:', error);
            toast({
                title: t('settings.error'),
                description: t('settings.errorUpdatingNotifications'),
                variant: "destructive"
            });
        } finally {
            setIsSaving(false);
        }
    };

    const handleResetPreferences = async () => {
        if (!user) return;

        const confirmed = window.confirm(t('settings.confirmReset'));
        if (!confirmed) return;

        try {
            setIsResetting(true);
            await resetUserData(user.uid);
            toast({
                title: t('settings.preferencesReset'),
                description: t('settings.preferencesResetDesc'),
            });
        } catch (err) {
            toast({
                title: t('settings.error'),
                description: t('settings.errorResettingAccount'),
                variant: "destructive",
            });
        } finally {
            setIsResetting(false);
        }
    };

    const handleManageSubscription = () => {
        const url = import.meta.env.VITE_STRIPE_PORTAL_URL;
        if (url) window.open(url, "_blank");
    };

    if (isLoading) {
        return <SplashScreen/>;
    }

    return (
        <Layout>

            <Helmet>
                <title>{t('meta.settingsTitle')}</title>

                <link rel="canonical" href={canonical}/>
                <meta property="og:url" content={canonical}/>

                <meta property="og:title" content={t('meta.settingsTitle')}/>
                <meta name="twitter:title" content={t('meta.settingsTitle')}/>

                <meta name="description" content={t('meta.settingsDesc')}/>
                <meta property="og:description"
                      content={t('meta.settingsDesc')}/>
                <meta name="twitter:description"
                      content={t('meta.settingsDesc')}/>
            </Helmet>

            <div className="max-w-4xl mx-auto">
                <div className="flex justify-between items-center mb-6">
                    <h1 className="text-2xl font-bold">{t('settings.title')}</h1>
                    {(isLoadingSources || isSaving) && (
                        <RefreshCw className="animate-spin text-gray-400" size={20}/>
                    )}
                </div>

                {error && (
                    <Alert variant="destructive" className="mb-6">
                        <AlertTriangle className="h-4 w-4"/>
                        <AlertTitle>{t('settings.error')}</AlertTitle>
                        <AlertDescription>{error}</AlertDescription>
                    </Alert>
                )}

                <Tabs value={activeTab} onValueChange={handleTabChange} className="space-y-6">
                    <TabsList className="mb-2">
                        <TabsTrigger value="sources" className="flex items-center gap-2">
                            <Rss size={16}/>
                            {t('settings.sources')}
                        </TabsTrigger>
                        <TabsTrigger value="keywords" className="flex items-center gap-2">
                            <Bell size={16}/>
                            {t('settings.keywords')}
                        </TabsTrigger>
                        <TabsTrigger value="preferences" className="flex items-center gap-2">
                            <SlidersHorizontal size={16}/>
                            {t('settings.preferences')}
                        </TabsTrigger>
                        <TabsTrigger value="account" className="flex items-center gap-2">
                            <User size={16}/>
                            {t('settings.account')}
                        </TabsTrigger>
                    </TabsList>

                    <TabsContent value="sources">
                        <h2 className="text-xl font-semibold mb-4">{t('settings.manageSources')}</h2>
                        <p className="text-gray-600 dark:text-gray-400 mb-6">
                            {t('settings.manageSourcesDesc')}
                        </p>

                        {isLoadingSources ? (
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                                {Array.from({length: 6}).map((_, i) => (
                                    <div key={i}
                                         className="h-32 bg-gray-200 dark:bg-gray-700 rounded animate-pulse"></div>
                                ))}
                            </div>
                        ) : (
                            <SourcesGrid
                                sources={sources}
                                userSources={userData?.sources || {}}
                                onToggleSource={handleToggleSource}
                                onToggleNotification={handleToggleSourceNotification}
                                onSelectAll={handleSelectAllSources}
                                onDeselectAll={handleDeselectAllSources}
                                isSaving={isSaving}
                            />
                        )}
                    </TabsContent>

                    <TabsContent value="keywords">
                        <h2 className="text-xl font-semibold mb-4">{t('settings.keywordNotifications')}</h2>
                        <p className="text-gray-600 dark:text-gray-400 mb-6">
                            {t('settings.keywordNotificationsDesc')}
                        </p>

                        <div className="space-y-6">
                            <KeywordForm onAddKeyword={handleAddKeyword}/>

                            <div>
                                <h3 className="text-lg font-medium mb-3">{t('settings.yourKeywords')}</h3>
                                <KeywordsList
                                    keywords={userData?.keywords || {}}
                                    onDeleteKeyword={handleDeleteKeyword}
                                    onToggleNotification={handleToggleKeywordNotification}
                                />
                            </div>
                        </div>
                    </TabsContent>

                    <TabsContent value="preferences">
                        <h2 className="text-xl font-semibold mb-4">{t('settings.appearanceAndReading')}</h2>
                        <div className="space-y-6 bg-white dark:bg-gray-800 rounded-lg shadow p-6">
                            <div className="space-y-2">
                                <div className="flex items-center justify-between">
                                    <Label htmlFor="darkMode">{t('settings.darkMode')}</Label>
                                    <Switch
                                        id="darkMode"
                                        checked={preferences.darkMode}
                                        onCheckedChange={(checked) => updatePreferences({darkMode: checked})}
                                    />
                                </div>
                                <p className="text-sm text-gray-500 dark:text-gray-400">
                                    {t('settings.darkModeDesc')}
                                </p>
                            </div>

                            <div className="space-y-3">
                                <Label htmlFor="fontSize">{t('settings.fontSize')}</Label>
                                <div className="flex items-center gap-4">
                                    <span className="text-sm">A</span>
                                    <Slider
                                        id="fontSize"
                                        min={12}
                                        max={24}
                                        step={1}
                                        value={[preferences.fontSize]}
                                        onValueChange={([value]) => updatePreferences({fontSize: value})}
                                        className="flex-grow"
                                    />
                                    <span className="text-lg">A</span>
                                </div>
                                <p className="text-sm text-gray-500 dark:text-gray-400">
                                    Adjust text size for comfortable reading
                                </p>
                            </div>

                            <div className="space-y-4 pt-4 border-t border-gray-100 dark:border-gray-800">
                                <div>
                                    <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                                        {t('settings.pageLayoutTitle')}
                                    </h3>
                                    <p className="text-sm text-gray-500 dark:text-gray-400">
                                        {t('settings.pageLayoutDesc')}
                                    </p>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                    {[
                                        {
                                            key: 'index' as PageLayoutKey,
                                            label: t('settings.pageLayoutNews'),
                                            icon: <Newspaper className="h-4 w-4 text-blue-500"/>,
                                        },
                                        {
                                            key: 'live' as PageLayoutKey,
                                            label: t('settings.pageLayoutLive'),
                                            icon: <Crown className="h-4 w-4 text-yellow-500"/>,
                                        },
                                        {
                                            key: 'notifications' as PageLayoutKey,
                                            label: t('settings.pageLayoutNotifications'),
                                            icon: <Bell className="h-4 w-4 text-purple-500"/>,
                                        },
                                        {
                                            key: 'search' as PageLayoutKey,
                                            label: t('settings.pageLayoutSearch'),
                                            icon: <Search className="h-4 w-4 text-green-500"/>,
                                        },
                                    ].map((page) => {
                                        const currentStyle = getPageCardStyle(page.key, preferences);
                                        return (
                                            <div
                                                key={page.key}
                                                className="p-4 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/70 flex flex-col justify-between gap-3 shadow-sm"
                                            >
                                                <div className="flex items-center gap-2.5">
                                                    {page.icon}
                                                    <Label htmlFor={`layout-${page.key}`}
                                                           className="font-semibold text-sm cursor-pointer">
                                                        {page.label}
                                                    </Label>
                                                </div>
                                                <Select
                                                    value={currentStyle}
                                                    onValueChange={(value: CardStyle) => {
                                                        setPageCardStyle(page.key, value);
                                                        const updated = {
                                                            ...(preferences.pageLayouts || {}),
                                                            [page.key]: value,
                                                        };
                                                        if (page.key === 'index') {
                                                            updatePreferences({
                                                                cardStyle: value,
                                                                pageLayouts: updated,
                                                            });
                                                        } else {
                                                            updatePreferences({
                                                                pageLayouts: updated,
                                                            });
                                                        }
                                                        trackEvent(`change_card_style_${page.key}_${value}`);
                                                    }}
                                                >
                                                    <SelectTrigger id={`layout-${page.key}`}
                                                                   className="bg-white dark:bg-slate-950">
                                                        <SelectValue/>
                                                    </SelectTrigger>
                                                    <SelectContent>
                                                        <SelectItem value="masonry">
                                                            <div className="flex items-center gap-2">
                                                                <LayoutDashboard size={15}/>
                                                                <span>{t('layout.masonryView')}</span>
                                                            </div>
                                                        </SelectItem>
                                                        <SelectItem value="grid">
                                                            <div className="flex items-center gap-2">
                                                                <LayoutGrid size={15}/>
                                                                <span>{t('layout.gridView')}</span>
                                                            </div>
                                                        </SelectItem>
                                                        <SelectItem value="list">
                                                            <div className="flex items-center gap-2">
                                                                <List size={15}/>
                                                                <span>{t('layout.listView')}</span>
                                                            </div>
                                                        </SelectItem>
                                                    </SelectContent>
                                                </Select>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        </div>
                    </TabsContent>

                    <TabsContent value="account">
                        <h2 className="text-xl font-semibold mb-4">Account Information</h2>
                        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6 space-y-6">

                            <div className="space-y-4">
                                <div>
                                    <Label className="block text-sm font-medium mb-1">Account Type</Label>
                                    <p className="text-gray-600 dark:text-gray-400 text-sm">
                                        Anonymous
                                    </p>
                                </div>

                                <div>
                                    <Label className="block text-sm font-medium mb-1">Active Sources</Label>
                                    <p className="text-gray-600 dark:text-gray-400 text-sm">
                                        {userData?.sources ? Object.keys(userData.sources).length : 0} sources
                                    </p>
                                </div>

                                <div>
                                    <Label className="block text-sm font-medium mb-1">Keywords</Label>
                                    <p className="text-gray-600 dark:text-gray-400 text-sm">
                                        {userData?.keywords ? Object.keys(userData.keywords).length : 0} keywords
                                    </p>
                                </div>
                            </div>

                            {/* Subscription info */}
                            <div className="border-t border-gray-200 dark:border-gray-700 pt-6">
                                <h3 className="font-medium mb-2">Subscription</h3>
                                <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
                                    {customerData?.subscription?.status === "active" ? "Premium - Active" : "No active subscription"}
                                </p>
                                <Button
                                    variant="outline"
                                    onClick={handleManageSubscription}
                                    className="inline-flex items-center"
                                >
                                    <ExternalLink className="h-4 w-4 mr-2"/>
                                    Manage Subscription by Email
                                </Button>
                            </div>

                            {/* Reset preferences */}
                            <div className="border-t border-gray-200 dark:border-gray-700 pt-6">
                                <Button
                                    variant="destructive"
                                    onClick={handleResetPreferences}
                                    disabled={isResetting}
                                    className="inline-flex items-center"
                                >
                                    {isResetting && <Loader2 className="h-4 w-4 mr-2 animate-spin"/>}
                                    Reset Preferences
                                </Button>
                                <p className="text-sm text-gray-500 dark:text-gray-400 mt-2">
                                    This will reset all your preferences to their default values.
                                </p>
                            </div>
                        </div>
                    </TabsContent>

                </Tabs>
            </div>
        </Layout>
    );
};

export default SettingsPage;
