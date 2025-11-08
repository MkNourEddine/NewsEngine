import * as React from "react";
import {useEffect, useState} from "react";
import {Button} from "@/components/ui/button";
import {useAuth} from "@/contexts/AuthContext";
import EmailAuthDialog from "@/components/EmailAuthDialog";
import {LogIn, AlertTriangle, Loader2, X, User} from "lucide-react";

const DISMISS_KEY = "signInBannerDismissed";

const SignInBanner: React.FC = () => {
    const [isDismissed, setIsDismissed] = useState(true);

    const {
        user,
        isLoading,
        linkOrSignInWithGoogle,
        popupBlocked,
        lastAuthError,
    } = useAuth();

    // Load dismissal state from sessionStorage
    useEffect(() => {
        const dismissed = sessionStorage.getItem(DISMISS_KEY);
        if (dismissed !== "true") {
            setIsDismissed(false);
        }
    }, []);

    // Save dismissal state when user clicks X
    const handleDismiss = () => {
        setIsDismissed(true);
        sessionStorage.setItem(DISMISS_KEY, "true");
    };

    // Don't show if user is not anonymous or banner is dismissed
    if (!user?.isAnonymous || isDismissed) {
        return null;
    }

    const showPopupMsg =
        popupBlocked ||
        (lastAuthError &&
            /popup\s+was\s+blocked|auth\/popup-blocked/i.test(lastAuthError));

    return (
        <div className="mx-auto w-full max-w-5xl rounded-xl border bg-card p-4 sm:p-5 shadow-sm">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3 min-w-0">
                    <div className="p-2 rounded-full bg-primary/10">
                        <User className="h-4 w-4"/>
                    </div>
                    <div className="min-w-0">
                        <h3 className="text-base font-semibold leading-6">
                            Sign in to personalize your experience
                        </h3>
                        <p className="mt-1 text-sm text-muted-foreground">
                            Use Google or email to save preferences and sync across devices.
                        </p>
                    </div>
                </div>

                <div className="flex w-full items-stretch gap-2 sm:w-auto">
                    <Button
                        onClick={linkOrSignInWithGoogle}
                        disabled={isLoading}
                        className="w-full sm:w-auto"
                    >
                        {isLoading ? (
                            <Loader2 className="mr-2 h-4 w-4 animate-spin"/>
                        ) : (
                            <LogIn className="mr-2 h-4 w-4"/>
                        )}
                        {popupBlocked
                            ? "Popup blocked — click again"
                            : isLoading
                                ? "Opening Google…"
                                : "Sign in with Google"}
                    </Button>

                    <EmailAuthDialog
                        triggerClassName="w-full sm:w-auto"
                        triggerText="Use Email"
                    />

                    <Button
                        onClick={handleDismiss}
                        variant="ghost"
                        size="icon"
                        className="h-9 w-9"
                        aria-label="Dismiss sign-in banner"
                    >
                        <X className="h-4 w-4"/>
                    </Button>
                </div>
            </div>

            {showPopupMsg && (
                <div
                    role="alert"
                    aria-live="polite"
                    className="mt-3 flex items-start gap-2 rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900"
                >
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0"/>
                    <div>
                        <p className="font-medium">Popup was blocked by your browser.</p>
                        <p className="text-amber-800/90">
                            Allow popups for this site and click{" "}
                            <span className="font-medium">“Sign in with Google”</span> again.
                        </p>
                    </div>
                </div>
            )}

            {lastAuthError && !showPopupMsg && (
                <div
                    role="alert"
                    aria-live="polite"
                    className="mt-3 rounded-md border border-red-300 bg-red-50 p-3 text-sm text-red-800"
                >
                    {lastAuthError}
                </div>
            )}
        </div>
    );
};

export default SignInBanner;
