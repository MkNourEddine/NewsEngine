import React from 'react';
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
                <title>Privacy Policy | News Engine</title>

                <link rel="canonical" href={canonical}/>
                <meta property="og:url" content={canonical}/>
                <meta property="og:title" content="Privacy Policy | News Engine"/>
                <meta name="twitter:title" content="Privacy Policy | News Engine"/>
            </Helmet>

            <div className="max-w-4xl mx-auto prose dark:prose-invert">
                <h1>Privacy Policy</h1>
                <p className="text-gray-500 dark:text-gray-400">Last updated: March 23, 2025</p>

                <section>
                    <h2>Introduction</h2>
                    <p>
                        At News Engine, we respect your privacy and are committed to protecting your personal data. This
                        privacy policy will inform you about how we look after your personal data when you visit our
                        website and tell you about your privacy rights and how the law protects you.
                    </p>
                </section>

                <section>
                    <h2>Information We Collect</h2>
                    <p>We collect the following types of information:</p>
                    <ul>
                        <li>
                            <strong>User Preferences:</strong> Information about your preferred news sources, languages,
                            countries, and keywords for notifications.
                        </li>
                        <li>
                            <strong>Usage Data:</strong> Information about how you use our website, including which
                            articles you view.
                        </li>
                        <li>
                            <strong>Device Information:</strong> Information about the device and browser you use to
                            access our service.
                        </li>
                    </ul>
                </section>

                <section>
                    <h2>How We Use Your Information</h2>
                    <p>We use your personal information for the following purposes:</p>
                    <ul>
                        <li>To provide and maintain our service</li>
                        <li>To personalize your news feed based on your preferences</li>
                        <li>To send you notifications about news matching your keywords</li>
                        <li>To improve our service and user experience</li>
                        <li>To analyze usage patterns and optimize our website</li>
                    </ul>
                </section>

                <section>
                    <h2>Data Security</h2>
                    <p>
                        We implement appropriate security measures to protect your personal information from
                        unauthorized access, alteration, disclosure, or destruction. All data is stored securely in
                        Firebase's infrastructure with restricted access.
                    </p>
                </section>

                <section>
                    <h2>Data Retention</h2>
                    <p>
                        We will retain your personal information only for as long as necessary to fulfill the purposes
                        outlined in this privacy policy. We will also retain and use your information to the extent
                        necessary to comply with our legal obligations, resolve disputes, and enforce our policies.
                    </p>
                </section>

                <section>
                    <h2>Your Rights</h2>
                    <p>Depending on your location, you may have the following rights regarding your personal data:</p>
                    <ul>
                        <li>The right to access your personal data</li>
                        <li>The right to rectification of inaccurate data</li>
                        <li>The right to erasure of your personal data</li>
                        <li>The right to restrict processing of your personal data</li>
                        <li>The right to data portability</li>
                        <li>The right to object to processing of your personal data</li>
                    </ul>
                    <p>
                        To exercise any of these rights, please contact us at support@newsengine.co.
                    </p>
                </section>

                <section>
                    <h2>Cookies and Tracking</h2>
                    <p>
                        We use cookies and similar tracking technologies to track activity on our website and store
                        certain information. Cookies are files with a small amount of data which may include an
                        anonymous unique identifier.
                    </p>
                    <p>
                        You can instruct your browser to refuse all cookies or to indicate when a cookie is being sent.
                        However, if you do not accept cookies, you may not be able to use some portions of our service.
                    </p>
                </section>

                <section>
                    <h2>Analytics</h2>
                    <p>
                        We use Google Analytics to help us understand how our users use the site. Google Analytics uses
                        cookies to collect information such as how often users visit our site, what pages they visit,
                        and what other sites they used prior to coming to our site.
                    </p>
                </section>

                <section>
                    <h2>Children's Privacy</h2>
                    <p>
                        Our service does not address anyone under the age of 13. We do not knowingly collect personally
                        identifiable information from children under 13. If you are a parent or guardian and you are
                        aware that your child has provided us with personal data, please contact us so that we can take
                        necessary actions.
                    </p>
                </section>

                <section>
                    <h2>Changes to This Privacy Policy</h2>
                    <p>
                        We may update our Privacy Policy from time to time. We will notify you of any changes by posting
                        the new Privacy Policy on this page and updating the "last updated" date at the top of this
                        page.
                    </p>
                    <p>
                        You are advised to review this Privacy Policy periodically for any changes. Changes to this
                        Privacy Policy are effective when they are posted on this page.
                    </p>
                </section>

                <section>
                    <h2>Contact Us</h2>
                    <p>
                        If you have any questions about this Privacy Policy, please contact us:
                    </p>
                    <ul>
                        <li>By email: support@newsengine.co</li>
                        <li>By visiting the contact page on our website</li>
                    </ul>
                </section>
            </div>
        </Layout>
    );
};

export default PrivacyPage;
