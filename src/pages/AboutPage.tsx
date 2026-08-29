import Layout from "@/components/Layout"
import {Newspaper, Globe, Bell, Search, Clock, Zap} from "lucide-react"
import {Helmet} from "react-helmet-async";
import {t} from '@/i18n';
import React from "react";
import {useLocation} from "react-router-dom";
import AppPromoBanner from "@/components/AppPromoBanner";

const appUrl = import.meta.env.VITE_APP_URL;

const AboutPage = () => {
    const {pathname} = useLocation();
    const canonical = `${appUrl}${pathname}`;

    return (
        <Layout>

            <Helmet>
                <title>{t('meta.aboutTitle')}</title>

                <link rel="canonical" href={canonical}/>
                <meta property="og:url" content={canonical}/>
                <meta name="description" content={t('about.heroDesc')}/>
                <meta name="keywords"
                      content="about news engine, news aggregator platform, multilingual news app, real-time news delivery, customizable news sources, personalized news feed"/>
                <meta property="og:title" content={t('meta.aboutTitle')}/>
                <meta property="og:description" content={t('about.heroDesc')}/>
                <meta name="twitter:title" content={t('meta.aboutTitle')}/>
                <meta name="twitter:description" content={t('about.heroDesc')}/>
            </Helmet>

            <div className="max-w-4xl mx-auto">
                <section className="mb-12">
                    <h1 className="text-3xl font-bold mb-4">{t('about.title')}</h1>
                    <p className="text-lg text-gray-700 dark:text-gray-300 mb-6">
                        {t('about.heroDesc')}
                    </p>

                    <div className="flex justify-center mb-8">
                        <img src="/logo.png" alt="News Engine Logo" className="h-32"/>
                    </div>

                    <p className="text-gray-700 dark:text-gray-300">
                        {t('about.missionDesc')}
                    </p>
                </section>

                <section className="mb-12">
                    <h2 className="text-2xl font-bold mb-6">{t('about.techTitle')}</h2>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
                            <div className="flex items-center gap-3 mb-4">
                                <Globe className="text-blue-600" size={24}/>
                                <h3 className="text-xl font-semibold">{t('about.feature1Title')}</h3>
                            </div>
                            <p className="text-gray-700 dark:text-gray-300">
                                {t('about.feature1Desc')}
                            </p>
                        </div>

                        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
                            <div className="flex items-center gap-3 mb-4">
                                <Bell className="text-purple-600" size={24}/>
                                <h3 className="text-xl font-semibold">{t('about.feature3Title')}</h3>
                            </div>
                            <p className="text-gray-700 dark:text-gray-300">
                                {t('about.feature3Desc')}
                            </p>
                        </div>

                        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
                            <div className="flex items-center gap-3 mb-4">
                                <Newspaper className="text-green-600" size={24}/>
                                <h3 className="text-xl font-semibold">{t('about.feature4Title')}</h3>
                            </div>
                            <p className="text-gray-700 dark:text-gray-300">
                                {t('about.feature4Desc')}
                            </p>
                        </div>

                        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
                            <div className="flex items-center gap-3 mb-4">
                                <Search className="text-red-600" size={24}/>
                                <h3 className="text-xl font-semibold">{t('search.title')}</h3>
                            </div>
                            <p className="text-gray-700 dark:text-gray-300">
                                {t('search.smartSearchDesc')}
                            </p>
                        </div>

                        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
                            <div className="flex items-center gap-3 mb-4">
                                <Clock className="text-yellow-600" size={24}/>
                                <h3 className="text-xl font-semibold">{t('about.feature2Title')}</h3>
                            </div>
                            <p className="text-gray-700 dark:text-gray-300">
                                {t('about.feature2Desc')}
                            </p>
                        </div>

                        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
                            <div className="flex items-center gap-3 mb-4">
                                <Zap className="text-orange-600" size={24}/>
                                <h3 className="text-xl font-semibold">{t('about.ctaTitle')}</h3>
                            </div>
                            <p className="text-gray-700 dark:text-gray-300">
                                {t('about.techDesc')}
                            </p>
                        </div>
                    </div>
                </section>

                <section className="mb-12">
                    <h2 className="text-2xl font-bold mb-6">{t('about.missionTitle')}</h2>
                    <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
                        <p className="text-gray-700 dark:text-gray-300 mb-4">
                            {t('about.missionParagraph1')}
                        </p>
                        <p className="text-gray-700 dark:text-gray-300 mb-4">
                            {t('about.missionParagraph2')}
                        </p>
                        <p className="text-gray-700 dark:text-gray-300">
                            {t('about.missionParagraph3')}
                        </p>
                    </div>
                </section>

                <section id="mobile-app" className="mb-12 scroll-mt-20">
                    <h2 className="text-2xl font-bold mb-6">{t('about.mobileAppTitle')}</h2>
                    <p className="text-gray-700 dark:text-gray-300 mb-4">
                        {t('about.mobileAppDesc')}
                    </p>
                    <AppPromoBanner/>
                </section>

                <section>
                    <h2 className="text-2xl font-bold mb-6">{t('contact.title')}</h2>
                    <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
                        <p className="text-gray-700 dark:text-gray-300 mb-4">
                            {t('about.contactDesc')}
                        </p>

                        <div className="space-y-2">
                            <p className="text-gray-700 dark:text-gray-300">
                                <span className="font-semibold">{t('about.contactEmail')}</span> support@newsengine.co
                            </p>
                            <p className="text-gray-700 dark:text-gray-300">
                                <span className="font-semibold">{t('about.contactWebsite')}</span> newsengine.co
                            </p>
                        </div>

                        <div className="mt-6">
                            <a
                                href="/contact"
                                className="inline-block bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors"
                            >
                                {t('about.contactFormLink')}
                            </a>
                        </div>
                    </div>
                </section>
            </div>
        </Layout>
    )
}

export default AboutPage
