import React from "react";
import {LayoutDashboard, LayoutGrid, List} from "lucide-react";
import {Button} from "@/components/ui/button";
import {
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
} from "@/components/ui/tooltip";
import type {CardStyle} from "@/lib/storage/preferences";
import {t} from "@/i18n";

interface CardLayoutToggleProps {
    value: CardStyle;
    onChange: (value: CardStyle) => void;
    className?: string;
    size?: "sm" | "default";
}

export const CardLayoutToggle: React.FC<CardLayoutToggleProps> = ({
    value,
    onChange,
    className = "",
    size = "sm",
}) => {
    const isSmall = size === "sm";
    const buttonSize = isSmall ? "h-7 w-7 p-0" : "h-9 w-9 p-0";
    const iconSize = isSmall ? 14 : 16;

    const options: Array<{
        style: CardStyle;
        label: string;
        icon: React.ReactNode;
    }> = [
        {
            style: "masonry",
            label: t("layout.masonryView"),
            icon: <LayoutDashboard size={iconSize} />,
        },
        {
            style: "grid",
            label: t("layout.gridView"),
            icon: <LayoutGrid size={iconSize} />,
        },
        {
            style: "list",
            label: t("layout.listView"),
            icon: <List size={iconSize} />,
        },
    ];

    return (
        <TooltipProvider delayDuration={200}>
            <div
                className={`inline-flex items-center rounded-lg border border-slate-200/80 dark:border-slate-800 bg-slate-100/70 dark:bg-slate-900/70 p-0.5 shadow-sm backdrop-blur-sm ${className}`}
                role="group"
                aria-label={t("layout.changeView")}
            >
                {options.map((opt) => {
                    const isActive = value === opt.style;
                    return (
                        <Tooltip key={opt.style}>
                            <TooltipTrigger asChild>
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => onChange(opt.style)}
                                    className={`${buttonSize} rounded-md transition-all ${
                                        isActive
                                            ? "bg-white dark:bg-slate-800 text-blue-600 dark:text-blue-400 shadow-sm font-semibold hover:bg-white dark:hover:bg-slate-800"
                                            : "text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
                                    }`}
                                    aria-pressed={isActive}
                                    aria-label={opt.label}
                                >
                                    {opt.icon}
                                </Button>
                            </TooltipTrigger>
                            <TooltipContent side="bottom">
                                <p className="text-xs">{opt.label}</p>
                            </TooltipContent>
                        </Tooltip>
                    );
                })}
            </div>
        </TooltipProvider>
    );
};

export default CardLayoutToggle;
