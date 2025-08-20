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
import {HelmetProvider} from "react-helmet-async";
import SubscriptionPage from "@/pages/SubscriptionPage.tsx";

const queryClient = new QueryClient();

const initGA = () => {
    trackEvent("page_view", {page_path: window.location.pathname});
};

const AppRoutes = () => {
    return (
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
