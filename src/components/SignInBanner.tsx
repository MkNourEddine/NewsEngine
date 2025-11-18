import * as React from "react";
import {useEffect, useState} from "react";
import {Button} from "@/components/ui/button";
import {useAuth} from "@/contexts/AuthContext";
import EmailAuthDialog from "@/components/EmailAuthDialog";
import {
    LogIn,
    AlertTriangle,
    Loader2,
    X,
    User as UserIcon,
    Link2,
} from "lucide-react";

const DISMISS_KEY = "signInBannerDismissed";

const SignInBanner: React.FC = () => {
    const [isDismissed, setIsDismissed] = useState(true);

    const {
        user,
        isLoading,
        popupBlocked,
        lastInfo,
        lastAuthError,
        googleContinue,
        googleLinkGuest,
    } = useAuth();

    useEffect(() => {
        const dismissed = sessionStorage.getItem(DISMISS_KEY);
        if (dismissed !== "true") {
            setIsDismissed(false);
        }
    }, []);

    const handleDismiss = () => {
        setIsDismissed(true);
        sessionStorage.setItem(DISMISS_KEY, "true");
    };

    if (isDismissed) {
        return null;
    }

    if (!user?.isAnonymous) {
        if (lastInfo) {
            return (
                <div className="mt-2 mx-auto w-full max-w-4xl rounded-xl border bg-card shadow-sm">
                    <div
                        role="status"
                        aria-live="polite"
                        className="flex items-start gap-2 rounded-md border border-emerald-300 bg-emerald-50 p-3 text-sm text-emerald-800 dark:border-emerald-800/50 dark:bg-emerald-950/40 dark:text-emerald-200"
                    >
                        <UserIcon className="mt-0.5 h-4 w-4 shrink-0"/>
                        <p className="min-w-0 break-words">{lastInfo}</p>
                    </div>
                </div>
            );
        } else {
            return null;
        }
    }

    const showPopupMsg =
        popupBlocked ||
        (lastAuthError &&
            /popup\s+was\s+blocked|auth\/popup-blocked/i.test(lastAuthError));

    return (
        <div className="mt-2 mx-auto w-full max-w-6xl rounded-xl border bg-card p-3 sm:p-4 md:p-5 shadow-sm">
            <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                {/* Left: Icon + text */}
                <div className="flex items-start gap-3 min-w-0">
                    <div className="p-2 rounded-full bg-primary/10 shrink-0">
                        <UserIcon className="h-4 w-4"/>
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

                {/* Right: Actions */}
                <div className="flex w-full flex-col gap-2 sm:flex-row sm:flex-wrap sm:justify-end md:w-auto">
                    <Button
                        onClick={googleContinue}
                        disabled={isLoading}
                        className="w-full sm:w-auto sm:flex-1 md:flex-none"
                    >
                        {isLoading ? (
                            <Loader2 className="mr-2 h-4 w-4 animate-spin"/>
                        ) : (
                            <LogIn className="mr-2 h-4 w-4"/>
                        )}
                        {popupBlocked
                            ? "Popup blocked – allow popups and try again"
                            : isLoading
                                ? "Opening Google…"
                                : "Continue with Google"}
                    </Button>

                    <Button
                        onClick={googleLinkGuest}
                        disabled={isLoading}
                        variant="secondary"
                        className="w-full sm:w-auto sm:flex-1 md:flex-none"
                    >
                        {isLoading ? (
                            <Loader2 className="mr-2 h-4 w-4 animate-spin"/>
                        ) : (
                            <Link2 className="mr-2 h-4 w-4"/>
                        )}
                        Keep guest data
                    </Button>

                    <EmailAuthDialog
                        triggerClassName="w-full sm:w-auto sm:flex-1 md:flex-none"
                        triggerText="Use Email"
                        defaultTab="signin"
                    />

                    <div className="flex justify-end sm:justify-center md:justify-end">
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
                            <span className="font-medium">“Continue with Google”</span> again.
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
