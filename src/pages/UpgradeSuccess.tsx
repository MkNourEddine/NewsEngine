import React, {useMemo, useState} from "react";
import {Link, useLocation, useNavigate} from "react-router-dom";
import {Helmet} from "react-helmet-async";
import Layout from "@/components/Layout.tsx";
import {Card, CardContent} from "@/components/ui/card";
import {Button} from "@/components/ui/button";
import {CheckCircle, Crown, ArrowRight, ExternalLink, Loader2, AlertTriangle, ArrowLeft} from "lucide-react";

const appUrl = import.meta.env.VITE_APP_URL;
const backendUrl = import.meta.env.VITE_BACKEND_URL;

export default function UpgradeSuccessPage() {
    const {search, pathname} = useLocation();
    const canonical = `${appUrl}${pathname}`;
    const [isLoading, setIsLoading] = useState(false);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);
    const navigate = useNavigate();

    const sessionId = useMemo(() => {
        const params = new URLSearchParams(search);
        return params.get("session_id");
    }, [search]);

    const handleManageSubscription = async () => {
        if (!sessionId) {
            navigate("/subscription");
            return;
        }

        setIsLoading(true);
        setErrorMsg(null);
        try {
            const res = await fetch(`${backendUrl}/create-portal-session`, {
                method: "POST",
                headers: {"Content-Type": "application/json"},
                body: JSON.stringify({session_id: sessionId}),
            });

            // Expecting JSON { url } as in your Subscription page
            const data = await res.json();

            if (!res.ok || !data?.url) {
                throw new Error(data?.error || "Could not create a portal session.");
            }

            window.location.assign(data.url);
        } catch (err: any) {
            console.error("Error accessing billing portal:", err);
            setErrorMsg(err?.message || "Something went wrong. Please try again.");
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <Layout>
            <Helmet>
                <title>Subscription Successful | News Engine</title>

                <link rel="canonical" href={canonical}/>
                <meta property="og:url" content={canonical}/>

                <meta property="og:title" content="Subscription Successful | News Engine"/>
                <meta name="twitter:title" content="Subscription Successful | News Engine"/>
            </Helmet>

            <div className="min-h-screen">
                <div className="container mx-auto px-4 py-6">
                    <div className="max-w-2xl mx-auto">
                        <Card className="border-news-green/20 bg-news-green/5">
                            <CardContent className="pt-6">
                                <div className="text-center space-y-6">
                                    {/* Success Icon */}
                                    <div className="relative">
                                        <div className="p-4 bg-news-green/10 rounded-full w-fit mx-auto">
                                            <CheckCircle className="h-12 w-12 text-news-green"/>
                                        </div>
                                        <div className="absolute -top-2 -right-2">
                                            <Crown className="h-8 w-8 text-news-yellow"/>
                                        </div>
                                    </div>

                                    {/* Success Message */}
                                    <div className="space-y-2">
                                        <h1 className="text-3xl font-bold text-news-green">Welcome to Premium!</h1>
                                        <p className="text-lg text-muted-foreground">Your upgrade was successful</p>
                                    </div>

                                    {/* Benefits */}
                                    <div className="space-y-4">
                                        <h2 className="text-xl font-semibold">You now have access to:</h2>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-left">
                                            <div
                                                className="flex items-center gap-3 p-3 bg-background rounded-lg border">
                                                <CheckCircle className="h-5 w-5 text-news-green flex-shrink-0"/>
                                                <span className="text-sm">Unlimited keywords</span>
                                            </div>
                                            <div
                                                className="flex items-center gap-3 p-3 bg-background rounded-lg border">
                                                <CheckCircle className="h-5 w-5 text-news-green flex-shrink-0"/>
                                                <span className="text-sm">Unlimited news sources</span>
                                            </div>
                                            <div
                                                className="flex items-center gap-3 p-3 bg-background rounded-lg border">
                                                <CheckCircle className="h-5 w-5 text-news-green flex-shrink-0"/>
                                                <span className="text-sm">Unlimited notifications</span>
                                            </div>
                                            <div
                                                className="flex items-center gap-3 p-3 bg-background rounded-lg border">
                                                <CheckCircle className="h-5 w-5 text-news-green flex-shrink-0"/>
                                                <span className="text-sm">Ad-free experience</span>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Error (if any) */}
                                    {errorMsg && (
                                        <div className="flex items-center gap-2 justify-center text-red-600 text-sm">
                                            <AlertTriangle className="h-4 w-4"/>
                                            <span>{errorMsg}</span>
                                        </div>
                                    )}

                                    {/* Actions */}
                                    <div className="flex flex-col sm:flex-row gap-3 justify-center">
                                        <Link to="/">
                                            <Button
                                                variant="outline" size="lg">
                                                <ArrowLeft className="h-4 w-4 mr-2"/>
                                                Go to Dashboard
                                            </Button>
                                        </Link>

                                        <Button
                                            size="lg"
                                            onClick={handleManageSubscription}
                                            disabled={isLoading}
                                            className="inline-flex items-center bg-news-blue hover:bg-news-blue/90"
                                            title={!sessionId ? "Missing session_id in URL" : "Open Billing Portal"}
                                        >
                                            {isLoading ? (
                                                <>
                                                    <Loader2 className="h-4 w-4 mr-2 animate-spin"/>
                                                    Loading...
                                                </>
                                            ) : (
                                                <>
                                                    {sessionId && <ExternalLink className="h-4 w-4 mr-2"/>}
                                                    Manage Subscription
                                                    {!sessionId && <ArrowRight className="h-4 w-4 ml-2"/>}
                                                </>
                                            )}
                                        </Button>
                                    </div>

                                    {/* Footer */}
                                    <div className="pt-6 border-t">
                                        <p className="text-sm text-muted-foreground">
                                            Thank you for upgrading! If you have any questions, feel free to contact our
                                            support team.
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
