import React, {useRef, useEffect} from "react";
import {Globe} from "lucide-react";
import {t, isRTL} from "@/i18n";
import {LANGUAGE_CONFIGS} from "@/constants/languageFilter";

interface LanguageFilterProps {
    selectedLang: string | null;
    onSelectLang: (langCode: string | null) => void;
    className?: string;
}

const LanguageFilter: React.FC<LanguageFilterProps> = ({
    selectedLang,
    onSelectLang,
    className = "",
}) => {
    const containerRef = useRef<HTMLDivElement>(null);

    // Scroll active chip into view when selectedLang changes
    useEffect(() => {
        if (!containerRef.current) return;
        const activeBtn = containerRef.current.querySelector('[data-active="true"]');
        if (activeBtn) {
            activeBtn.scrollIntoView({
                behavior: "smooth",
                block: "nearest",
                inline: "nearest",
            });
        }
    }, [selectedLang]);

    // Enable horizontal scrolling with mouse wheel
    useEffect(() => {
        const el = containerRef.current;
        if (!el) return;

        const handleWheel = (e: WheelEvent) => {
            if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
                e.preventDefault();
                el.scrollLeft += e.deltaY;
            }
        };

        el.addEventListener("wheel", handleWheel, {passive: false});
        return () => el.removeEventListener("wheel", handleWheel);
    }, []);

    const isAllActive = selectedLang === null;
    const allLabel = t("common.all") || "All";

    return (
        <div
            className={`lang-filter-bar ${className}`}
            role="navigation"
            aria-label="Filter articles by language"
        >
            <div className="lang-filter-inner">
                <div
                    ref={containerRef}
                    className="lang-filter-track"
                >
                    {/* "All" language button */}
                    <button
                        type="button"
                        data-active={isAllActive ? "true" : "false"}
                        onClick={() => onSelectLang(null)}
                        className={`lang-chip ${isAllActive ? "lang-chip--active" : ""} ${
                            isRTL ? "font-arabic" : ""
                        }`}
                        title={allLabel}
                    >
                        <Globe className="h-3.5 w-3.5 shrink-0 text-current opacity-85" />
                        <span className="lang-chip-label">{allLabel}</span>
                    </button>

                    {/* Dynamic Language buttons derived from LANGUAGE_CONFIGS */}
                    {LANGUAGE_CONFIGS.map((item) => {
                        const isActive = selectedLang === item.code;
                        const isArabic = item.code === "ar";

                        return (
                            <button
                                key={item.code}
                                type="button"
                                data-active={isActive ? "true" : "false"}
                                onClick={() => onSelectLang(item.code)}
                                className={`lang-chip ${isActive ? "lang-chip--active" : ""} ${
                                    isArabic ? "lang-chip--arabic font-arabic" : ""
                                }`}
                                dir={item.dir || "ltr"}
                                title={item.name}
                            >
                                <img
                                    src={item.flag}
                                    alt=""
                                    className="lang-chip-flag"
                                    loading="lazy"
                                />
                                <span className="lang-chip-label">{item.name}</span>
                            </button>
                        );
                    })}
                </div>
            </div>
        </div>
    );
};

export default LanguageFilter;
