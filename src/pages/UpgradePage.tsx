import React, {useEffect, useState} from "react"
import {Card, CardContent, CardHeader, CardTitle} from "@/components/ui/card"
import {Button} from "@/components/ui/button"
import {Badge} from "@/components/ui/badge"
import {Separator} from "@/components/ui/separator"
import {Crown, Check, Loader2, Zap, ArrowRight, ArrowLeft} from "lucide-react"
import {useAuth} from "@/contexts/AuthContext.tsx";
import {getSubscriptionLimits} from "@/lib/subscription.ts";
import {Helmet} from "react-helmet-async";
import Layout from "@/components/Layout.tsx";
import {t} from '@/i18n';
import {Link, useLocation} from "react-router-dom";
import {trackEvent} from "@/lib/firebase";

const appUrl = import.meta.env.VITE_APP_URL;

export default function UpgradePage() {
    const {pathname} = useLocation();
    const canonical = `${appUrl}${pathname}`;

    const {user, userData, customerData} = useAuth()
    const [isLoading, setIsLoading] = useState(false)

    if (!userData) {
        return (
            <div className="min-h-screen bg-background flex items-center justify-center">
                <div className="animate-pulse-light">
                    <div className="w-16 h-16 bg-news-blue rounded-full"></div>
                </div>
            </div>
        )
    }

    const limits = getSubscriptionLimits(customerData)
    const isPremium = customerData?.subscription?.status === "active"

    const sourcesCount = Object.keys(userData.sources || {}).length
    const keywordsCount = Object.keys(userData.keywords || {}).length
    const dailyCount = userData.dailyCount?.count || 0

    useEffect(() => {
        trackEvent('page_visited_upgrade');
    }, []);

    const handleUpgrade = async () => {
        setIsLoading(true)
        try {
            const response = await fetch(`${import.meta.env.VITE_BACKEND_URL}/create-checkout-session`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    uid: user.uid,
                }),
            })

            const data = await response.json()

            if (response.ok && data.sessionId) {
                trackEvent('upgrade_started');
                const stripe = (await import("@stripe/stripe-js")).loadStripe(import.meta.env.VITE_STRIPE_PUBLIC_KEY!)
                const stripeInstance = await stripe
                if (stripeInstance) {
                    await stripeInstance.redirectToCheckout({
                        sessionId: data.sessionId,
                    })
                }
            } else {
                console.error("Error creating checkout session:", data.error)
            }
        } catch (error) {
            console.error("Error upgrading:", error)
        } finally {
            setIsLoading(false)
        }
    }

    if (isPremium) {
        return (
            <Layout>

                <Helmet>
                    <title>{t('meta.alreadyPremiumTitle')}</title>

                    <link rel="canonical" href={canonical}/>
                    <meta property="og:url" content={canonical}/>

                    <meta property="og:title" content={t('meta.alreadyPremiumTitle')}/>
                    <meta name="twitter:title" content={t('meta.alreadyPremiumTitle')}/>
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
                                            <h2 className="text-2xl font-bold">{t('upgrade.alreadyPremium')}</h2>
                                            <p className="text-muted-foreground">
                                                {t('upgrade.alreadyPremiumDesc')}
                                            </p>
                                        </div>
                                        <div className="flex gap-2 justify-center">
                                            <Link to="/">
                                                <Button
                                                    variant="outline"
                                                    size="lg">
                                                    <ArrowLeft className="h-4 w-4 mr-2"/>
                                                    {t('upgrade.goToDashboard')}
                                                </Button>
                                            </Link>
                                            <Link to="/subscription">
                                                <Button
                                                    size="lg"
                                                    className="inline-flex items-center bg-news-blue hover:bg-news-blue/90">
                                                    {t('upgrade.manageSubscription')}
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
        )
    }

    return (
        <Layout>

            <Helmet>
                <title>{t('meta.upgradeTitle')}</title>

                <link rel="canonical" href={canonical}/>
                <meta property="og:url" content={canonical}/>

                <meta property="og:title" content={t('meta.upgradeTitle')}/>
                <meta name="twitter:title" content={t('meta.upgradeTitle')}/>
            </Helmet>

            <div className="min-h-screen">
                <div className="container mx-auto px-4 py-6">
                    <div className="max-w-4xl mx-auto space-y-8">

                        <div className="text-center space-y-6">
                            <div className="space-y-4">
                                <h1 className="text-4xl md:text-5xl font-bold bg-gradient-to-r from-news-blue via-news-teal to-news-purple bg-clip-text text-transparent">
                                    {t('upgrade.heroTitle')}
                                </h1>
                                <p className="text-xl text-muted-foreground max-w-2xl mx-auto leading-relaxed">
                                    {t('upgrade.heroDesc')}
                                </p>
                            </div>
                        </div>

                        {/* Current Usage Alert */}
                        <Card className="border-news-red/20 bg-gradient-to-r from-news-red/5 to-news-orange/5">
                            <CardContent className="pt-6">
                                <div className="space-y-4">
                                    <div className="flex items-center gap-2">
                                        <div className="p-2 bg-news-red/10 rounded-full">
                                            <Zap className="h-4 w-4 text-news-red"/>
                                        </div>
                                        <h3 className="font-semibold text-news-red">{t('upgrade.hittingLimits')}</h3>
                                    </div>
                                    <p className="text-sm text-muted-foreground">
                                        {t('upgrade.hittingLimitsDesc')}
                                    </p>
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                                        <div className="flex justify-between p-3 bg-background/50 rounded-lg">
                                            <span>{t('upgrade.sources')}</span>
                                            <span
                                                className={sourcesCount >= limits.maxSources ? "text-news-red font-medium" : ""}>
                                                {sourcesCount} / {limits.maxSources}
                                            </span>
                                        </div>
                                        <div className="flex justify-between p-3 bg-background/50 rounded-lg">
                                            <span>{t('upgrade.keywords')}</span>
                                            <span
                                                className={keywordsCount >= limits.maxKeywords ? "text-news-red font-medium" : ""}>
                                                {keywordsCount} / {limits.maxKeywords}
                                            </span>
                                        </div>
                                        <div className="flex justify-between p-3 bg-background/50 rounded-lg">
                                            <span>{t('upgrade.dailyNotifications')}</span>
                                            <span
                                                className={dailyCount >= limits.maxNotificationsPerDay ? "text-news-red font-medium" : ""}>
                                                {dailyCount} / {limits.maxNotificationsPerDay}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>

                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                            {/* Free Plan */}
                            <Card className="relative">
                                <CardHeader className="pb-4">
                                    <CardTitle className="flex items-center justify-between">
                                        <span className="text-xl">{t('upgrade.freePlan')}</span>
                                        <Badge variant="outline" className="text-xs">
                                            {t('upgrade.current')}
                                        </Badge>
                                    </CardTitle>
                                    <p className="text-sm text-muted-foreground">{t('upgrade.perfectStart')}</p>
                                </CardHeader>
                                <CardContent className="space-y-6">
                                    <div className="text-center">
                                        <div className="text-4xl font-bold">$0</div>
                                        <div className="text-sm text-muted-foreground">{t('upgrade.freeForever')}</div>
                                    </div>

                                    <Separator/>

                                    <ul className="space-y-4">
                                        <li className="flex items-start gap-3">
                                            <Check className="h-5 w-5 text-news-green mt-0.5 flex-shrink-0"/>
                                            <div>
                                                <span className="text-sm font-medium">{t('upgrade.freeKeywords')}</span>
                                                <p className="text-xs text-muted-foreground">{t('upgrade.freeKeywordsDesc')}</p>
                                            </div>
                                        </li>
                                        <li className="flex items-start gap-3">
                                            <Check className="h-5 w-5 text-news-green mt-0.5 flex-shrink-0"/>
                                            <div>
                                                <span className="text-sm font-medium">{t('upgrade.freeSources')}</span>
                                                <p className="text-xs text-muted-foreground">{t('upgrade.freeSourcesDesc')}</p>
                                            </div>
                                        </li>
                                        <li className="flex items-start gap-3">
                                            <Check className="h-5 w-5 text-news-green mt-0.5 flex-shrink-0"/>
                                            <div>
                                                <span
                                                    className="text-sm font-medium">{t('upgrade.freeNotifications')}</span>
                                                <p className="text-xs text-muted-foreground">{t('upgrade.freeNotificationsDesc')}</p>
                                            </div>
                                        </li>
                                        <li className="flex items-start gap-3 opacity-60">
                                            <div
                                                className="w-5 h-5 mt-0.5 flex-shrink-0 flex items-center justify-center">
                                                <div className="w-2 h-2 bg-news-red rounded-full"></div>
                                            </div>
                                            <div>
                                                <span className="text-sm">{t('upgrade.includesAds')}</span>
                                                <p className="text-xs text-muted-foreground">{t('upgrade.includesAdsDesc')}</p>
                                            </div>
                                        </li>
                                    </ul>
                                </CardContent>
                            </Card>

                            {/* Premium Plan */}
                            <Card className="border-2 border-news-yellow relative">
                                <div className="absolute -top-3 left-1/2 transform -translate-x-1/2">
                                    <Badge variant="outline"
                                           className="bg-news-yellow text-black font-medium px-4 py-1">
                                        <Crown className="h-3 w-3 mr-1"/>
                                        {t('upgrade.mostPopular')}
                                    </Badge>
                                </div>

                                <div
                                    className="absolute inset-0 bg-gradient-to-br from-news-yellow/5 via-transparent to-news-blue/5"></div>

                                <CardHeader className="pb-4 relative">
                                    <CardTitle className="flex items-center justify-between">
                                        <span className="text-xl">{t('upgrade.premiumPlan')}</span>
                                        <Badge variant="outline"
                                               className="bg-news-yellow/10 text-news-yellow border-news-yellow/20">
                                            <Zap className="h-3 w-3 mr-1"/>
                                            {t('upgrade.title')}
                                        </Badge>
                                    </CardTitle>
                                    <p className="text-sm text-muted-foreground">{t('upgrade.unlimitedIntelligence')}</p>
                                </CardHeader>
                                <CardContent className="space-y-6 relative">
                                    <div className="text-center">
                                        <div className="text-4xl font-bold">{t('upgrade.premiumPrice')}</div>
                                        <div
                                            className="text-sm text-muted-foreground">{t('upgrade.premiumPriceDesc')}</div>
                                    </div>

                                    <Separator/>

                                    <ul className="space-y-4">
                                        <li className="flex items-start gap-3">
                                            <Check className="h-5 w-5 text-news-green mt-0.5 flex-shrink-0"/>
                                            <div>
                                            <span
                                                className="text-sm font-bold text-news-yellow">{t('upgrade.unlimitedKeywords')}</span>
                                                <p className="text-xs text-muted-foreground">{t('upgrade.unlimitedKeywordsDesc')}</p>
                                            </div>
                                        </li>
                                        <li className="flex items-start gap-3">
                                            <Check className="h-5 w-5 text-news-green mt-0.5 flex-shrink-0"/>
                                            <div>
                                            <span
                                                className="text-sm font-bold text-news-yellow">{t('upgrade.unlimitedSources')}</span>
                                                <p className="text-xs text-muted-foreground">{t('upgrade.unlimitedSourcesDesc')}</p>
                                            </div>
                                        </li>
                                        <li className="flex items-start gap-3">
                                            <Check className="h-5 w-5 text-news-green mt-0.5 flex-shrink-0"/>
                                            <div>
                                            <span
                                                className="text-sm font-bold text-news-yellow">{t('upgrade.unlimitedNotifications')}</span>
                                                <p className="text-xs text-muted-foreground">{t('upgrade.unlimitedNotificationsDesc')}</p>
                                            </div>
                                        </li>
                                        <li className="flex items-start gap-3">
                                            <Check className="h-5 w-5 text-news-green mt-0.5 flex-shrink-0"/>
                                            <div>
                                            <span
                                                className="text-sm font-bold text-news-yellow">{t('upgrade.adFree')}</span>
                                                <p className="text-xs text-muted-foreground">{t('upgrade.adFreeDesc')}</p>
                                            </div>
                                        </li>
                                    </ul>

                                    <Button
                                        onClick={handleUpgrade}
                                        disabled={isLoading}
                                        className="w-full bg-news-yellow hover:bg-news-yellow/90 text-black font-semibold"
                                        size="lg"
                                    >
                                        {isLoading ? (
                                            <>
                                                <Loader2 className="h-4 w-4 mr-2 animate-spin"/>
                                                {t('upgrade.processing')}
                                            </>
                                        ) : (
                                            <>
                                                <Crown className="h-4 w-4 mr-2"/>
                                                {t('upgrade.upgradeButton')}
                                            </>
                                        )}
                                    </Button>

                                    <p className="text-xs text-center text-muted-foreground">
                                        {t('upgrade.securePayment')}
                                    </p>
                                </CardContent>
                            </Card>
                        </div>

                        <Card className="overflow-hidden">
                            <div className="bg-gradient-to-r from-news-blue/10 via-news-teal/10 to-news-purple/10 p-6">
                                <CardTitle
                                    className="text-2xl text-center mb-2">{t('upgrade.whyPremiumTitle')}</CardTitle>
                                <p className="text-center text-muted-foreground">
                                    {t('upgrade.whyPremiumDesc')}
                                </p>
                            </div>
                            <CardContent className="p-8">
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
                                    <div className="text-center space-y-4">
                                        <div
                                            className="p-4 bg-gradient-to-br from-news-blue/20 to-news-blue/10 rounded-2xl w-fit mx-auto">
                                            <Zap className="h-8 w-8 text-news-blue"/>
                                        </div>
                                        <div>
                                            <h3 className="font-bold text-lg mb-2">{t('upgrade.benefit1Title')}</h3>
                                            <p className="text-sm text-muted-foreground leading-relaxed">
                                                {t('upgrade.benefit1Desc')}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="text-center space-y-4">
                                        <div
                                            className="p-4 bg-gradient-to-br from-news-green/20 to-news-green/10 rounded-2xl w-fit mx-auto">
                                            <Check className="h-8 w-8 text-news-green"/>
                                        </div>
                                        <div>
                                            <h3 className="font-bold text-lg mb-2">{t('upgrade.benefit2Title')}</h3>
                                            <p className="text-sm text-muted-foreground leading-relaxed">
                                                {t('upgrade.benefit2Desc')}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="text-center space-y-4">
                                        <div
                                            className="p-4 bg-gradient-to-br from-news-teal/20 to-news-teal/10 rounded-2xl w-fit mx-auto">
                                            <Crown className="h-8 w-8 text-news-teal"/>
                                        </div>
                                        <div>
                                            <h3 className="font-bold text-lg mb-2">{t('upgrade.benefit3Title')}</h3>
                                            <p className="text-sm text-muted-foreground leading-relaxed">
                                                {t('upgrade.benefit3Desc')}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="text-center space-y-4">
                                        <div
                                            className="p-4 bg-gradient-to-br from-news-purple/20 to-news-purple/10 rounded-2xl w-fit mx-auto">
                                            <Zap className="h-8 w-8 text-news-purple"/>
                                        </div>
                                        <div>
                                            <h3 className="font-bold text-lg mb-2">{t('upgrade.benefit4Title')}</h3>
                                            <p className="text-sm text-muted-foreground leading-relaxed">
                                                {t('upgrade.benefit4Desc')}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                </div>
            </div>
        </Layout>
    )
}
