import Layout from "@/components/Layout"
import {Newspaper, Globe, Bell, Search, Clock, Zap, Smartphone, Download, Star} from "lucide-react"
import {Helmet} from "react-helmet-async";
import React from "react";
import {useLocation} from "react-router-dom";

const appUrl = import.meta.env.VITE_APP_URL;

const AboutPage = () => {
    const {pathname} = useLocation();
    const canonical = `${appUrl}${pathname}`;

    return (
        <Layout>

            <Helmet>
                <title>About Us | News Engine</title>

                <link rel="canonical" href={canonical}/>
                <meta property="og:url" content={canonical}/>
                <meta name="description"
                      content="Learn about News Engine - a modern multilingual news aggregator platform with real-time updates, customizable sources, and AI-powered search."/>
                <meta name="keywords"
                      content="about news engine, news aggregator platform, multilingual news app, real-time news delivery, customizable news sources, personalized news feed"/>
                <meta property="og:title" content="About Us | News Engine"/>
                <meta property="og:description"
                      content="Learn about News Engine - a modern multilingual news aggregator platform with real-time updates, customizable sources, and AI-powered search."/>
                <meta name="twitter:title" content="About Us | News Engine"/>
                <meta name="twitter:description"
                      content="Learn about News Engine - a modern multilingual news aggregator platform with real-time updates, customizable sources, and AI-powered search."/>
            </Helmet>

            <div className="max-w-4xl mx-auto">
                <section className="mb-12">
                    <h1 className="text-3xl font-bold mb-4">About News Engine</h1>
                    <p className="text-lg text-gray-700 dark:text-gray-300 mb-6">
                        News Engine is a modern news aggregation platform designed to bring you the latest news from
                        diverse sources
                        around the world in one streamlined experience.
                    </p>

                    <div className="flex justify-center mb-8">
                        <img src="/logo.png" alt="News Engine Logo" className="h-32"/>
                    </div>

                    <p className="text-gray-700 dark:text-gray-300">
                        Our mission is to make news consumption efficient, personalized, and accessible to everyone.
                        With News
                        Engine, you can stay informed with content tailored to your interests and preferences.
                    </p>
                </section>

                <section className="mb-12">
                    <h2 className="text-2xl font-bold mb-6">Key Features</h2>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
                            <div className="flex items-center mb-4">
                                <Globe className="text-blue-600 mr-3" size={24}/>
                                <h3 className="text-xl font-semibold">Global Coverage</h3>
                            </div>
                            <p className="text-gray-700 dark:text-gray-300">
                                Access news from multiple countries and languages, all in one platform.
                            </p>
                        </div>

                        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
                            <div className="flex items-center mb-4">
                                <Bell className="text-purple-600 mr-3" size={24}/>
                                <h3 className="text-xl font-semibold">Keyword Alerts</h3>
                            </div>
                            <p className="text-gray-700 dark:text-gray-300">
                                Set up notifications for topics that matter to you with custom keywords.
                            </p>
                        </div>

                        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
                            <div className="flex items-center mb-4">
                                <Newspaper className="text-green-600 mr-3" size={24}/>
                                <h3 className="text-xl font-semibold">Customizable Sources</h3>
                            </div>
                            <p className="text-gray-700 dark:text-gray-300">
                                Select your preferred news sources and organize your personal news feed.
                            </p>
                        </div>

                        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
                            <div className="flex items-center mb-4">
                                <Search className="text-red-600 mr-3" size={24}/>
                                <h3 className="text-xl font-semibold">Advanced Search</h3>
                            </div>
                            <p className="text-gray-700 dark:text-gray-300">
                                Find specific news with our powerful search functionality across all content.
                            </p>
                        </div>

                        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
                            <div className="flex items-center mb-4">
                                <Clock className="text-yellow-600 mr-3" size={24}/>
                                <h3 className="text-xl font-semibold">Real-time Updates</h3>
                            </div>
                            <p className="text-gray-700 dark:text-gray-300">
                                Stay up-to-date with real-time news delivery from your favorite sources.
                            </p>
                        </div>

                        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
                            <div className="flex items-center mb-4">
                                <Zap className="text-orange-600 mr-3" size={24}/>
                                <h3 className="text-xl font-semibold">Fast Performance</h3>
                            </div>
                            <p className="text-gray-700 dark:text-gray-300">
                                Enjoy a seamless reading experience with our optimized application.
                            </p>
                        </div>
                    </div>
                </section>

                <section className="mb-12">
                    <h2 className="text-2xl font-bold mb-6">Our Story</h2>
                    <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
                        <p className="text-gray-700 dark:text-gray-300 mb-4">
                            News Engine was created with a vision to transform how people consume news in the digital
                            age. In a world
                            of information overload, we wanted to build a platform that cuts through the noise and
                            delivers what
                            matters most to each reader.
                        </p>
                        <p className="text-gray-700 dark:text-gray-300 mb-4">
                            Our team of passionate developers and news enthusiasts worked together to build an
                            intuitive, reliable,
                            and customizable news aggregator that respects user preferences and delivers quality content
                            from trusted
                            sources.
                        </p>
                        <p className="text-gray-700 dark:text-gray-300">
                            Today, News Engine continues to evolve, constantly improving to better serve our users'
                            needs and enhance
                            the news reading experience.
                        </p>
                    </div>
                </section>

                <section className="mb-12">
                    <h2 className="text-2xl font-bold mb-6">Download Our Mobile App</h2>
                    <div
                        className="bg-gradient-to-r from-blue-50 to-purple-50 dark:from-gray-800 dark:to-gray-700 p-8 rounded-lg shadow-md">
                        <div className="flex flex-col md:flex-row items-center gap-8">
                            <div className="flex-1">
                                <div className="flex items-center mb-4">
                                    <Smartphone className="text-blue-600 mr-3" size={32}/>
                                    <h3 className="text-2xl font-semibold">News Engine Mobile</h3>
                                </div>
                                <p className="text-gray-700 dark:text-gray-300 mb-6">
                                    Take your news experience on the go with our feature-rich mobile application. Get
                                    instant
                                    notifications, offline reading, and a seamless mobile-optimized interface.
                                </p>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
                                    <div className="flex items-center">
                                        <Star className="text-yellow-500 mr-2" size={16}/>
                                        <span
                                            className="text-sm text-gray-600 dark:text-gray-400">Offline Reading</span>
                                    </div>
                                    <div className="flex items-center">
                                        <Star className="text-yellow-500 mr-2" size={16}/>
                                        <span
                                            className="text-sm text-gray-600 dark:text-gray-400">Push Notifications</span>
                                    </div>
                                    <div className="flex items-center">
                                        <Star className="text-yellow-500 mr-2" size={16}/>
                                        <span
                                            className="text-sm text-gray-600 dark:text-gray-400">Dark Mode Support</span>
                                    </div>
                                    <div className="flex items-center">
                                        <Star className="text-yellow-500 mr-2" size={16}/>
                                        <span
                                            className="text-sm text-gray-600 dark:text-gray-400">Gesture Navigation</span>
                                    </div>
                                </div>

                                <div className="flex flex-col sm:flex-row gap-4">
                                    <a
                                        href="/news-engine.apk"
                                        download
                                        className="inline-flex items-center justify-center bg-green-600 text-white px-6 py-3 rounded-lg hover:bg-green-700 transition-colors font-semibold"
                                    >
                                        <Download className="mr-2" size={20}/>
                                        Download APK
                                    </a>
                                    <div className="text-sm text-gray-600 dark:text-gray-400 flex items-center">
                                        <span>Version 25.11.16 • 41 MB • Android 6.0+</span>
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
                                <strong>Note:</strong> Since this APK is not from Google Play Store, you may need to
                                enable "Install
                                from unknown sources" in your Android settings.
                            </p>
                        </div>
                    </div>
                </section>

                <section>
                    <h2 className="text-2xl font-bold mb-6">Contact Us</h2>
                    <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
                        <p className="text-gray-700 dark:text-gray-300 mb-4">
                            We value your feedback and suggestions. If you have any questions or comments about News
                            Engine, please
                            don't hesitate to reach out to us.
                        </p>

                        <div className="space-y-2">
                            <p className="text-gray-700 dark:text-gray-300">
                                <span className="font-semibold">Email:</span> support@newsengine.co
                            </p>
                            <p className="text-gray-700 dark:text-gray-300">
                                <span className="font-semibold">Website:</span> newsengine.co
                            </p>
                        </div>

                        <div className="mt-6">
                            <a
                                href="/contact"
                                className="inline-block bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors"
                            >
                                Contact Form
                            </a>
                        </div>
                    </div>
                </section>
            </div>
        </Layout>
    )
}

export default AboutPage
