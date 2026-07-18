import React, {useState, useRef, useEffect} from "react";
import {Globe} from "lucide-react";
import {currentLang, languages, type LangMeta} from "@/i18n";
import {t} from "@/i18n";
import {useToast} from "@/hooks/use-toast";

const LanguageSwitcher: React.FC = () => {
    const [open, setOpen] = useState(false);
    const ref = useRef<HTMLDivElement>(null);
    const {toast} = useToast();

    // Close on outside click
    useEffect(() => {
        const handler = (e: MouseEvent) => {
            if (ref.current && !ref.current.contains(e.target as Node)) {
                setOpen(false);
            }
        };
        document.addEventListener("mousedown", handler);
        return () => document.removeEventListener("mousedown", handler);
    }, []);

    // Close on Escape
    useEffect(() => {
        const handler = (e: KeyboardEvent) => {
            if (e.key === "Escape") setOpen(false);
        };
        document.addEventListener("keydown", handler);
        return () => document.removeEventListener("keydown", handler);
    }, []);

    const handleSelect = (lang: LangMeta) => {
        if (lang.code === currentLang) {
            setOpen(false);
            return;
        }
        localStorage.setItem("news_engine_lang", lang.code);

        const host = window.location.hostname;
        const isLocal = host === "localhost" || host === "127.0.0.1" || host.startsWith("192.168.") || host.startsWith("10.") || host.startsWith("172.");

        if (isLocal) {
            toast({
                title: "Local Development Mode",
                description: `To test the ${lang.name} version, please start the dev server using: npm run dev:${lang.code}`,
                variant: "destructive"
            });
            setOpen(false);
            return;
        }

        const cookieDomain = host.includes("newsengine.co") ? "domain=.newsengine.co;" : "";
        document.cookie = `news_engine_lang=${lang.code}; ${cookieDomain} path=/; max-age=31536000`;

        // Navigate to the same path on the target subdomain, passing setLang to sync cross-domain localStorage
        const url = new URL(`https://${lang.domain}${window.location.pathname}${window.location.search}`);
        url.searchParams.set("setLang", lang.code);
        window.location.href = url.toString();
    };

    const current = languages.find(l => l.code === currentLang)!;

    return (
        <div ref={ref} className="lang-switcher">
            <button
                onClick={() => setOpen(prev => !prev)}
                className="lang-switcher-trigger"
                aria-label={t("lang.switchLabel")}
                aria-expanded={open}
                title={t("lang.switchLabel")}
            >
                <Globe className="h-4 w-4"/>
                <img src={current.flag} alt="" className="lang-switcher-flag"/>
            </button>

            {open && (
                <div className="lang-switcher-dropdown">
                    {languages.map(lang => (
                        <button
                            key={lang.code}
                            onClick={() => handleSelect(lang)}
                            className={`lang-switcher-option ${
                                lang.code === currentLang ? "lang-switcher-option-active" : ""
                            }`}
                        >
                            <img src={lang.flag} alt="" className="lang-switcher-flag"/>
                            <span className="lang-switcher-name">{lang.name}</span>
                            {lang.code === currentLang && (
                                <span className="lang-switcher-check">✓</span>
                            )}
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
};

export default LanguageSwitcher;
