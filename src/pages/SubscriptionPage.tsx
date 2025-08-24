import {Card, CardContent, CardHeader, CardTitle} from "@/components/ui/card"
import {useAuth} from "@/contexts/AuthContext.tsx";
import React, {useState} from "react";
import {Helmet} from "react-helmet-async";
import Layout from "@/components/Layout.tsx";
import {ArrowLeft, ArrowRight, Crown, ExternalLink, Loader2} from "lucide-react";
import {Badge} from "@/components/ui/badge.tsx";
import {Separator} from "@/components/ui/separator.tsx";
import {Button} from "@/components/ui/button.tsx";
import {Link, useLocation} from "react-router-dom";

const appUrl = import.meta.env.VITE_APP_URL;

export default function SubscriptionPage() {
    const {pathname} = useLocation();
    const canonical = `${appUrl}${pathname}`;

    const {userData, customerData} = useAuth()
    const [isLoading, setIsLoading] = useState(false)

    const isPremium = customerData?.subscription?.status === "active";

    if (!userData) {
        return (
            <div className="min-h-screen bg-background flex items-center justify-center">
                <div className="animate-pulse-light">
                    <div className="w-16 h-16 bg-news-blue rounded-full"></div>
                </div>
            </div>
        );
    }

    const handleManageSubscription = async () => {

        if (!customerData?.checkoutSessions) return;

        const session_id = Object.entries(customerData.checkoutSessions).sort(([, a], [, b]) => b.updatedAt - a.updatedAt)[0]?.[0];

        setIsLoading(true)
        try {
            const response = await fetch(`${import.meta.env.VITE_BACKEND_URL}/create-portal-session`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({session_id}),
            });

            const {url} = await response.json();

            window.location.assign(url);
        } catch (error) {
            console.error("Error accessing billing portal:", error)
        } finally {
            setIsLoading(false)
        }
    }

    if (!isPremium) {
        return (
            <Layout>
                <Helmet>
                    <title>Upgrade to Premium | News Engine</title>

                    <link rel="canonical" href={canonical}/>
                    <meta property="og:url" content={canonical}/>

                    <meta property="og:title" content="Upgrade to Premium | News Engine"/>
                    <meta name="twitter:title" content="Upgrade to Premium | News Engine"/>
                </Helmet>

                <div className="min-h-screen">
                    <div className="container mx-auto px-4 py-6">
                        <div className="max-w-2xl mx-auto space-y-6">
                            <Card className="border-news-yellow/20 bg-news-yellow/5">
                                <CardContent className="pt-6">
                                    <div className="text-center space-y-4">
                                        <div className="p-4 bg-news-yellow/10 rounded-full w-fit mx-auto">
                                            <Crown className="h-8 w-8 text-news-yellow"/>
                                        </div>
                                        <div>
                                            <h2 className="text-2xl font-bold">Go Premium Today!</h2>
                                            <p className="text-muted-foreground">
                                                Unlock all premium features and take your experience to the next level.
                                            </p>
                                        </div>
                                        <div className="flex gap-2 justify-center">
                                            <Link to="/">
                                                <Button
                                                    variant="outline"
                                                    size="lg">
                                                    <ArrowLeft className="h-4 w-4 mr-2"/>
                                                    Go to Dashboard
                                                </Button>
                                            </Link>
                                            <Link to="/upgrade">
                                                <Button
                                                    size="lg"
                                                    className="inline-flex items-center bg-news-blue hover:bg-news-blue/90">
                                                    Upgrade Now
                                                    <ArrowRight className="h-4 w-4 ml-2"/>
                                                </Button>
                                            </Link>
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

    return (
        <Layout>

            <Helmet>
                <title>Subscription | News Engine</title>

                <link rel="canonical" href={canonical}/>
                <meta property="og:url" content={canonical}/>

                <meta property="og:title" content="Subscription | News Engine"/>
                <meta name="twitter:title" content="Subscription | News Engine"/>
            </Helmet>

            <div className="min-h-screen">
                <div className="container mx-auto px-4 py-6">
                    <div className="max-w-4xl mx-auto space-y-6">
                        {/* Header */}
                        <div className="flex items-center gap-4">
                            <div>
                                <h1 className="text-3xl font-bold">Subscription Management</h1>
                                <p className="text-muted-foreground">Manage your News Engine subscription</p>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

                            <Card>
                                <CardHeader>
                                    <CardTitle className="flex items-center gap-2">
                                        <Crown className="h-5 w-5 text-news-yellow"/>
                                        Premium Subscription
                                    </CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    <div className="space-y-4">
                                        <div className="flex items-center justify-between">
                                            <span className="text-sm text-muted-foreground">Status</span>
                                            <Badge variant="outline"
                                                   className="bg-news-green/10 text-news-green border-news-green/20">Active</Badge>
                                        </div>

                                        <div className="flex items-center justify-between">
                                            <span className="text-sm text-muted-foreground">Plan</span>
                                            <span className="font-medium">Premium - $1/month</span>
                                        </div>

                                        {customerData?.subscription?.updatedAt && (
                                            <div className="flex items-center justify-between">
                                                <span className="text-sm text-muted-foreground">Last Updated</span>
                                                <span
                                                    className="text-sm">{new Date(customerData.subscription.updatedAt).toLocaleDateString()}</span>
                                            </div>
                                        )}

                                        <Separator/>

                                        <div className="space-y-2">
                                            <h4 className="font-medium text-sm">Premium Benefits</h4>
                                            <ul className="text-sm text-muted-foreground space-y-1">
                                                <li>• Unlimited keywords</li>
                                                <li>• Unlimited news sources</li>
                                                <li>• Unlimited notifications</li>
                                                <li>• Ad-free experience</li>
                                            </ul>
                                        </div>

                                        <Button
                                            onClick={handleManageSubscription}
                                            disabled={isLoading}
                                            variant="outline"
                                            className="w-full bg-transparent"
                                            title="Open Billing Portal"
                                        >
                                            {isLoading ? (
                                                <>
                                                    <Loader2 className="h-4 w-4 mr-2 animate-spin"/>
                                                    Loading...
                                                </>
                                            ) : (
                                                <>
                                                    <ExternalLink className="h-4 w-4 mr-2"/>
                                                    Manage Subscription
                                                </>
                                            )}
                                        </Button>
                                    </div>
                                </CardContent>
                            </Card>

                        </div>
                    </div>
                </div>
            </div>
        </Layout>
    )
}
