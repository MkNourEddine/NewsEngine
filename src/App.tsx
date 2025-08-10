import {Toaster} from "@/components/ui/toaster";
import {Toaster as Sonner} from "@/components/ui/sonner";
import {TooltipProvider} from "@/components/ui/tooltip";
import {QueryClient, QueryClientProvider} from "@tanstack/react-query";
import {BrowserRouter, Routes, Route, useLocation} from "react-router-dom";
import {AuthProvider, useAuth} from "@/contexts/AuthContext";
import {useEffect} from "react";

// Pages
import Index from "./pages/Index";
import ArticlePage from "./pages/ArticlePage";
import NotificationPage from "./pages/NotificationPage";
import SettingsPage from "./pages/SettingsPage";
import SearchPage from "./pages/SearchPage";
import AboutPage from "./pages/AboutPage";
import ContactPage from "./pages/ContactPage";
import PrivacyPage from "./pages/PrivacyPage";
import NotFound from "./pages/NotFound";

// Google Analytics
import {trackEvent} from "./lib/firebase";
import UpgradePage from "@/pages/UpgradePage.tsx";
import UpgradeCancel from "@/pages/UpgradeCancel.tsx";
import UpgradeSuccess from "@/pages/UpgradeSuccess.tsx";
import {Helmet, HelmetProvider} from "react-helmet-async";
import {getLangCodeFromName} from "@/lib/countries.ts";

const appUrl = import.meta.env.VITE_APP_URL;

const queryClient = new QueryClient();

// Initialize Google Analytics
const initGA = () => {
    // Track initial page view
    trackEvent("page_view", {page_path: window.location.pathname});
};

// Component to handle document language updates
const LanguageHandler = () => {
    const {userPreferences} = useAuth();
    const location = useLocation();

    useEffect(() => {
        // Set document language based on user preferences
        if (userPreferences.language) {
            const langCode = getLangCodeFromName(userPreferences.language);

            document.documentElement.lang = langCode;
            document.documentElement.dir = langCode === "ar" ? "rtl" : "ltr";
        }
    }, [userPreferences.language, location.pathname]);

    return null;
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

            <LanguageHandler/>

            <Routes>
                <Route path="/" element={<Index/>}/>
                <Route path="/article/:sourceId/:articleId" element={<ArticlePage/>}/>
                <Route path="/notifications" element={<NotificationPage/>}/>
                <Route path="/settings" element={<SettingsPage/>}/>
                <Route path="/search" element={<SearchPage/>}/>
                <Route path="/about" element={<AboutPage/>}/>
                <Route path="/contact" element={<ContactPage/>}/>
                <Route path="/privacy" element={<PrivacyPage/>}/>
                <Route path="/upgrade" element={<UpgradePage/>}/>
                <Route path="/upgrade/success" element={<UpgradeSuccess/>}/>
                <Route path="/upgrade/cancel" element={<UpgradeCancel/>}/>
                <Route path="*" element={<NotFound/>}/>
            </Routes>
        </>
    );
};

const App = () => {
    // Initialize Google Analytics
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
