import Layout from "@/components/Layout"
import {Newspaper, Globe, Bell, Search, Clock, Zap, Smartphone, Download, Star} from "lucide-react"
import {Helmet} from "react-helmet-async";
import {t} from '@/i18n';
import React from "react";
import {useLocation} from "react-router-dom";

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

                <section className="mb-12">
                    <h2 className="text-2xl font-bold mb-6">{t('about.downloadTitle')}</h2>
                    <div
                        className="bg-gradient-to-r from-blue-50 to-purple-50 dark:from-gray-800 dark:to-gray-700 p-8 rounded-lg shadow-md">
                        <div className="flex flex-col md:flex-row items-center gap-8">
                            <div className="flex-1">
                                <div className="flex items-center gap-3 mb-4">
                                    <Smartphone className="text-blue-600" size={32}/>
                                    <h3 className="text-2xl font-semibold">{t('about.downloadAppName')}</h3>
                                </div>
                                <p className="text-gray-700 dark:text-gray-300 mb-6">
                                    {t('about.downloadDesc')}
                                </p>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
                                    <div className="flex items-center gap-2">
                                        <Star className="text-yellow-500" size={16}/>
                                        <span
                                            className="text-sm text-gray-600 dark:text-gray-400">{t('about.downloadFeature1')}</span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <Star className="text-yellow-500" size={16}/>
                                        <span
                                            className="text-sm text-gray-600 dark:text-gray-400">{t('about.downloadFeature2')}</span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <Star className="text-yellow-500" size={16}/>
                                        <span
                                            className="text-sm text-gray-600 dark:text-gray-400">{t('about.downloadFeature3')}</span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <Star className="text-yellow-500" size={16}/>
                                        <span
                                            className="text-sm text-gray-600 dark:text-gray-400">{t('about.downloadFeature4')}</span>
                                    </div>
                                </div>

                                <div className="flex flex-col sm:flex-row gap-4">
                                    <a
                                        href="/news-engine.apk"
                                        download
                                        className="inline-flex items-center justify-center gap-2 bg-green-600 text-white px-6 py-3 rounded-lg hover:bg-green-700 transition-colors font-semibold"
                                    >
                                        <Download size={20}/>
                                        {t('about.downloadButton')}
                                    </a>
                                    <div className="text-sm text-gray-600 dark:text-gray-400 flex items-center">
                                        <span>{t('about.downloadVersion')}</span>
                                    </div>
                                </div>
                            </div>

                            <div className="flex-shrink-0">
                                <div className="relative">
                                    <div className="w-48 h-96 bg-gray-900 rounded-3xl p-2 shadow-2xl">
                                        <div className="w-full h-full bg-white rounded-2xl overflow-hidden">
                                            <img
                                                src="/screenshot.jpg"
                                                alt="News Engine Mobile App Screenshot"
                                                className="w-full h-full object-cover"
                                            />
                                        </div>
                                    </div>
                                    <div
                                        className="absolute -top-2 left-1/2 transform -translate-x-1/2 w-16 h-1 bg-gray-800 rounded-full"></div>
                                </div>
                            </div>
                        </div>

                        <div
                            className="mt-6 p-4 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg">
                            <p className="text-sm text-yellow-800 dark:text-yellow-200">
                                <strong>{t('about.downloadNote')}</strong>
                            </p>
                        </div>
                    </div>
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
