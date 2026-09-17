import React, {useState, useEffect} from 'react';
import {Link, useLocation} from 'react-router-dom';
import {useAuth} from '@/contexts/AuthContext';
import {
    Newspaper,
    Bell,
    Settings,
    Info,
    Menu,
    X,
    Search,
    Sun,
    List,
    LayoutGrid,
    LayoutDashboard,
    MoonStar, Crown,
} from 'lucide-react';
import {type CardStyle, type PageLayoutKey, getPageCardStyle, setPageCardStyle} from "@/lib/storage/preferences";
import {Button} from '@/components/ui/button';
import {Sheet, SheetContent, SheetTrigger} from '@/components/ui/sheet';
import {Tooltip, TooltipContent, TooltipProvider, TooltipTrigger} from '@/components/ui/tooltip';
import {DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger} from '@/components/ui/dropdown-menu';
import {trackEvent} from '@/lib/firebase';
import SignInBanner from "@/components/SignInBanner.tsx";
import UserMenu from "@/components/UserMenu.tsx";
import FloatingActions from "@/components/FloatingActions.tsx";
import FloatingXButton from "@/components/FloatingXButton.tsx";
import LanguageSwitcher from "@/components/LanguageSwitcher.tsx";
import FloatingAppButton from "@/components/FloatingAppButton.tsx";
import {useMonetag} from "@/hooks/useMonetag";
import {t} from "@/i18n";

interface LayoutProps {
    children: React.ReactNode;
    fluid?: boolean;
    subHeader?: React.ReactNode;
}

