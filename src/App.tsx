import {Toaster} from "@/components/ui/toaster";
import {Toaster as Sonner} from "@/components/ui/sonner";
import {TooltipProvider} from "@/components/ui/tooltip";
import {QueryClient, QueryClientProvider} from "@tanstack/react-query";
import {BrowserRouter, Routes, Route} from "react-router-dom";
import {AuthProvider} from "@/contexts/AuthContext";
import {useEffect} from "react";
import Index from "./pages/Index";
import ArticlePage from "./pages/ArticlePage";
import NotificationPage from "./pages/NotificationPage";
import SettingsPage from "./pages/SettingsPage";
import SearchPage from "./pages/SearchPage";
import AboutPage from "./pages/AboutPage";
import ContactPage from "./pages/ContactPage";
import PrivacyPage from "./pages/PrivacyPage";
import NotFound from "./pages/NotFound";
import {trackEvent} from "./lib/firebase";
import UpgradePage from "@/pages/UpgradePage.tsx";
import UpgradeCancel from "@/pages/UpgradeCancel.tsx";
import UpgradeSuccess from "@/pages/UpgradeSuccess.tsx";
import {Helmet, HelmetProvider} from "react-helmet-async";
import SubscriptionPage from "@/pages/SubscriptionPage.tsx";

const appUrl = import.meta.env.VITE_APP_URL;

const queryClient = new QueryClient();

const initGA = () => {
    trackEvent("page_view", {page_path: window.location.pathname});
};

const AppRoutes = () => {
    return (
        <>
            <Helmet>
                <title>News Engine - Global News Aggregator</title>
                <meta name="description"
                      content="News Engine - A modern news aggregator bringing you the latest global news from diverse sources, personalized to your interests."/>
                <meta name="author" content="News Engine"/>

                {/* Open Graph (Facebook, LinkedIn) */}
                <meta property="og:title" content="News Engine - Global News Aggregator"/>
                <meta property="og:description"
                      content="News Engine - A modern news aggregator bringing you the latest global news from diverse sources, personalized to your interests."/>
                <meta property="og:type" content="website"/>
                <meta property="og:image" content={`${appUrl}/logo.png`}/>
                <meta property="og:url" content={appUrl}/>
                <meta property="og:site_name" content="News Engine"/>

                {/* Twitter */}
                <meta name="twitter:card" content="summary_large_image"/>
                <meta name="twitter:title" content="News Engine - Global News Aggregator"/>
                <meta name="twitter:description"
                      content="News Engine - A modern news aggregator bringing you the latest global news from diverse sources, personalized to your interests."/>
                <meta name="twitter:image" content={`${appUrl}/logo.png`}/>
            </Helmet>

            <Routes>
                <Route path="/" element={<Index/>}/>
                <Route path="/article/:sourceId/:articleId" element={<ArticlePage/>}/>
                <Route path="/notifications" element={<NotificationPage/>}/>
                <Route path="/settings" element={<SettingsPage/>}/>
                <Route path="/search" element={<SearchPage/>}/>
                <Route path="/about" element={<AboutPage/>}/>
                <Route path="/contact" element={<ContactPage/>}/>
                <Route path="/privacy" element={<PrivacyPage/>}/>
                <Route path="/subscription" element={<SubscriptionPage/>}/>
                <Route path="/upgrade" element={<UpgradePage/>}/>
                <Route path="/upgrade/success" element={<UpgradeSuccess/>}/>
                <Route path="/upgrade/cancel" element={<UpgradeCancel/>}/>
                <Route path="*" element={<NotFound/>}/>
            </Routes>
        </>
    );
};

const App = () => {
    useEffect(() => {
        initGA();
    }, []);

    return (
        <QueryClientProvider client={queryClient}>
            <AuthProvider>
                <TooltipProvider>
                    <Toaster/>
                    <Sonner/>
                    <HelmetProvider>
                        <BrowserRouter>
                            <AppRoutes/>
                        </BrowserRouter>
                    </HelmetProvider>
                </TooltipProvider>
            </AuthProvider>
        </QueryClientProvider>
    );
};

export default App;
