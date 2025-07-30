import {useEffect} from "react";


export default function InFeedAdGrid() {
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
            style={{display: "block"}}
            data-ad-client="ca-pub-0000000000000000"
            data-ad-slot="0000000000"
            data-ad-format="fluid"
            data-ad-layout-key="-6t+ed+2i-1n-4w"
        ></ins>
    );
}
