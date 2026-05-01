import {useLocation} from "react-router-dom";
import React, {useEffect} from "react";
import {Helmet} from "react-helmet-async";
import Layout from "@/components/Layout.tsx";
import {t} from "@/i18n";

const appUrl = import.meta.env.VITE_APP_URL;

const NotFound = () => {
    const {pathname} = useLocation();
    const canonical = `${appUrl}${pathname}`;

    useEffect(() => {
        console.error(
            "404 Error: User attempted to access non-existent route:",
            pathname
        );
    }, [pathname]);

    return (
        <Layout>
            <Helmet>
                <title>{t('meta.notFoundTitle')}</title>

                <link rel="canonical" href={canonical}/>
                <meta property="og:url" content={canonical}/>
                <meta property="og:title" content={t('meta.notFoundTitle')}/>
                <meta name="twitter:title" content={t('meta.notFoundTitle')}/>
            </Helmet>

            <div className="min-h-screen flex items-center justify-center prose dark:prose-invert">
                <div className="text-center">
                    <h1 className="text-4xl font-bold mb-4">{t('notFound.code')}</h1>
                    <p className="text-xl text-gray-600 mb-4">{t('notFound.title')}</p>
                    <a href="/" className="text-blue-500 hover:text-blue-700 underline">
                        {t('notFound.goHome')}
                    </a>
                </div>
            </div>
        </Layout>
    );
};

export default NotFound;
