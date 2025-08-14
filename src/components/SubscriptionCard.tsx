"use client"

import {useState} from "react"
import {Card, CardContent, CardHeader, CardTitle} from "@/components/ui/card"
import {Button} from "@/components/ui/button"
import {Badge} from "@/components/ui/badge"
import {Separator} from "@/components/ui/separator"
import {Crown, ExternalLink, Loader2} from "lucide-react"
import {useAuth} from "@/contexts/AuthContext.tsx";

export function SubscriptionCard() {
    const {userData, customerData} = useAuth()
    const [isLoading, setIsLoading] = useState(false)

    if (!userData) return null

    const handleManageSubscription = async () => {
        console.log(userData,customerData)
        if (!customerData?.checkoutSessions) return;

        const session_id = Object.entries(customerData.checkoutSessions).sort(([, a], [, b]) => b.updatedAt - a.updatedAt)[0]?.[0];

        console.log(session_id);

        setIsLoading(true)
        try {
            const response = await fetch(`${import.meta.env.VITE_BACKEND_URL}/create-portal-session`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({session_id}),
            })

            if (response.ok) {
                window.location.href = response.url
            }
        } catch (error) {
            console.error("Error accessing billing portal:", error)
        } finally {
            setIsLoading(false)
        }
    }

    return (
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
    )
}
