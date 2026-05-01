import React from 'react';
import {t} from '@/i18n';
import Layout from '@/components/Layout';
import {Helmet} from "react-helmet-async";
import {useLocation} from "react-router-dom";

const appUrl = import.meta.env.VITE_APP_URL;

const PrivacyPage = () => {
    const {pathname} = useLocation();
    const canonical = `${appUrl}${pathname}`;

    return (
        <Layout>

            <Helmet>
                <title>{t('meta.privacyTitle')}</title>

                <link rel="canonical" href={canonical}/>
                <meta property="og:url" content={canonical}/>
                <meta property="og:title" content={t('meta.privacyTitle')}/>
                <meta name="twitter:title" content={t('meta.privacyTitle')}/>
            </Helmet>

            <div className="max-w-4xl mx-auto prose dark:prose-invert">
                <h1>{t('privacy.title')}</h1>
                <p className="text-gray-500 dark:text-gray-400">{t('privacy.lastUpdated')}</p>

                <section>
                    <h2>{t('privacy.introTitle')}</h2>
                    <p>{t('privacy.introDesc')}</p>
                </section>

                <section>
                    <h2>{t('privacy.collectTitle')}</h2>
                    <p>{t('privacy.collectDesc')}</p>
                    <ul>
                        <li>
                            <strong>{t('privacy.collectItem1Title')}</strong> {t('privacy.collectItem1Desc')}
                        </li>
                        <li>
                            <strong>{t('privacy.collectItem2Title')}</strong> {t('privacy.collectItem2Desc')}
                        </li>
                        <li>
                            <strong>{t('privacy.collectItem3Title')}</strong> {t('privacy.collectItem3Desc')}
                        </li>
                    </ul>
                </section>

                <section>
                    <h2>{t('privacy.useTitle')}</h2>
                    <p>{t('privacy.useDesc')}</p>
                    <ul>
                        <li>{t('privacy.useItem1')}</li>
                        <li>{t('privacy.useItem2')}</li>
                        <li>{t('privacy.useItem3')}</li>
                        <li>{t('privacy.useItem4')}</li>
                        <li>{t('privacy.useItem5')}</li>
                    </ul>
                </section>

                <section>
                    <h2>{t('privacy.securityTitle')}</h2>
                    <p>{t('privacy.securityDesc')}</p>
                </section>

                <section>
                    <h2>{t('privacy.retentionTitle')}</h2>
                    <p>{t('privacy.retentionDesc')}</p>
                </section>

                <section>
                    <h2>{t('privacy.rightsTitle')}</h2>
                    <p>{t('privacy.rightsDesc')}</p>
                    <ul>
                        <li>{t('privacy.rightsItem1')}</li>
                        <li>{t('privacy.rightsItem2')}</li>
                        <li>{t('privacy.rightsItem3')}</li>
                        <li>{t('privacy.rightsItem4')}</li>
                        <li>{t('privacy.rightsItem5')}</li>
                        <li>{t('privacy.rightsItem6')}</li>
                    </ul>
                    <p>{t('privacy.rightsContact')}</p>
                </section>

                <section>
                    <h2>{t('privacy.cookiesTitle')}</h2>
                    <p>{t('privacy.cookiesDesc1')}</p>
                    <p>{t('privacy.cookiesDesc2')}</p>
                </section>

                <section>
                    <h2>{t('privacy.analyticsTitle')}</h2>
                    <p>{t('privacy.analyticsDesc')}</p>
                </section>

                <section>
                    <h2>{t('privacy.childrenTitle')}</h2>
                    <p>{t('privacy.childrenDesc')}</p>
                </section>

                <section>
                    <h2>{t('privacy.changesTitle')}</h2>
                    <p>{t('privacy.changesDesc1')}</p>
                    <p>{t('privacy.changesDesc2')}</p>
                </section>

                <section>
                    <h2>{t('privacy.contactTitle')}</h2>
                    <p>{t('privacy.contactDesc')}</p>
                    <ul>
                        <li>{t('privacy.contactEmail')}</li>
                        <li>{t('privacy.contactPage')}</li>
                    </ul>
                </section>
            </div>
        </Layout>
    );
};

export default PrivacyPage;
