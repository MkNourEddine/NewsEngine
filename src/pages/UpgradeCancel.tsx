import React from "react";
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
                <title>Upgrade Cancelled | News Engine</title>

                <link rel="canonical" href={canonical}/>
                <meta property="og:url" content={canonical}/>

                <meta property="og:title" content="Upgrade Cancelled | News Engine"/>
                <meta name="twitter:title" content="Upgrade Cancelled | News Engine"/>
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
                                        <h1 className="text-3xl font-bold">Upgrade Cancelled</h1>
                                        <p className="text-lg text-muted-foreground">
                                            No worries! Your upgrade was cancelled.
                                        </p>
                                    </div>

                                    {/* Reassurance */}
                                    <div className="p-4 bg-muted/50 rounded-lg">
                                        <p className="text-sm text-muted-foreground">
                                            You haven’t been charged. You can keep using News Engine on the free plan.
                                        </p>
                                    </div>

                                    {/* Still interested section */}
                                    <div className="space-y-4">
                                        <h2 className="text-xl font-semibold">Still interested in Premium?</h2>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-left">
                                            <div
                                                className="flex items-center gap-3 p-3 bg-background rounded-lg border">
                                                <Crown className="h-5 w-5 text-news-yellow flex-shrink-0"/>
                                                <span className="text-sm">Unlimited everything</span>
                                            </div>
                                            <div
                                                className="flex items-center gap-3 p-3 bg-background rounded-lg border">
                                                <Crown className="h-5 w-5 text-news-yellow flex-shrink-0"/>
                                                <span className="text-sm">Ad-free experience</span>
                                            </div>
                                        </div>
                                        <p className="text-sm text-muted-foreground">
                                            Premium is just $1/month and you can cancel anytime.
                                        </p>
                                    </div>

                                    {/* Actions */}
                                    <div className="flex flex-col sm:flex-row gap-3 justify-center">
                                        <Link to="/">
                                            <Button size="lg" variant="outline">
                                                <ArrowLeft className="h-4 w-4 mr-2"/>
                                                Back to Dashboard
                                            </Button>
                                        </Link>
                                        <Link to="/upgrade">
                                            <Button size="lg"
                                                    className="bg-news-yellow hover:bg-news-yellow/90 text-black">
                                                <Crown className="h-4 w-4 mr-2"/>
                                                Try Again
                                            </Button>
                                        </Link>
                                    </div>

                                    {/* Support */}
                                    <div className="pt-6 border-t">
                                        <p className="text-sm text-muted-foreground">
                                            Had trouble with the upgrade process? Contact our support team for
                                            assistance.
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
