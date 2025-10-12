import React from 'react';
import Layout from '@/components/Layout';
import ContactForm from '@/components/ContactForm';
import {Helmet} from "react-helmet-async";
import {useLocation} from "react-router-dom";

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
                </div>
            </div>
        </Layout>
    );
};

export default ContactPage;