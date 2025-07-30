import {useEffect} from "react";

export default function InFeedAdList() {
    useEffect(() => {
        try {
            (window.adsbygoogle = window.adsbygoogle || []).push({});
        } catch (err) {
            console.warn("Adsbygoogle error", err);
        }
    }, []);

    return (
        <ins
            className="adsbygoogle"
            style={{display: "block"}}
            data-ad-client="ca-pub-0000000000000000"
            data-ad-slot="0000000000"
            data-ad-format="fluid"
            data-ad-layout-key="-fb+5w+4e-db+86"
        ></ins>
    );
}
