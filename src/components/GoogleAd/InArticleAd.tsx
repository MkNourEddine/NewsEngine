import {useEffect} from "react";

export default function InArticleAd() {
    useEffect(() => {
        try {
            (window.adsbygoogle = window.adsbygoogle || []).push({});
        } catch (e) {
            console.error("AdSense error", e);
        }
    }, []);

    return (
        <ins
            className="adsbygoogle"
            style={{display: "block", textAlign: "center"}}
            data-ad-client="ca-pub-0000000000000000"
            data-ad-slot="0000000000"
            data-ad-format="fluid"
            data-ad-layout="in-article"
        ></ins>
    );
}
