import React, {useEffect, useState} from 'react';
import {useAuth} from '@/contexts/AuthContext';
import Layout from '@/components/Layout';
import {Tabs, TabsContent, TabsList, TabsTrigger} from '@/components/ui/tabs';
import {Label} from '@/components/ui/label';
import {Switch} from '@/components/ui/switch';
import {Slider} from '@/components/ui/slider';
import {Select, SelectContent, SelectItem, SelectTrigger, SelectValue} from '@/components/ui/select';
import {Button} from '@/components/ui/button';
import {Alert, AlertDescription, AlertTitle} from '@/components/ui/alert';
import {fetchSources, saveUserSources, addUserKeyword, saveUserKeywords} from '@/lib/firebase';
import {AlertTriangle, RefreshCw} from 'lucide-react';
import SourcesGrid from '@/components/SourcesGrid';
import KeywordsList from '@/components/KeywordsList';
import KeywordForm from '@/components/KeywordForm';
import {useToast} from '@/hooks/use-toast';
import {countries, languages} from '@/lib/countries';
import QRCodeSync from "@/components/QRCodeSync.tsx";
import {Helmet} from "react-helmet-async";

const SettingsPage = () => {
    const {user, userData, isLoading, userPreferences, updateUserPreferences} = useAuth();
    const [sources, setSources] = useState<any>({});
    const [isLoadingSources, setIsLoadingSources] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [isSaving, setIsSaving] = useState(false);
    const {toast} = useToast();

    // Fetch sources
    useEffect(() => {
        const loadSources = async () => {
            try {
                const sourcesData = await fetchSources();
                setSources(sourcesData);
                setIsLoadingSources(false);
            } catch (error) {
                console.error('Error fetching sources:', error);
                setError('Failed to load news sources. Please try again later.');
                setIsLoadingSources(false);
            }
        };

        loadSources();
    }, []);

    // Toggle source active state
    const handleToggleSource = async (sourceId: string, enabled: boolean) => {
        if (!user || !userData) return;

        try {
            setIsSaving(true);
            const updatedSources = {...userData.sources};

            if (enabled) {
                // Add source to user's sources
                updatedSources[sourceId] = {
                    ...sources[sourceId],
                    pushNotification: true,
                    clicks: 0,
                    intColor: parseInt(sources[sourceId].color.replace('#', '0x')),
                    transparentColor: parseInt(sources[sourceId].color.replace('#', '0xff'))
                };
            } else {
                // Remove source from user's sources
                delete updatedSources[sourceId];
            }

            await saveUserSources(user.uid, updatedSources);
            toast({
                title: enabled ? "Source Added" : "Source Removed",
                description: `${sources[sourceId].name} has been ${enabled ? 'added to' : 'removed from'} your sources.`
            });
        } catch (error) {
            console.error('Error updating source:', error);
            toast({
                title: "Error",
                description: "Failed to update source. Please try again.",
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
                    ...updatedSources[sourceId],
                    pushNotification: enabled
                };
            }

            await saveUserSources(user.uid, updatedSources);
            toast({
                title: "Notifications Updated",
                description: `Notifications for ${sources[sourceId].name} have been ${enabled ? 'enabled' : 'disabled'}.`
            });
        } catch (error) {
            console.error('Error updating source notifications:', error);
            toast({
                title: "Error",
                description: "Failed to update notifications. Please try again.",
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
    };

    // Delete a keyword
    const handleDeleteKeyword = async (keywordId: string) => {
        if (!user || !userData?.keywords) return;

        try {
            setIsSaving(true);
            const updatedKeywords = {...userData.keywords};
            delete updatedKeywords[keywordId];

            await saveUserKeywords(user.uid, updatedKeywords);
            toast({
                title: "Keyword Deleted",
                description: "The keyword has been removed from your list."
            });
        } catch (error) {
            console.error('Error deleting keyword:', error);
            toast({
                title: "Error",
                description: "Failed to delete keyword. Please try again.",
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

            await saveUserKeywords(user.uid, updatedKeywords);
            toast({
                title: "Notifications Updated",
                description: `Notifications for this keyword have been ${enabled ? 'enabled' : 'disabled'}.`
            });
        } catch (error) {
            console.error('Error updating keyword notifications:', error);
            toast({
                title: "Error",
                description: "Failed to update notifications. Please try again.",
                variant: "destructive"
            });
        } finally {
            setIsSaving(false);
        }
    };

    // Loading State
    if (isLoading) {
        return (
            <Layout>
                <div className="max-w-4xl mx-auto">
                    <h1 className="text-2xl font-bold mb-6">Settings</h1>
                    <div className="h-12 bg-gray-200 dark:bg-gray-700 rounded animate-pulse mb-6"></div>
                    <div className="space-y-4">
                        {Array.from({length: 6}).map((_, i) => (
                            <div key={i} className="h-24 bg-gray-200 dark:bg-gray-700 rounded animate-pulse"></div>
                        ))}
                    </div>
                </div>
            </Layout>
        );
    }

    return (
        <Layout>

            <Helmet>
                <title>Settings | News Engine</title>

                <meta property="og:title" content="Settings | News Engine"/>
                <meta name="twitter:title" content="Settings | News Engine"/>

                <meta name="description" content="Manage your preferences, language, and notification settings."/>
                <meta property="og:description"
                      content="Manage your preferences, language, and notification settings."/>
                <meta name="twitter:description"
                      content="Manage your preferences, language, and notification settings."/>
            </Helmet>

            <div className="max-w-4xl mx-auto">
                <div className="flex justify-between items-center mb-6">
                    <h1 className="text-2xl font-bold">Settings</h1>
                    {(isLoadingSources || isSaving) && (
                        <RefreshCw className="animate-spin text-gray-400" size={20}/>
                    )}
                </div>

                {error && (
                    <Alert variant="destructive" className="mb-6">
                        <AlertTriangle className="h-4 w-4"/>
                        <AlertTitle>Error</AlertTitle>
                        <AlertDescription>{error}</AlertDescription>
                    </Alert>
                )}

                <Tabs defaultValue="sources" className="space-y-6">
                    <TabsList className="mb-2">
                        <TabsTrigger value="sources">News Sources</TabsTrigger>
                        <TabsTrigger value="keywords">Keywords</TabsTrigger>
                        <TabsTrigger value="preferences">Preferences</TabsTrigger>
                        <TabsTrigger value="account">Account</TabsTrigger>
                    </TabsList>

                    <TabsContent value="sources">
                        <h2 className="text-xl font-semibold mb-4">Manage News Sources</h2>
                        <p className="text-gray-600 dark:text-gray-400 mb-6">
                            Select the news sources you want to see in your feed. You can also toggle notifications for
                            each source.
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
                            />
                        )}
                    </TabsContent>

                    <TabsContent value="keywords">
                        <h2 className="text-xl font-semibold mb-4">Keyword Notifications</h2>
                        <p className="text-gray-600 dark:text-gray-400 mb-6">
                            Add keywords to receive notifications when they appear in news articles.
                        </p>

                        <div className="space-y-6">
                            <KeywordForm onAddKeyword={handleAddKeyword}/>

                            <div>
                                <h3 className="text-lg font-medium mb-3">Your Keywords</h3>
                                <KeywordsList
                                    keywords={userData?.keywords || {}}
                                    onDeleteKeyword={handleDeleteKeyword}
                                    onToggleNotification={handleToggleKeywordNotification}
                                />
                            </div>
                        </div>
                    </TabsContent>

                    <TabsContent value="preferences">
                        <h2 className="text-xl font-semibold mb-4">Appearance & Reading</h2>
                        <div className="space-y-6 bg-white dark:bg-gray-800 rounded-lg shadow p-6">
                            <div className="space-y-2">
                                <div className="flex items-center justify-between">
                                    <Label htmlFor="darkMode">Dark Mode</Label>
                                    <Switch
                                        id="darkMode"
                                        checked={userPreferences.darkMode}
                                        onCheckedChange={(checked) => updateUserPreferences({darkMode: checked})}
                                    />
                                </div>
                                <p className="text-sm text-gray-500 dark:text-gray-400">
                                    Switch between light and dark theme
                                </p>
                            </div>

                            <div className="space-y-3">
                                <Label htmlFor="fontSize">Font Size</Label>
                                <div className="flex items-center gap-4">
                                    <span className="text-sm">A</span>
                                    <Slider
                                        id="fontSize"
                                        min={12}
                                        max={24}
                                        step={1}
                                        value={[userPreferences.fontSize]}
                                        onValueChange={([value]) => updateUserPreferences({fontSize: value})}
                                        className="flex-grow"
                                    />
                                    <span className="text-lg">A</span>
                                </div>
                                <p className="text-sm text-gray-500 dark:text-gray-400">
                                    Adjust text size for comfortable reading
                                </p>
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="cardStyle">News Card Style</Label>
                                <Select
                                    value={userPreferences.cardStyle}
                                    onValueChange={(value: 'grid' | 'list' | 'masonry') => updateUserPreferences({cardStyle: value})}
                                >
                                    <SelectTrigger id="cardStyle">
                                        <SelectValue placeholder="Select a card style"/>
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="grid">Grid View</SelectItem>
                                        <SelectItem value="list">List View</SelectItem>
                                        <SelectItem value="masonry">Masonry View</SelectItem>
                                    </SelectContent>
                                </Select>
                                <p className="text-sm text-gray-500 dark:text-gray-400">
                                    Choose how news articles appear in your feed
                                </p>
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="language">Language</Label>
                                <Select
                                    value={userPreferences.language}
                                    onValueChange={(value) => updateUserPreferences({language: value})}
                                >
                                    <SelectTrigger id="language">
                                        <SelectValue placeholder="Select a language"/>
                                    </SelectTrigger>
                                    <SelectContent>
                                        {languages.map(language => (
                                            <SelectItem key={language.code} value={language.code}>
                                                {language.name}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                <p className="text-sm text-gray-500 dark:text-gray-400">
                                    Set your preferred language for the interface
                                </p>
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="country">Country</Label>
                                <Select
                                    value={userPreferences.country}
                                    onValueChange={(value) => updateUserPreferences({country: value})}
                                >
                                    <SelectTrigger id="country">
                                        <SelectValue placeholder="Select your country"/>
                                    </SelectTrigger>
                                    <SelectContent>
                                        {countries.map(country => (
                                            <SelectItem key={country.code} value={country.name}>
                                                <img src={`https://flagcdn.com/16x12/${country.icon}.png`} width="16"
                                                     height="12" alt={country.name}
                                                     className='mr-2 inline'/> {country.name}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                <p className="text-sm text-gray-500 dark:text-gray-400">
                                    Set your country for region-specific content
                                </p>
                            </div>
                        </div>
                    </TabsContent>

                    <TabsContent value="account">
                        <h2 className="text-xl font-semibold mb-4">Account Information</h2>
                        <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
                            <div className="space-y-4">
                                <div>
                                    <Label className="block text-sm font-medium mb-1">User ID</Label>
                                    <p className="text-gray-600 dark:text-gray-400 text-sm">
                                        {user?.uid}
                                    </p>
                                </div>

                                <QRCodeSync/>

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

                            <div className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-700">
                                <Button variant="destructive">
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
