import React from 'react';
import {t} from '@/i18n';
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
                <title>{t('meta.contactTitle')}</title>

                <link rel="canonical" href={canonical}/>
                <meta property="og:url" content={canonical}/>
                <meta name="description" content={t('meta.contactDesc')}/>
                <meta name="keywords"
                      content="contact news engine, news aggregator support, news engine feedback, news app help"/>
                <meta property="og:title" content={t('meta.contactTitle')}/>
                <meta property="og:description" content={t('meta.contactDesc')}/>
                <meta name="twitter:title" content={t('meta.contactTitle')}/>
                <meta name="twitter:description" content={t('meta.contactDesc')}/>
            </Helmet>

            <div className="max-w-4xl mx-auto">
                <h1 className="text-3xl font-bold mb-6">{t('contact.title')}</h1>

                <div className="mb-8">
                    <p className="text-gray-700 dark:text-gray-300">
                        {t('contact.desc')}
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