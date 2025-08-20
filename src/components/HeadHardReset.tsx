import {useLayoutEffect} from "react";

/**
 * Removes static head tags so Helmet can fully control them.
 * Only removes tags that do NOT have data-rh="true" (i.e., not created by Helmet).
 */
export default function HeadHardReset() {
    useLayoutEffect(() => {
        const head = document.head;
        const isHelmet = (el: Element) => el.getAttribute("data-rh") === "true";

        // Selectors for EXACTLY what you want to reset
        const selectors = [
            "title",                              // <title>
            'meta[name="description"]',           // meta description
            'meta[name="author"]',                // author
            'link[rel="canonical"]',              // canonical
            'meta[property^="og:"]',              // all Open Graph, incl width/height/alt
            'meta[name^="twitter:"]',             // all Twitter tags
        ];

        selectors.forEach((sel) => {
            head.querySelectorAll(sel).forEach((el) => {
                if (!isHelmet(el)) el.remove();
            });
        });
    }, []);

    return null;
}
