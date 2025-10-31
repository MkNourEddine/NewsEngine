import {useEffect, useState} from "react";
import {useAuth} from "@/contexts/AuthContext.tsx";
import {Card} from "@/components/ui/card.tsx";
import {User, X} from "lucide-react";
import {Button} from "@/components/ui/button.tsx";

export function SignInBanner() {
    const [isDismissed, setIsDismissed] = useState(true)
    const {user, linkOrSignInWithGoogle, isLoading} = useAuth()

    // Load dismissal state from sessionStorage
    useEffect(() => {
        const dismissed = sessionStorage.getItem("signInBannerDismissed");

        if (dismissed !== "true") {
            setIsDismissed(false);
        }
    }, []);

    // Save dismissal state when user clicks X
    const handleDismiss = () => {
        setIsDismissed(true);
        sessionStorage.setItem("signInBannerDismissed", "true");
    };

    // Don't show if user is not anonymous or banner is dismissed
    if (!user?.isAnonymous || isDismissed) {
        return null
    }

    return (
        <Card className="mx-4 mt-4 p-4 bg-gradient-to-r from-news-blue/10 to-news-teal/10 border-news-blue/20">
            <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                    <div className="p-2 bg-news-blue/10 rounded-full">
                        <User className="h-4 w-4 text-news-blue"/>
                    </div>
                    <div>
                        <p className="text-sm font-medium text-foreground">Connect with Google to sync your data</p>
                        <p className="text-xs text-muted-foreground">Keep your sources and keywords safe across
                            devices</p>
                    </div>
                </div>

                <div className="flex items-center gap-2">
                    <Button
                        onClick={linkOrSignInWithGoogle}
                        disabled={isLoading}
                        size="sm"
                        className="bg-news-blue hover:bg-news-blue/90"
                    >
                        {isLoading ? "Connecting..." : "Connect"}
                    </Button>
                    <Button onClick={handleDismiss} variant="ghost" size="sm" className="h-8 w-8 p-0">
                        <X className="h-4 w-4"/>
                    </Button>
                </div>
            </div>
        </Card>
    )
}
