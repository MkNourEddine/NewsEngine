import {Toaster} from "@/components/ui/toaster";
import {Toaster as Sonner} from "@/components/ui/sonner";
import {TooltipProvider} from "@/components/ui/tooltip";
import {QueryClient, QueryClientProvider} from "@tanstack/react-query";
import {BrowserRouter, Routes, Route, useLocation} from "react-router-dom";
import {useEffect} from "react";
import {AuthProvider} from "@/contexts/AuthContext";
import {SourcesProvider} from "@/contexts/SourcesContext";
import Index from "./pages/Index";
import SourcePage from "./pages/SourcePage";
import ArticlePage from "./pages/ArticlePage";
import NotificationPage from "./pages/NotificationPage";
import SettingsPage from "./pages/SettingsPage";
import SearchPage from "./pages/SearchPage";
import AboutPage from "./pages/AboutPage";
import ContactPage from "./pages/ContactPage";
import PrivacyPage from "./pages/PrivacyPage";
import NotFound from "./pages/NotFound";
import UpgradePage from "@/pages/UpgradePage.tsx";
import UpgradeCancel from "@/pages/UpgradeCancel.tsx";
import UpgradeSuccess from "@/pages/UpgradeSuccess.tsx";
import {Helmet, HelmetProvider} from "react-helmet-async";
import SubscriptionPage from "@/pages/SubscriptionPage.tsx";
import RealtimePage from "@/pages/RealtimePage.tsx";
import HeadHardReset from "@/components/HeadHardReset.tsx";
import {Provider} from "react-redux";
import {store} from "@/store.ts";
import {RefreshProvider} from "@/contexts/RefreshContext.tsx";
import {t, currentLangMeta} from "@/i18n";

// Disable browser's default scroll restoration to use custom implementation
if ('scrollRestoration' in window.history) {
    window.history.scrollRestoration = 'manual';
}

const appUrl = import.meta.env.VITE_APP_URL;

const queryClient = new QueryClient();

const ScrollToTop = () => {
    const {pathname} = useLocation();
    useEffect(() => {
        window.scrollTo(0, 0);
    }, [pathname]);
    return null;
};

const AppRoutes = () => {

    const title = t('meta.homeTitle');
    const description = t('meta.homeDesc');
    const ogImage = `${appUrl}/cover.png`;

    return (
        <>
            <Helmet prioritizeSeoTags>
                <title>{title}</title>

                <meta name="description" content={description}/>
                <meta name="author" content="News Engine"/>
                <link rel="canonical" href={appUrl}/>

                {/* Open Graph */}
                <meta property="og:title" content={title}/>
                <meta property="og:description" content={description}/>
                <meta property="og:type" content="website"/>
                <meta property="og:image" content={ogImage}/>
                <meta property="og:image:width" content="1536"/>
                <meta property="og:image:height" content="1024"/>
                <meta property="og:image:alt" content="News Engine — latest global headlines"/>
                <meta property="og:url" content={appUrl}/>
                <meta property="og:site_name" content="News Engine"/>
                <meta property="og:locale" content={currentLangMeta.locale.replace('-', '_')}/>

                {/* Twitter */}
                <meta name="twitter:card" content="summary_large_image"/>
                <meta name="twitter:title" content={title}/>
                <meta name="twitter:description" content={description}/>
                <meta name="twitter:image" content={ogImage}/>
            </Helmet>

            <RefreshProvider>
                <Routes>
                    <Route path="/" element={<Index/>}/>
                    <Route path="/source/:sourceId" element={<SourcePage/>}/>
                    <Route path="/article/:sourceId/:articleId" element={<ArticlePage/>}/>
                    <Route path="/notifications" element={<NotificationPage/>}/>
                    <Route path="/settings" element={<SettingsPage/>}/>
                    <Route path="/search" element={<SearchPage/>}/>
                    <Route path="/about" element={<AboutPage/>}/>
                    <Route path="/contact" element={<ContactPage/>}/>
                    <Route path="/privacy" element={<PrivacyPage/>}/>
                    <Route path="/subscription" element={<SubscriptionPage/>}/>
                    <Route path="/live" element={<RealtimePage/>}/>
                    <Route path="/upgrade" element={<UpgradePage/>}/>
                    <Route path="/upgrade/success" element={<UpgradeSuccess/>}/>
                    <Route path="/upgrade/cancel" element={<UpgradeCancel/>}/>
                    <Route path="*" element={<NotFound/>}/>
                </Routes>
            </RefreshProvider>
        </>
    );
};

const App = () => {
    return (
        <Provider store={store}>
            <QueryClientProvider client={queryClient}>
                <AuthProvider>
                    <SourcesProvider>
                        <TooltipProvider>
                            <Toaster/>
                            <Sonner/>
                            <HelmetProvider>
                                <BrowserRouter>
                                    <ScrollToTop/>
                                    <HeadHardReset/>
                                    <AppRoutes/>
                                </BrowserRouter>
                            </HelmetProvider>
                        </TooltipProvider>
                    </SourcesProvider>
                </AuthProvider>
            </QueryClientProvider>
        </Provider>
    );
};

export default App;
