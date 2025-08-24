import React, {useState} from "react"
import {Card, CardContent, CardHeader, CardTitle} from "@/components/ui/card"
import {Button} from "@/components/ui/button"
import {Badge} from "@/components/ui/badge"
import {Separator} from "@/components/ui/separator"
import {Crown, Check, Loader2, Zap, ArrowRight, ArrowLeft} from "lucide-react"
import {useAuth} from "@/contexts/AuthContext.tsx";
import {getSubscriptionLimits} from "@/lib/subscription.ts";
import {Helmet} from "react-helmet-async";
import Layout from "@/components/Layout.tsx";
import {Link, useLocation} from "react-router-dom";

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
                    <title>Already Premium | News Engine</title>

                    <link rel="canonical" href={canonical}/>
                    <meta property="og:url" content={canonical}/>

                    <meta property="og:title" content="Already Premium | News Engine"/>
                    <meta name="twitter:title" content="Already Premium | News Engine"/>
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
                                            <h2 className="text-2xl font-bold">You're already Premium!</h2>
                                            <p className="text-muted-foreground">
                                                You have access to all premium features. Manage your subscription from
                                                your
                                                account settings.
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
                                            <Link to="/subscription">
                                                <Button
                                                    size="lg"
                                                    className="inline-flex items-center bg-news-blue hover:bg-news-blue/90">
                                                    Manage Subscription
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
                <title>Upgrade | News Engine</title>

                <link rel="canonical" href={canonical}/>
                <meta property="og:url" content={canonical}/>

                <meta property="og:title" content="Upgrade | News Engine"/>
                <meta name="twitter:title" content="Upgrade | News Engine"/>
            </Helmet>

            <div className="min-h-screen">
                <div className="container mx-auto px-4 py-6">
                    <div className="max-w-4xl mx-auto space-y-8">

                        <div className="text-center space-y-6">
                            <div className="space-y-4">
                                <h1 className="text-4xl md:text-5xl font-bold bg-gradient-to-r from-news-blue via-news-teal to-news-purple bg-clip-text text-transparent">
                                    Supercharge Your News Experience
                                </h1>
                                <p className="text-xl text-muted-foreground max-w-2xl mx-auto leading-relaxed">
                                    Transform how you consume news with unlimited sources, intelligent filtering, and
                                    personalized
                                    notifications. Join thousands who've upgraded their information diet.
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
                                        <h3 className="font-semibold text-news-red">You're hitting your limits</h3>
                                    </div>
                                    <p className="text-sm text-muted-foreground">
                                        Don't let restrictions hold back your news discovery. Upgrade now to unlock
                                        unlimited potential.
                                    </p>
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                                        <div className="flex justify-between p-3 bg-background/50 rounded-lg">
                                            <span>Sources:</span>
                                            <span
                                                className={sourcesCount >= limits.maxSources ? "text-news-red font-medium" : ""}>
                                                {sourcesCount} / {limits.maxSources}
                                            </span>
                                        </div>
                                        <div className="flex justify-between p-3 bg-background/50 rounded-lg">
                                            <span>Keywords:</span>
                                            <span
                                                className={keywordsCount >= limits.maxKeywords ? "text-news-red font-medium" : ""}>
                                                {keywordsCount} / {limits.maxKeywords}
                                            </span>
                                        </div>
                                        <div className="flex justify-between p-3 bg-background/50 rounded-lg">
                                            <span>Daily Notifications:</span>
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
                                        <span className="text-xl">Free Plan</span>
                                        <Badge variant="outline" className="text-xs">
                                            Current
                                        </Badge>
                                    </CardTitle>
                                    <p className="text-sm text-muted-foreground">Perfect for getting started</p>
                                </CardHeader>
                                <CardContent className="space-y-6">
                                    <div className="text-center">
                                        <div className="text-4xl font-bold">$0</div>
                                        <div className="text-sm text-muted-foreground">Forever free</div>
                                    </div>

                                    <Separator/>

                                    <ul className="space-y-4">
                                        <li className="flex items-start gap-3">
                                            <Check className="h-5 w-5 text-news-green mt-0.5 flex-shrink-0"/>
                                            <div>
                                                <span className="text-sm font-medium">5 keywords maximum</span>
                                                <p className="text-xs text-muted-foreground">Track your most important
                                                    topics</p>
                                            </div>
                                        </li>
                                        <li className="flex items-start gap-3">
                                            <Check className="h-5 w-5 text-news-green mt-0.5 flex-shrink-0"/>
                                            <div>
                                                <span className="text-sm font-medium">10 news sources maximum</span>
                                                <p className="text-xs text-muted-foreground">Follow your favorite
                                                    publications</p>
                                            </div>
                                        </li>
                                        <li className="flex items-start gap-3">
                                            <Check className="h-5 w-5 text-news-green mt-0.5 flex-shrink-0"/>
                                            <div>
                                                <span className="text-sm font-medium">20 notifications per day</span>
                                                <p className="text-xs text-muted-foreground">Stay informed without
                                                    overwhelm</p>
                                            </div>
                                        </li>
                                        <li className="flex items-start gap-3 opacity-60">
                                            <div
                                                className="w-5 h-5 mt-0.5 flex-shrink-0 flex items-center justify-center">
                                                <div className="w-2 h-2 bg-news-red rounded-full"></div>
                                            </div>
                                            <div>
                                                <span className="text-sm">Includes advertisements</span>
                                                <p className="text-xs text-muted-foreground">Ads help keep the service
                                                    free</p>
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
                                        Most Popular
                                    </Badge>
                                </div>

                                <div
                                    className="absolute inset-0 bg-gradient-to-br from-news-yellow/5 via-transparent to-news-blue/5"></div>

                                <CardHeader className="pb-4 relative">
                                    <CardTitle className="flex items-center justify-between">
                                        <span className="text-xl">Premium Plan</span>
                                        <Badge variant="outline"
                                               className="bg-news-yellow/10 text-news-yellow border-news-yellow/20">
                                            <Zap className="h-3 w-3 mr-1"/>
                                            Upgrade
                                        </Badge>
                                    </CardTitle>
                                    <p className="text-sm text-muted-foreground">Unlimited news intelligence</p>
                                </CardHeader>
                                <CardContent className="space-y-6 relative">
                                    <div className="text-center">
                                        <div className="text-4xl font-bold">$1</div>
                                        <div className="text-sm text-muted-foreground">per month • Cancel anytime</div>
                                    </div>

                                    <Separator/>

                                    <ul className="space-y-4">
                                        <li className="flex items-start gap-3">
                                            <Check className="h-5 w-5 text-news-green mt-0.5 flex-shrink-0"/>
                                            <div>
                                            <span
                                                className="text-sm font-bold text-news-yellow">Unlimited keywords</span>
                                                <p className="text-xs text-muted-foreground">Track every topic that
                                                    matters
                                                    to you</p>
                                            </div>
                                        </li>
                                        <li className="flex items-start gap-3">
                                            <Check className="h-5 w-5 text-news-green mt-0.5 flex-shrink-0"/>
                                            <div>
                                            <span
                                                className="text-sm font-bold text-news-yellow">Unlimited news sources</span>
                                                <p className="text-xs text-muted-foreground">Access global news from any
                                                    publication</p>
                                            </div>
                                        </li>
                                        <li className="flex items-start gap-3">
                                            <Check className="h-5 w-5 text-news-green mt-0.5 flex-shrink-0"/>
                                            <div>
                                            <span
                                                className="text-sm font-bold text-news-yellow">Unlimited notifications</span>
                                                <p className="text-xs text-muted-foreground">Never miss breaking news
                                                    again</p>
                                            </div>
                                        </li>
                                        <li className="flex items-start gap-3">
                                            <Check className="h-5 w-5 text-news-green mt-0.5 flex-shrink-0"/>
                                            <div>
                                            <span
                                                className="text-sm font-bold text-news-yellow">Ad-free experience</span>
                                                <p className="text-xs text-muted-foreground">Pure, distraction-free news
                                                    consumption</p>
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
                                                Processing...
                                            </>
                                        ) : (
                                            <>
                                                <Crown className="h-4 w-4 mr-2"/>
                                                Upgrade to Premium
                                            </>
                                        )}
                                    </Button>

                                    <p className="text-xs text-center text-muted-foreground">
                                        🔒 Secure payment powered by Stripe
                                    </p>
                                </CardContent>
                            </Card>
                        </div>

                        <Card className="overflow-hidden">
                            <div className="bg-gradient-to-r from-news-blue/10 via-news-teal/10 to-news-purple/10 p-6">
                                <CardTitle className="text-2xl text-center mb-2">Why Premium Users Love News
                                    Engine</CardTitle>
                                <p className="text-center text-muted-foreground">
                                    Join thousands who've transformed their news experience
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
                                            <h3 className="font-bold text-lg mb-2">Unlimited Everything</h3>
                                            <p className="text-sm text-muted-foreground leading-relaxed">
                                                Break free from restrictions. Track unlimited sources, keywords, and get
                                                as
                                                many notifications as
                                                you need.
                                            </p>
                                        </div>
                                    </div>

                                    <div className="text-center space-y-4">
                                        <div
                                            className="p-4 bg-gradient-to-br from-news-green/20 to-news-green/10 rounded-2xl w-fit mx-auto">
                                            <Check className="h-8 w-8 text-news-green"/>
                                        </div>
                                        <div>
                                            <h3 className="font-bold text-lg mb-2">Crystal Clear Focus</h3>
                                            <p className="text-sm text-muted-foreground leading-relaxed">
                                                Enjoy a completely ad-free experience. Pure news, zero distractions,
                                                maximum
                                                focus on what
                                                matters.
                                            </p>
                                        </div>
                                    </div>

                                    <div className="text-center space-y-4">
                                        <div
                                            className="p-4 bg-gradient-to-br from-news-teal/20 to-news-teal/10 rounded-2xl w-fit mx-auto">
                                            <Crown className="h-8 w-8 text-news-teal"/>
                                        </div>
                                        <div>
                                            <h3 className="font-bold text-lg mb-2">VIP Treatment</h3>
                                            <p className="text-sm text-muted-foreground leading-relaxed">
                                                Get priority support when you need help. Our team is here to ensure your
                                                news experience is
                                                perfect.
                                            </p>
                                        </div>
                                    </div>

                                    <div className="text-center space-y-4">
                                        <div
                                            className="p-4 bg-gradient-to-br from-news-purple/20 to-news-purple/10 rounded-2xl w-fit mx-auto">
                                            <Zap className="h-8 w-8 text-news-purple"/>
                                        </div>
                                        <div>
                                            <h3 className="font-bold text-lg mb-2">Future-Ready</h3>
                                            <p className="text-sm text-muted-foreground leading-relaxed">
                                                Be the first to experience new features and improvements. Shape the
                                                future
                                                of news consumption.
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
