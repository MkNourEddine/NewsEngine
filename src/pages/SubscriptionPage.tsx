import {Card, CardContent, CardHeader, CardTitle} from "@/components/ui/card";
import {useAuth} from "@/contexts/AuthContext.tsx";
import React, {useState} from "react";
import {Helmet} from "react-helmet-async";
import Layout from "@/components/Layout.tsx";
import {
    ArrowLeft,
    ArrowRight,
    Crown,
    ExternalLink,
    Loader2,
} from "lucide-react";
import {Badge} from "@/components/ui/badge.tsx";
import {Separator} from "@/components/ui/separator.tsx";
import {Button} from "@/components/ui/button.tsx";
import {Link, useLocation} from "react-router-dom";
import {t} from '@/i18n';

const appUrl = import.meta.env.VITE_APP_URL;

export default function SubscriptionPage() {
    const {pathname} = useLocation();
    const canonical = `${appUrl}${pathname}`;

    const {userData, customerData} = useAuth();
    const [isLoading, setIsLoading] = useState(false);

    const hasStripeCustomer = !!customerData?.stripeCustomerId;

    // 🧠 Define subscription status info
    const subscriptionStatusInfo: Record<
        string,
        { label: string; color: string; description: string }
    > = {
        incomplete: {
            label: t('sub.statusIncomplete'),
            color: "text-yellow-500 border-yellow-300 bg-yellow-50",
            description: t('sub.statusIncompleteDesc'),
        },
        incomplete_expired: {
            label: t('sub.statusIncompleteExpired'),
            color: "text-gray-500 border-gray-300 bg-gray-50",
            description: t('sub.statusIncompleteExpiredDesc'),
        },
        trialing: {
            label: t('sub.statusTrialing'),
            color: "text-blue-600 border-blue-300 bg-blue-50",
            description: t('sub.statusTrialingDesc'),
        },
        active: {
            label: t('sub.statusActive'),
            color: "text-green-600 border-green-300 bg-green-50",
            description: t('sub.statusActiveDesc'),
        },
        past_due: {
            label: t('sub.statusPastDue'),
            color: "text-orange-600 border-orange-300 bg-orange-50",
            description: t('sub.statusPastDueDesc'),
        },
        unpaid: {
            label: t('sub.statusUnpaid'),
            color: "text-red-600 border-red-300 bg-red-50",
            description: t('sub.statusUnpaidDesc'),
        },
        canceled: {
            label: t('sub.statusCanceled'),
            color: "text-gray-600 border-gray-300 bg-gray-50",
            description: t('sub.statusCanceledDesc'),
        },
        paused: {
            label: t('sub.statusPaused'),
            color: "text-yellow-600 border-yellow-300 bg-yellow-50",
            description: t('sub.statusPausedDesc'),
        },
    };

    const currentStatus = customerData?.subscription?.status || null;
    const statusInfo = currentStatus
        ? subscriptionStatusInfo[currentStatus]
        : null;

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

        const session_id = Object.entries(customerData.checkoutSessions).sort(
            ([, a], [, b]) => b.updatedAt - a.updatedAt
        )[0]?.[0];

        setIsLoading(true);
        try {
            const response = await fetch(
                `${import.meta.env.VITE_BACKEND_URL}/create-portal-session`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({session_id}),
                }
            );

            const {url} = await response.json();
            window.location.assign(url);
        } catch (error) {
            console.error("Error accessing billing portal:", error);
        } finally {
            setIsLoading(false);
        }
    };

    // 🟡 If no Stripe customer — show Go Premium prompt
    if (!hasStripeCustomer) {
        return (
            <Layout>
                <Helmet>
                    <title>{t('meta.upgradePremiumTitle')}</title>

                    <link rel="canonical" href={canonical}/>
                    <meta property="og:url" content={canonical}/>

                    <meta property="og:title" content={t('meta.upgradePremiumTitle')}/>
                    <meta name="twitter:title" content={t('meta.upgradePremiumTitle')}/>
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
                                            <h2 className="text-2xl font-bold">{t('sub.goPremium')}</h2>
                                            <p className="text-muted-foreground">
                                                {t('sub.goPremiumDesc')}
                                            </p>
                                        </div>
                                        <div className="flex gap-2 justify-center">
                                            <Link to="/">
                                                <Button
                                                    variant="outline"
                                                    size="lg">
                                                    <ArrowLeft className="h-4 w-4 mr-2"/>
                                                    {t('sub.goToDashboard')}
                                                </Button>
                                            </Link>
                                            <Link to="/upgrade">
                                                <Button
                                                    size="lg"
                                                    className="inline-flex items-center bg-news-blue hover:bg-news-blue/90">
                                                    {t('sub.upgradeNow')}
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

    // 🟢 Otherwise show subscription info
    return (
        <Layout>
            <Helmet>
                <title>{t('meta.subscriptionTitle')}</title>

                <link rel="canonical" href={canonical}/>
                <meta property="og:url" content={canonical}/>

                <meta property="og:title" content={t('meta.subscriptionTitle')}/>
                <meta name="twitter:title" content={t('meta.subscriptionTitle')}/>
            </Helmet>

            <div className="min-h-screen">
                <div className="container mx-auto px-4 py-6">
                    <div className="max-w-4xl mx-auto space-y-6">
                        {/* Header */}
                        <div className="flex items-center gap-4">
                            <div>
                                <h1 className="text-3xl font-bold">{t('sub.title')}</h1>
                                <p className="text-muted-foreground">
                                    {t('sub.subtitle')}
                                </p>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                            <Card className="overflow-hidden">
                                {/* 🔹 Status banner */}
                                {statusInfo && (
                                    <div
                                        className={`px-4 py-2 text-sm font-medium ${
                                            currentStatus === "active"
                                                ? "bg-green-50 text-green-700 border-b border-green-200"
                                                : currentStatus === "trialing"
                                                    ? "bg-blue-50 text-blue-700 border-b border-blue-200"
                                                    : currentStatus === "past_due"
                                                        ? "bg-orange-50 text-orange-700 border-b border-orange-200"
                                                        : currentStatus === "unpaid"
                                                            ? "bg-red-50 text-red-700 border-b border-red-200"
                                                            : currentStatus === "paused"
                                                                ? "bg-yellow-50 text-yellow-700 border-b border-yellow-200"
                                                                : currentStatus === "canceled"
                                                                    ? "bg-gray-50 text-gray-700 border-b border-gray-200"
                                                                    : "bg-neutral-50 text-neutral-600 border-b border-neutral-200"
                                        }`}
                                    >
                                        {statusInfo.description}
                                    </div>
                                )}

                                <CardHeader>
                                    <CardTitle className="flex items-center gap-2">
                                        <Crown className="h-5 w-5 text-news-yellow"/>
                                        Premium {t('sub.status')}
                                    </CardTitle>
                                </CardHeader>

                                <CardContent className="space-y-4">
                                    <div className="space-y-4">
                                        {/* Status */}
                                        <div className="flex items-center justify-between">
                                            <span className="text-sm text-muted-foreground">
                                                {t('sub.status')}
                                            </span>
                                            <Badge variant="outline" className={statusInfo?.color || ""}>
                                                {statusInfo?.label || "Unknown"}
                                            </Badge>
                                        </div>

                                        {/* Plan */}
                                        <div className="flex items-center justify-between">
                                            <span className="text-sm text-muted-foreground">{t('sub.plan')}</span>
                                            <span className="font-medium">{t('sub.planValue')}</span>
                                        </div>

                                        {/* Last Updated */}
                                        {customerData?.subscription?.updatedAt && (
                                            <div className="flex items-center justify-between">
                                                <span className="text-sm text-muted-foreground">
                                                  {t('sub.lastUpdated')}
                                                </span>
                                                <span className="text-sm">
                                                  {new Date(
                                                      customerData.subscription.updatedAt
                                                  ).toLocaleDateString()}
                                                </span>
                                            </div>
                                        )}

                                        <Separator/>

                                        {/* Benefits */}
                                        <div className="space-y-2">
                                            <h4 className="font-medium text-sm">{t('sub.premiumBenefits')}</h4>
                                            <ul className="text-sm text-muted-foreground space-y-1">
                                                <li>• {t('sub.unlimitedKeywords')}</li>
                                                <li>• {t('sub.unlimitedSources')}</li>
                                                <li>• {t('sub.unlimitedNotifications')}</li>
                                                <li>• {t('sub.adFree')}</li>
                                            </ul>
                                        </div>

                                        <Separator/>

                                        {/* 🟢 Conditional Action Buttons */}
                                        <div className="flex flex-col gap-3">
                                            {currentStatus === "past_due" && (
                                                <Button
                                                    onClick={handleManageSubscription}
                                                    disabled={isLoading}
                                                    className="bg-orange-500 hover:bg-orange-600 text-white"
                                                >
                                                    {isLoading ? (
                                                        <>
                                                            <Loader2 className="h-4 w-4 mr-2 animate-spin"/>
                                                            Processing...
                                                        </>
                                                    ) : (
                                                        t('sub.retryPayment')
                                                    )}
                                                </Button>
                                            )}

                                            {currentStatus === "unpaid" && (
                                                <Button
                                                    onClick={handleManageSubscription}
                                                    disabled={isLoading}
                                                    className="bg-red-500 hover:bg-red-600 text-white"
                                                >
                                                    {isLoading ? (
                                                        <>
                                                            <Loader2 className="h-4 w-4 mr-2 animate-spin"/>
                                                            Processing...
                                                        </>
                                                    ) : (
                                                        t('sub.reactivate')
                                                    )}
                                                </Button>
                                            )}

                                            {currentStatus === "paused" && (
                                                <Button
                                                    onClick={handleManageSubscription}
                                                    disabled={isLoading}
                                                    className="bg-yellow-500 hover:bg-yellow-600 text-white"
                                                >
                                                    {isLoading ? (
                                                        <>
                                                            <Loader2 className="h-4 w-4 mr-2 animate-spin"/>
                                                            Processing...
                                                        </>
                                                    ) : (
                                                        t('sub.resumeSubscription')
                                                    )}
                                                </Button>
                                            )}

                                            {currentStatus === "canceled" && (
                                                <Link to="/upgrade">
                                                    <Button
                                                        disabled={isLoading}
                                                        className="bg-news-blue hover:bg-news-blue/90 text-white w-full"
                                                    >
                                                        {isLoading ? (
                                                            <>
                                                                <Loader2 className="h-4 w-4 mr-2 animate-spin"/>
                                                                Processing...
                                                            </>
                                                        ) : (
                                                            t('sub.renewSubscription')
                                                        )}
                                                    </Button>
                                                </Link>
                                            )}

                                            {/* Default Manage Subscription */}
                                            <Button
                                                onClick={handleManageSubscription}
                                                disabled={isLoading}
                                                variant="outline"
                                                className="w-full bg-transparent"
                                                title={t('sub.openBillingPortal')}
                                            >
                                                {isLoading ? (
                                                    <>
                                                        <Loader2 className="h-4 w-4 mr-2 animate-spin"/>
                                                        Loading...
                                                    </>
                                                ) : (
                                                    <>
                                                        <ExternalLink className="h-4 w-4 mr-2"/>
                                                        {t('sub.manageSubscription')}
                                                    </>
                                                )}
                                            </Button>
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                        </div>
                    </div>
                </div>
            </div>
        </Layout>
    );
}
