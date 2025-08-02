import {useLocation} from "react-router-dom";
import React, {useEffect} from "react";
import {Helmet} from "react-helmet-async";
import Layout from "@/components/Layout.tsx";

const NotFound = () => {
    const location = useLocation();

    useEffect(() => {
        console.error(
            "404 Error: User attempted to access non-existent route:",
            location.pathname
        );
    }, [location.pathname]);

    return (
        <Layout>
            <Helmet>
                <title>Page Not Found | News Engine</title>

                <meta property="og:title" content="Page Not Found | News Engine"/>
                <meta name="twitter:title" content="Page Not Found | News Engine"/>
            </Helmet>

            <div className="min-h-screen flex items-center justify-center prose dark:prose-invert">
                <div className="text-center">
                    <h1 className="text-4xl font-bold mb-4">404</h1>
                    <p className="text-xl text-gray-600 mb-4">Oops! Page not found</p>
                    <a href="/" className="text-blue-500 hover:text-blue-700 underline">
                        Return to Home
                    </a>
                </div>
            </div>
        </Layout>
    );
};

export default NotFound;
