
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import { AuthProvider, useAuth } from "@/contexts/AuthContext";
import { useEffect } from "react";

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
import { trackEvent } from "./lib/firebase";

const queryClient = new QueryClient();

// Initialize Google Analytics
const initGA = () => {
  // Add Google Analytics script
  const script = document.createElement("script");
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=G-YYYYYYYYYY`;
  document.head.appendChild(script);

  // Add GA config
  window.dataLayer = window.dataLayer || [];
  function gtag(...args: any[]) {
    window.dataLayer.push(args);
  }
  gtag("js", new Date());
  gtag("config", "G-YYYYYYYYYY");

  // Track initial page view
  trackEvent("page_view", { page_path: window.location.pathname });
};

// Component to handle document language updates
const LanguageHandler = () => {
  const { userPreferences } = useAuth();
  const location = useLocation();

  useEffect(() => {
    // Set document language based on user preferences
    if (userPreferences.language) {
      document.documentElement.lang = userPreferences.language;
    }
  }, [userPreferences.language, location.pathname]);

  return null;
};

const AppRoutes = () => {
  return (
    <>
      <LanguageHandler />
      <Routes>
        <Route path="/" element={<Index />} />
        <Route path="/article/:sourceId/:articleId" element={<ArticlePage />} />
        <Route path="/notifications" element={<NotificationPage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="/search" element={<SearchPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/privacy" element={<PrivacyPage />} />
        <Route path="*" element={<NotFound />} />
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
          <Toaster />
          <Sonner />
          <BrowserRouter>
            <AppRoutes />
          </BrowserRouter>
        </TooltipProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
};

export default App;
