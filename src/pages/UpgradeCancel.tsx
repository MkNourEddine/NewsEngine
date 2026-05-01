import React from "react";
import {t} from '@/i18n';
import {Link, useLocation} from "react-router-dom";
import {Helmet} from "react-helmet-async";
import Layout from "@/components/Layout";
import {Card, CardContent} from "@/components/ui/card";
import {Button} from "@/components/ui/button";
import {XCircle, ArrowLeft, Crown} from "lucide-react";

const appUrl = import.meta.env.VITE_APP_URL;

export default function UpgradeCancelPage() {
    const {pathname} = useLocation();
    const canonical = `${appUrl}${pathname}`;

    return (
        <Layout>
            <Helmet>
                <title>{t('meta.upgradeCancelTitle')}</title>

                <link rel="canonical" href={canonical}/>
                <meta property="og:url" content={canonical}/>

                <meta property="og:title" content={t('meta.upgradeCancelTitle')}/>
                <meta name="twitter:title" content={t('meta.upgradeCancelTitle')}/>
            </Helmet>

            <div className="min-h-screen">
                <div className="container mx-auto px-4 py-6">
                    <div className="max-w-2xl mx-auto">
                        <Card className="border-news-red/20 bg-news-red/5">
                            <CardContent className="pt-6">
                                <div className="text-center space-y-6">
                                    {/* Cancel Icon */}
                                    <div className="p-4 bg-news-red/10 rounded-full w-fit mx-auto">
                                        <XCircle className="h-12 w-12 text-news-red"/>
                                    </div>

                                    {/* Cancel Message */}
                                    <div className="space-y-2">
                                        <h1 className="text-3xl font-bold">{t('upgradeCancel.title')}</h1>
                                        <p className="text-lg text-muted-foreground">
                                            {t('upgradeCancel.subtitle')}
                                        </p>
                                    </div>

                                    {/* Reassurance */}
                                    <div className="p-4 bg-muted/50 rounded-lg">
                                        <p className="text-sm text-muted-foreground">
                                            {t('upgradeCancel.notCharged')}
                                        </p>
                                    </div>

                                    {/* Still interested section */}
                                    <div className="space-y-4">
                                        <h2 className="text-xl font-semibold">{t('upgradeCancel.stillInterested')}</h2>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-left">
                                            <div
                                                className="flex items-center gap-3 p-3 bg-background rounded-lg border">
                                                <Crown className="h-5 w-5 text-news-yellow flex-shrink-0"/>
                                                <span
                                                    className="text-sm">{t('upgradeCancel.unlimitedEverything')}</span>
                                            </div>
                                            <div
                                                className="flex items-center gap-3 p-3 bg-background rounded-lg border">
                                                <Crown className="h-5 w-5 text-news-yellow flex-shrink-0"/>
                                                <span className="text-sm">{t('upgrade.adFree')}</span>
                                            </div>
                                        </div>
                                        <p className="text-sm text-muted-foreground">
                                            {t('upgradeCancel.premiumJust')}
                                        </p>
                                    </div>

                                    {/* Actions */}
                                    <div className="flex flex-col sm:flex-row gap-3 justify-center">
                                        <Link to="/">
                                            <Button size="lg" variant="outline">
                                                <ArrowLeft className="h-4 w-4 mr-2"/>
                                                {t('upgradeCancel.backToDashboard')}
                                            </Button>
                                        </Link>
                                        <Link to="/upgrade">
                                            <Button size="lg"
                                                    className="bg-news-yellow hover:bg-news-yellow/90 text-black">
                                                <Crown className="h-4 w-4 mr-2"/>
                                                {t('upgradeCancel.tryAgain')}
                                            </Button>
                                        </Link>
                                    </div>

                                    {/* Support */}
                                    <div className="pt-6 border-t">
                                        <p className="text-sm text-muted-foreground">
                                            {t('upgradeCancel.trouble')}
                                        </p>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                </div>
            </div>
        </Layout>
    );
}
