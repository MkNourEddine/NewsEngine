import React, {useEffect, useMemo, useState} from "react";

export interface MasonryColumnsConfig {
    default?: number; // < 640px
    sm?: number;      // >= 640px
    md?: number;      // >= 768px
    lg?: number;      // >= 1024px
    xl?: number;      // >= 1280px
    '2xl'?: number;   // >= 1536px
}

interface MasonryLayoutProps {
    children: React.ReactNode;
    columns?: MasonryColumnsConfig;
    gapClassName?: string;
    className?: string;
}

const DEFAULT_COLUMNS: MasonryColumnsConfig = {
    default: 1,
    sm: 2,
    lg: 3,
    xl: 3,
    '2xl': 3,
};

function getColumnCount(config: MasonryColumnsConfig): number {
    if (typeof window === "undefined") return config.default || 1;
    const width = window.innerWidth;

    if (width >= 1536 && config['2xl'] !== undefined) return config['2xl'];
    if (width >= 1280 && config.xl !== undefined) return config.xl;
    if (width >= 1024 && config.lg !== undefined) return config.lg;
    if (width >= 768 && config.md !== undefined) return config.md;
    if (width >= 640 && config.sm !== undefined) return config.sm;
    return config.default || 1;
}

/**
 * Horizontal Masonry Layout
 * Arranges uneven cards in rows from left to right (child i placed in column i % columnCount),
 * allowing columns to pack tightly vertically with no awkward forced row-height gaps.
 */
export const MasonryLayout: React.FC<MasonryLayoutProps> = ({
    children,
    columns = DEFAULT_COLUMNS,
    gapClassName = "gap-4 sm:gap-6",
    className = "",
}) => {
    const [numCols, setNumCols] = useState<number>(() => getColumnCount(columns));

    useEffect(() => {
        const updateColumns = () => {
            const calculated = getColumnCount(columns);
            setNumCols(calculated);
        };

        updateColumns();
        window.addEventListener("resize", updateColumns);
        return () => window.removeEventListener("resize", updateColumns);
    }, [columns]);

    // Flatten children into a valid array of React elements
    const childArray = useMemo(() => {
        return React.Children.toArray(children).filter(Boolean);
    }, [children]);

    // Distribute children row-by-row from left to right
    // Child 0 -> Col 0, Child 1 -> Col 1, Child 2 -> Col 2
    // Child 3 -> Col 0, Child 4 -> Col 1, Child 5 -> Col 2
    const columnBuckets = useMemo(() => {
        const buckets: React.ReactNode[][] = Array.from(
            {length: Math.max(1, numCols)},
            () => []
        );

        childArray.forEach((child, index) => {
            const columnIndex = index % numCols;
            buckets[columnIndex].push(child);
        });

        return buckets;
    }, [childArray, numCols]);

    // If single column (mobile or constrained), render direct column
    if (numCols <= 1) {
        return (
            <div className={`card-masonry flex flex-col ${gapClassName} ${className}`}>
                {childArray}
            </div>
        );
    }

    return (
        <div
            className={`card-masonry flex items-start ${gapClassName} ${className}`}
            data-masonry-cols={numCols}
        >
            {columnBuckets.map((bucketItems, colIndex) => (
                <div
                    key={`masonry-col-${colIndex}`}
                    className={`flex-1 min-w-0 flex flex-col ${gapClassName}`}
                >
                    {bucketItems}
                </div>
            ))}
        </div>
    );
};

export default MasonryLayout;