const Layout: React.FC<LayoutProps> = ({children, fluid, subHeader}) => {
    const location = useLocation();
    const {preferences, updatePreferences, customerData} = useAuth();
    useMonetag();
    const [isScrolled, setIsScrolled] = useState(false);
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

    useEffect(() => {
        const handleScroll = () => {
            setIsScrolled(window.scrollY > 10);
        };

        window.addEventListener('scroll', handleScroll);
        return () => {
            window.removeEventListener('scroll', handleScroll);
        };
    }, []);

    const toggleDarkMode = () => {
        updatePreferences({darkMode: !preferences.darkMode});
        trackEvent(`toggle_dark_mode_${!preferences.darkMode ? 'dark' : 'light'}`);
    };

    const cardPages: Record<string, PageLayoutKey> = {
        '/': 'index',
        '/live': 'live',
        '/notifications': 'notifications',
        '/search': 'search',
    };
    const currentCardPage: PageLayoutKey | undefined = location.pathname.startsWith('/source/')
        ? 'source'
        : cardPages[location.pathname];
    const hasCardLayout = Boolean(currentCardPage);
    const currentLayout: CardStyle = currentCardPage
        ? getPageCardStyle(currentCardPage, preferences)
        : (preferences.cardStyle || 'masonry');

    const changeCardStyle = (style: CardStyle) => {
        if (currentCardPage) {
            setPageCardStyle(currentCardPage, style);
            const updatedPageLayouts = {
                ...(preferences.pageLayouts || {}),
                [currentCardPage]: style,
            };
            if (currentCardPage === 'index') {
                updatePreferences({cardStyle: style, pageLayouts: updatedPageLayouts});
            } else {
                updatePreferences({pageLayouts: updatedPageLayouts});
            }
        } else {
            updatePreferences({cardStyle: style});
        }
        trackEvent(`change_card_style_${style}`);
    };

    const navLinks = [
        {path: '/', label: t('nav.news'), icon: <Newspaper size={20}/>},
        {path: '/notifications', label: t('nav.notifications'), icon: <Bell size={20}/>},
        {path: '/live', label: t('nav.liveFeed'), icon: <Crown size={20} className="text-yellow-500"/>},
        {path: '/settings', label: t('nav.settings'), icon: <Settings size={20}/>},
        {path: '/about', label: t('nav.about'), icon: <Info size={20}/>},
    ];

    const hasStripeCustomer = !!customerData?.stripeCustomerId;

    const isUpgradePage = location.pathname === "/upgrade";
    const isSubscriptionPage = location.pathname === "/subscription";

    return (
        <div
            className={`flex flex-col min-h-screen ${isUpgradePage || isSubscriptionPage ? "bg-background" : "bg-gray-50 dark:bg-gray-900"}`}>
            {/* Header */}
            <header
                className={`sticky top-0 z-10 bg-white dark:bg-gray-800 ${isScrolled ? 'shadow-md' : ''
                } transition-shadow duration-300`}
            >
                <div className="container mx-auto px-4 py-3 flex items-center justify-between">
                    {/* Logo and Title */}
                    <div className="flex items-center gap-2">
                        <Link to="/" className="flex items-center gap-2">
                            <img src="/logo.png" alt="News Engine" className="h-8"/>
                            <span className="text-xl font-bold hidden sm:block">News Engine</span>
                        </Link>
                    </div>

                    {/* Desktop Navigation */}
                    <nav className="hidden md:flex items-center space-x-1">
                        {navLinks.map((link) => (
                            <Link
                                key={link.path}
                                to={link.path}
                                className={`px-3 py-2 rounded-md flex items-center gap-2 ${location.pathname === link.path
                                    ? 'bg-blue-50 text-blue-600 dark:bg-gray-700 dark:text-blue-400'
                                    : 'text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-700'
                                }`}
                            >
                                {link.icon}
                                <span>{link.label}</span>
                            </Link>
                        ))}

                        {hasStripeCustomer ? (
                            <Link to="/subscription" className="px-3 py-2 rounded-md flex items-center">
                                <Button
                                    variant={isSubscriptionPage ? 'outline' : 'default'}
                                    size="sm"
                                    className="border-news-yellow text-news-yellow hover:bg-news-yellow/10 bg-transparent flex items-center gap-2"
                                >
                                    <Crown className="h-8 w-8 text-news-yellow"/>
                                    <span className="text-news-yellow">{t('nav.subscription')}</span>
                                </Button>
                            </Link>
                        ) : (
                            <Link to="/upgrade" className="px-3 py-2 rounded-md flex items-center">
                                <Button
                                    variant={isUpgradePage ? 'outline' : 'default'}
                                    size="sm"
                                    className="border-news-yellow text-news-yellow hover:bg-news-yellow/10 bg-transparent flex items-center gap-2"
                                >
                                    <Crown className="h-8 w-8 text-news-yellow"/>
                                    <span className="text-news-yellow">{t('nav.upgrade')}</span>
                                </Button>
                            </Link>
                        )}

                    </nav>

                    {/* Action Buttons */}
                    <div className="flex items-center gap-2">
                        {/* Dark Mode Toggle */}
                        <TooltipProvider>
                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        onClick={toggleDarkMode}
                                        className="text-gray-700 dark:text-gray-300"
                                    >
                                        {preferences.darkMode ? <Sun size={18}/> : <MoonStar size={18}/>}
                                    </Button>
                                </TooltipTrigger>
                                <TooltipContent>
                                    <p>{preferences.darkMode ? t('layout.lightMode') : t('layout.darkMode')}</p>
                                </TooltipContent>
                            </Tooltip>
                        </TooltipProvider>

                        {/* Card Style Dropdown (Available on all article card pages) */}
                        {hasCardLayout && (
                            <DropdownMenu>
                                <TooltipProvider>
                                    <Tooltip>
                                        <TooltipTrigger asChild>
                                            <DropdownMenuTrigger asChild>
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    className="text-gray-700 dark:text-gray-300"
                                                >
                                                    {currentLayout === 'masonry' && <LayoutDashboard size={18}/>}
                                                    {currentLayout === 'grid' && <LayoutGrid size={18}/>}
                                                    {currentLayout === 'list' && <List size={18}/>}
                                                </Button>
                                            </DropdownMenuTrigger>
                                        </TooltipTrigger>
                                        <TooltipContent>
                                            <p>{t('layout.changeView')}</p>
                                        </TooltipContent>
                                    </Tooltip>
                                </TooltipProvider>
                                <DropdownMenuContent align="end">
                                    <DropdownMenuItem onClick={() => changeCardStyle('masonry')}
                                                      className="flex items-center gap-2">
                                        <LayoutDashboard size={18}/>
                                        {t('layout.masonryView')}
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => changeCardStyle('grid')}
                                                      className="flex items-center gap-2">
                                        <LayoutGrid size={18}/>
                                        {t('layout.gridView')}
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => changeCardStyle('list')}
                                                      className="flex items-center gap-2">
                                        <List size={18}/>
                                        {t('layout.listView')}
                                    </DropdownMenuItem>
                                </DropdownMenuContent>
                            </DropdownMenu>
                        )}

                        {/* Search Button */}
                        <TooltipProvider>
                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <Link to="/search">
                                        <Button
                                            variant="ghost"
                                            size="icon"
                                            className="text-gray-700 dark:text-gray-300"
                                        >
                                            <Search size={18}/>
                                        </Button>
                                    </Link>
                                </TooltipTrigger>
                                <TooltipContent>
                                    <p>{t('nav.search')}</p>
                                </TooltipContent>
                            </Tooltip>
                        </TooltipProvider>

                        <LanguageSwitcher/>

                        <UserMenu/>

                        {/* Mobile Menu Button */}
                        <div className="md:hidden">
                            <Sheet open={isMobileMenuOpen} onOpenChange={setIsMobileMenuOpen}>
                                <SheetTrigger asChild>
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        className="text-gray-700 dark:text-gray-300"
                                    >
                                        <Menu size={20}/>
                                    </Button>
                                </SheetTrigger>
                                <SheetContent side="right" className="w-[80%] sm:w-[300px]">
                                    <div className="flex flex-col h-full">
                                        <div className="py-4 border-b">
                                            <div className="flex items-center justify-between mb-4">
                                                <div className="flex items-center gap-2">
                                                    <img src="/logo.png" alt="News Engine" className="h-8"/>
                                                    <span className="font-bold">News Engine</span>
                                                </div>
                                                <Button variant="ghost" size="icon"
                                                        onClick={() => setIsMobileMenuOpen(false)}>
                                                    <X size={18}/>
                                                </Button>
                                            </div>
                                        </div>
                                        <nav className="flex-grow py-4">
                                            <ul className="space-y-1">
                                                {navLinks.map((link) => (
                                                    <li key={link.path}>
                                                        <Link
                                                            to={link.path}
                                                            className={`flex items-center gap-3 px-4 py-3 rounded-md ${location.pathname === link.path
                                                                ? 'bg-blue-50 text-blue-600 dark:bg-gray-700 dark:text-blue-400'
                                                                : 'text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-700'
                                                            }`}
                                                            onClick={() => setIsMobileMenuOpen(false)}
                                                        >
                                                            {link.icon}
                                                            <span>{link.label}</span>
                                                        </Link>
                                                    </li>
                                                ))}

                                                {hasStripeCustomer ? (
                                                    <li>
                                                        <Link to="/subscription"
                                                              className="flex items-center px-4 py-3 rounded-md"
                                                              onClick={() => setIsMobileMenuOpen(false)}
                                                        >
                                                            <Button
                                                                variant={isSubscriptionPage ? 'outline' : 'default'}
                                                                size="sm"
                                                                className="border-news-yellow text-news-yellow hover:bg-news-yellow/10 bg-transparent flex items-center gap-3"
                                                            >
                                                                <Crown className="h-8 w-8 text-news-yellow"/>
                                                                <span
                                                                    className="text-news-yellow">{t('nav.subscription')}</span>
                                                            </Button>
                                                        </Link>
                                                    </li>
                                                ) : (
                                                    <li>
                                                        <Link to="/upgrade"
                                                              className="flex items-center px-4 py-3 rounded-md"
                                                              onClick={() => setIsMobileMenuOpen(false)}
                                                        >
                                                            <Button
                                                                variant={isUpgradePage ? 'outline' : 'default'}
                                                                size="sm"
                                                                className="border-news-yellow text-news-yellow hover:bg-news-yellow/10 bg-transparent flex items-center gap-3"
                                                            >
                                                                <Crown className="h-8 w-8 text-news-yellow"/>
                                                                <span
                                                                    className="text-news-yellow">{t('nav.upgrade')}</span>
                                                            </Button>
                                                        </Link>
                                                    </li>
                                                )}

                                            </ul>
                                        </nav>
                                        <div className="border-t py-4 space-y-2">
                                            <Button
                                                variant="outline"
                                                className="w-full justify-start flex items-center gap-2"
                                                onClick={toggleDarkMode}
                                            >
                                                {preferences.darkMode ? <Sun size={18}/> :
                                                    <MoonStar size={18}/>}
                                                {preferences.darkMode ? t('layout.lightMode') : t('layout.darkMode')}
                                            </Button>
                                            {hasCardLayout && (
                                                <div className="px-4 py-2">
                                                    <p className="text-sm font-medium mb-2">{t('layout.changeView')}</p>
                                                    <div className="flex gap-2">
                                                        <Button
                                                            variant={currentLayout === 'masonry' ? 'default' : 'outline'}
                                                            size="sm"
                                                            onClick={() => changeCardStyle('masonry')}
                                                            className="flex-1 flex items-center justify-center gap-1.5"
                                                        >
                                                            <LayoutDashboard size={16}/>
                                                            <span className="text-xs">{t('layout.masonryView')}</span>
                                                        </Button>
                                                        <Button
                                                            variant={currentLayout === 'grid' ? 'default' : 'outline'}
                                                            size="sm"
                                                            onClick={() => changeCardStyle('grid')}
                                                            className="flex-1 flex items-center justify-center gap-1.5"
                                                        >
                                                            <LayoutGrid size={16}/>
                                                            <span className="text-xs">{t('layout.gridView')}</span>
                                                        </Button>
                                                        <Button
                                                            variant={currentLayout === 'list' ? 'default' : 'outline'}
                                                            size="sm"
                                                            onClick={() => changeCardStyle('list')}
                                                            className="flex-1 flex items-center justify-center gap-1.5"
                                                        >
                                                            <List size={16}/>
                                                            <span className="text-xs">{t('layout.listView')}</span>
                                                        </Button>
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </SheetContent>
                            </Sheet>
                        </div>
                    </div>
                </div>
            </header>

            <SignInBanner/>

            {subHeader}

            {/* Main Content */}
            <main className={`flex-grow ${fluid ? '' : 'container'} mx-auto px-4 py-6`}>
                {children}
            </main>

            {/* Footer */}
            <footer className="bg-white dark:bg-gray-800 py-6 border-t border-gray-200 dark:border-gray-700">
                <div className="container mx-auto px-4 flex flex-col md:flex-row justify-between items-center gap-4">
                    <div className="mb-4 md:mb-0">
                        <img src="/logo.png" alt="News Engine" className="h-8"/>
                        <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
                            {t('layout.tagline')}
                        </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-4 md:gap-8">
                        <Link to="/"
                              className="text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white">{t('nav.home')}</Link>
                        <Link to="/about"
                              className="text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white">{t('nav.about')}</Link>
                        <Link to="/contact"
                              className="text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white">{t('nav.contact')}</Link>
                        <Link to="/privacy"
                              className="text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white">{t('nav.privacy')}</Link>
                    </div>
                    {/* Social Media Links */}
                    <div className="flex items-center gap-3">
                        <a
                            href="https://x.com/NewsEngine_"
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label="Follow News Engine on X"
                            className="p-2 text-gray-600 hover:text-black dark:text-gray-400 dark:hover:text-white bg-gray-100 hover:bg-gray-200 dark:bg-gray-700/60 dark:hover:bg-gray-700 rounded-full transition-colors"
                            title="Follow us on X"
                        >
                            <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                                <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
                            </svg>
                        </a>
                    </div>
                </div>
                <div
                    className="container mx-auto px-4 mt-4 pt-4 border-t border-gray-200 dark:border-gray-700 text-center text-sm text-gray-600 dark:text-gray-400">
                    © {new Date().getFullYear()} {t('layout.footerCopyright')}
                </div>
            </footer>

            {/* Global floating action buttons */}
            <FloatingActions/>
            <FloatingXButton/>
            <FloatingAppButton/>
        </div>
    );
};

export default Layout;

