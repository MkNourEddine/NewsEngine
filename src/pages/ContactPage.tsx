import React from 'react';
import Layout from '@/components/Layout';
import ContactForm from '@/components/ContactForm';
import { Mail, MapPin, MessageCircle } from 'lucide-react';
import {Helmet} from "react-helmet-async";
import {useLocation} from "react-router-dom"; // Changed Phone to MessageCircle

const appUrl = import.meta.env.VITE_APP_URL;

const ContactPage = () => {
    const {pathname} = useLocation();
    const canonical = `${appUrl}${pathname}`;

    return (
        <Layout>

            <Helmet>
                <title>Contact Us | News Engine</title>

                <link rel="canonical" href={canonical}/>
                <meta property="og:url" content={canonical}/>
                <meta property="og:title" content="Contact Us | News Engine"/>
                <meta name="twitter:title" content="Contact Us | News Engine"/>
            </Helmet>

            <div className="max-w-4xl mx-auto">
                <h1 className="text-3xl font-bold mb-6">Contact Us</h1>

                <div className="mb-8">
                    <p className="text-gray-700 dark:text-gray-300">
                        We'd love to hear from you. Please fill out the form below with your inquiry or feedback, and
                        our team will get back to you as soon as possible.
                    </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                    <div className="md:col-span-2">
                        <ContactForm/>
                    </div>

                    <div className="space-y-6">
                        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
                            <h2 className="text-xl font-semibold mb-4">Contact Information</h2>

                            <div className="space-y-4">
                                <div className="flex items-start">
                                    <Mail className="text-blue-600 mr-3 mt-1 flex-shrink-0" size={18}/>
                                    <div>
                                        <h3 className="font-medium">Email</h3>
                                        <p className="text-gray-600 dark:text-gray-400">support@newsengine.co</p>
                                    </div>
                                </div>

                                <div className="flex items-start">
                                    <MessageCircle className="text-blue-600 mr-3 mt-1 flex-shrink-0" size={18}/> {/* Icon changed to MessageCircle */}
                                    <div>
                                        <h3 className="font-medium">WhatsApp</h3> {/* Text changed to WhatsApp */}
                                        <p className="text-gray-600 dark:text-gray-400">+1 (253) 453-6747</p> {/* Number updated */}
                                    </div>
                                </div>

                                <div className="flex items-start">
                                    <MapPin className="text-blue-600 mr-3 mt-1 flex-shrink-0" size={18}/>
                                    <div>
                                        <h3 className="font-medium">Address</h3>
                                        <p className="text-gray-600 dark:text-gray-400">
                                            News Engine Headquarters<br/>
                                            123 Media Street<br/>
                                            New York, NY 10001<br/>
                                            United States
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="bg-white dark:bg-gray-800 p-6 rounded-lg shadow-md">
                            <h2 className="text-xl font-semibold mb-4">Office Hours</h2>
                            <div className="space-y-2">
                                <div className="flex justify-between">
                                    <span className="text-gray-600 dark:text-gray-400">Monday - Friday:</span>
                                    <span>9:00 AM - 6:00 PM</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-gray-600 dark:text-gray-400">Saturday:</span>
                                    <span>10:00 AM - 2:00 PM</span>
                                </div>
                                <div className="flex justify-between">
                                    <span className="text-gray-600 dark:text-gray-400">Sunday:</span>
                                    <span>Closed</span>
                                </div>
                            </div>
                            <p className="mt-4 text-sm text-gray-500 dark:text-gray-400">
                                All times are in Eastern Time (ET).
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        </Layout>
    );
};

export default ContactPage;