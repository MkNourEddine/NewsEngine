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
    Moon,
    Grid3x3,
    List,
    LayoutGrid,
    LogOut,
    MoonStar,
    UserCircle, Crown
} from 'lucide-react';
import {Button} from '@/components/ui/button';
import {Sheet, SheetContent, SheetTrigger} from '@/components/ui/sheet';
import {Tooltip, TooltipContent, TooltipProvider, TooltipTrigger} from '@/components/ui/tooltip';
import {DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger} from '@/components/ui/dropdown-menu';
import {trackEvent} from '@/lib/firebase';

interface LayoutProps {
    children: React.ReactNode;
}

const Layout: React.FC<LayoutProps> = ({children}) => {
    const location = useLocation();
    const {preferences, updatePreferences, customerData} = useAuth();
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

    useEffect(() => {
        // Track page view for analytics
        trackEvent('page_view', {page_path: location.pathname});
    }, [location.pathname]);

    const toggleDarkMode = () => {
        updatePreferences({darkMode: !preferences.darkMode});
        trackEvent('toggle_dark_mode', {mode: !preferences.darkMode ? 'dark' : 'light'});
    };

    const changeCardStyle = (style: 'grid' | 'list' | 'masonry') => {
        updatePreferences({cardStyle: style});
        trackEvent('change_card_style', {style});
    };

    const navLinks = [
        {path: '/', label: 'News', icon: <Newspaper size={20}/>},
        {path: '/notifications', label: 'Notifications', icon: <Bell size={20}/>},
        {path: '/settings', label: 'Settings', icon: <Settings size={20}/>},
        {path: '/about', label: 'About', icon: <Info size={20}/>},
    ];

    const isUpgradePage = location.pathname === "/upgrade";
    const isSubscriptionPage = location.pathname === "/subscription";

    return (
        <div
            className={`flex flex-col min-h-screen ${isUpgradePage || isSubscriptionPage ? "bg-background" : "bg-gray-50 dark:bg-gray-900"}`}>
            {/* Header */}
            <header
                className={`sticky top-0 z-10 bg-white dark:bg-gray-800 ${
                    isScrolled ? 'shadow-md' : ''
                } transition-shadow duration-300`}
            >
                <div className="container mx-auto px-4 py-3 flex items-center justify-between">
                    {/* Logo and Title */}
                    <div className="flex items-center gap-2">
                        <Link to="/" className="flex items-center">
                            <img src="/logo.png" alt="News Engine" className="h-8"/>
                            <span className="ml-2 text-xl font-bold hidden sm:block">News Engine</span>
                        </Link>
                    </div>

                    {/* Desktop Navigation */}
                    <nav className="hidden md:flex items-center space-x-1">
                        {navLinks.map((link) => (
                            <Link
                                key={link.path}
                                to={link.path}
                                className={`px-3 py-2 rounded-md flex items-center ${
                                    location.pathname === link.path
                                        ? 'bg-blue-50 text-blue-600 dark:bg-gray-700 dark:text-blue-400'
                                        : 'text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-700'
                                }`}
                            >
                                {link.icon}
                                <span className="ml-2">{link.label}</span>
                            </Link>
                        ))}

                        {customerData?.subscription?.status === "active" ? (
                            <Link to="/subscription" className="px-3 py-2 rounded-md flex items-center">
                                <Button
                                    variant={isSubscriptionPage ? 'outline' : 'default'}
                                    size="sm"
                                    className="border-news-yellow text-news-yellow hover:bg-news-yellow/10 bg-transparent"
                                >
                                    <Crown className="h-8 w-8 text-news-yellow"/>
                                    <span className="ml-2 text-news-yellow">Subscription</span>
                                </Button>
                            </Link>
                        ) : (
                            <Link to="/upgrade" className="px-3 py-2 rounded-md flex items-center">
                                <Button
                                    variant={isUpgradePage ? 'outline' : 'default'}
                                    size="sm"
                                    className="border-news-yellow text-news-yellow hover:bg-news-yellow/10 bg-transparent"
                                >
                                    <Crown className="h-8 w-8 text-news-yellow"/>
                                    <span className="ml-2 text-news-yellow">Upgrade</span>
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
                                    <p>{preferences.darkMode ? 'Light Mode' : 'Dark Mode'}</p>
                                </TooltipContent>
                            </Tooltip>
                        </TooltipProvider>

                        {/* Card Style Dropdown (Only on News page) */}
                        {location.pathname === '/' && (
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
                                                    {preferences.cardStyle === 'grid' && <LayoutGrid size={18}/>}
                                                    {preferences.cardStyle === 'list' && <List size={18}/>}
                                                    {preferences.cardStyle === 'masonry' && <Grid3x3 size={18}/>}
                                                </Button>
                                            </DropdownMenuTrigger>
                                        </TooltipTrigger>
                                        <TooltipContent>
                                            <p>Change View</p>
                                        </TooltipContent>
                                    </Tooltip>
                                </TooltipProvider>
                                <DropdownMenuContent align="end">
                                    <DropdownMenuItem onClick={() => changeCardStyle('grid')}>
                                        <LayoutGrid className="mr-2" size={18}/>
                                        Grid View
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => changeCardStyle('list')}>
                                        <List className="mr-2" size={18}/>
                                        List View
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => changeCardStyle('masonry')}>
                                        <Grid3x3 className="mr-2" size={18}/>
                                        Masonry View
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
                                    <p>Search</p>
                                </TooltipContent>
                            </Tooltip>
                        </TooltipProvider>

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
                                                <div className="flex items-center">
                                                    <img src="/logo.png" alt="News Engine" className="h-8"/>
                                                    <span className="ml-2 font-bold">News Engine</span>
                                                </div>
                                                <Button variant="ghost" size="icon"
                                                        onClick={() => setIsMobileMenuOpen(false)}>
                                                    <X size={18}/>
                                                </Button>
                                            </div>
                                            <div className="flex items-center gap-2 px-1">
                                                <UserCircle size={40} className="text-gray-400"/>
                                                <div>
                                                    <p className="font-medium">News Reader</p>
                                                    <p className="text-sm text-gray-500 dark:text-gray-400">
                                                        {preferences.language} · {preferences.country}
                                                    </p>
                                                </div>
                                            </div>
                                        </div>
                                        <nav className="flex-grow py-4">
                                            <ul className="space-y-1">
                                                {navLinks.map((link) => (
                                                    <li key={link.path}>
                                                        <Link
                                                            to={link.path}
                                                            className={`flex items-center px-4 py-3 rounded-md ${
                                                                location.pathname === link.path
                                                                    ? 'bg-blue-50 text-blue-600 dark:bg-gray-700 dark:text-blue-400'
                                                                    : 'text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-700'
                                                            }`}
                                                            onClick={() => setIsMobileMenuOpen(false)}
                                                        >
                                                            {link.icon}
                                                            <span className="ml-3">{link.label}</span>
                                                        </Link>
                                                    </li>
                                                ))}

                                                {customerData?.subscription?.status === "active" ? (
                                                    <li>
                                                        <Link to="/subscription"
                                                              className="flex items-center px-4 py-3 rounded-md"
                                                              onClick={() => setIsMobileMenuOpen(false)}
                                                        >
                                                            <Button
                                                                variant={isSubscriptionPage ? 'outline' : 'default'}
                                                                size="sm"
                                                                className="border-news-yellow text-news-yellow hover:bg-news-yellow/10 bg-transparent"
                                                            >
                                                                <Crown className="h-8 w-8 text-news-yellow"/>
                                                                <span
                                                                    className="ml-3 text-news-yellow">Subscription</span>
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
                                                                className="border-news-yellow text-news-yellow hover:bg-news-yellow/10 bg-transparent"
                                                            >
                                                                <Crown className="h-8 w-8 text-news-yellow"/>
                                                                <span className="ml-3 text-news-yellow">Upgrade</span>
                                                            </Button>
                                                        </Link>
                                                    </li>
                                                )}

                                            </ul>
                                        </nav>
                                        <div className="border-t py-4 space-y-2">
                                            <Button
                                                variant="outline"
                                                className="w-full justify-start"
                                                onClick={toggleDarkMode}
                                            >
                                                {preferences.darkMode ? <Sun className="mr-2" size={18}/> :
                                                    <MoonStar className="mr-2" size={18}/>}
                                                {preferences.darkMode ? 'Light Mode' : 'Dark Mode'}
                                            </Button>
                                            {location.pathname === '/' && (
                                                <div className="px-4 py-2">
                                                    <p className="text-sm font-medium mb-2">View Style</p>
                                                    <div className="flex gap-2">
                                                        <Button
                                                            variant={preferences.cardStyle === 'grid' ? 'default' : 'outline'}
                                                            size="sm"
                                                            onClick={() => changeCardStyle('grid')}
                                                        >
                                                            <LayoutGrid size={16}/>
                                                        </Button>
                                                        <Button
                                                            variant={preferences.cardStyle === 'list' ? 'default' : 'outline'}
                                                            size="sm"
                                                            onClick={() => changeCardStyle('list')}
                                                        >
                                                            <List size={16}/>
                                                        </Button>
                                                        <Button
                                                            variant={preferences.cardStyle === 'masonry' ? 'default' : 'outline'}
                                                            size="sm"
                                                            onClick={() => changeCardStyle('masonry')}
                                                        >
                                                            <Grid3x3 size={16}/>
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

            {/* Main Content */}
            <main className="flex-grow container mx-auto px-4 py-6">
                {children}
            </main>

            {/* Footer */}
            <footer className="bg-white dark:bg-gray-800 py-6 border-t border-gray-200 dark:border-gray-700">
                <div className="container mx-auto px-4 flex flex-col md:flex-row justify-between items-center">
                    <div className="mb-4 md:mb-0">
                        <img src="/logo.png" alt="News Engine" className="h-8"/>
                        <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
                            Your global news aggregator
                        </p>
                    </div>
                    <div className="flex flex-col md:flex-row gap-4 md:gap-8">
                        <Link to="/"
                              className="text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white">Home</Link>
                        <Link to="/about"
                              className="text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white">About
                            Us</Link>
                        <Link to="/contact"
                              className="text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white">Contact</Link>
                        <Link to="/privacy"
                              className="text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white">Privacy
                            Policy</Link>
                    </div>
                </div>
                <div
                    className="container mx-auto px-4 mt-4 pt-4 border-t border-gray-200 dark:border-gray-700 text-center text-sm text-gray-600 dark:text-gray-400">
                    © {new Date().getFullYear()} News Engine. All rights reserved.
                </div>
            </footer>
        </div>
    );
};

export default Layout;
