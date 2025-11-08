import * as React from "react";
import {useAuth} from "@/contexts/AuthContext";
import EmailAuthDialog from "@/components/EmailAuthDialog";

import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {Button} from "@/components/ui/button";
import {Avatar, AvatarFallback, AvatarImage} from "@/components/ui/avatar";

import {
    LogIn,
    LogOut,
    Settings,
    CreditCard,
    KeyRound,
    BadgeCheck,
    Loader2,
} from "lucide-react";
import {useNavigate} from "react-router-dom";

function initialsFromName(name?: string | null) {
    if (!name) return "U";
    const parts = name.trim().split(/\s+/);
    const first = parts[0]?.[0] ?? "";
    const last = parts[1]?.[0] ?? "";
    return (first + last || first).toUpperCase();
}

const UserMenu: React.FC = () => {
    const {
        user,
        userData,
        customerData,
        isLoading,
        linkOrSignInWithGoogle,
        sendVerification,
        resetPassword,
        signOut,
        popupBlocked,
    } = useAuth();
    const navigate = useNavigate();

    if (!user || !userData) return null

    const photoURL = userData?.photoURL || undefined;
    const displayName = userData?.displayName || "Guest";
    const email = user.email || undefined;
    const anon = !!user.isAnonymous;

    const isVerified = !!user.emailVerified || !email; // non-email accounts treated as verified
    const hasStripeCustomer = !!customerData?.stripeCustomerId;
    const isSubscribed = customerData?.subscription?.status === "active";

    const isPassword = user.providerData[0]?.providerId === "password";

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="sm" className="h-9 px-2">
                    <div className="flex items-center gap-2">
                        <Avatar className="h-7 w-7">
                            {photoURL ? (
                                <AvatarImage src={photoURL} alt={displayName}/>
                            ) : (
                                <AvatarFallback className="bg-news-blue text-xs">
                                    {initialsFromName(displayName)}
                                </AvatarFallback>
                            )}
                        </Avatar>
                        <span className="hidden sm:inline text-sm">
                            {displayName}
                        </span>
                    </div>
                </Button>
            </DropdownMenuTrigger>

            <DropdownMenuContent align="end" className="w-72" forceMount>
                <div className="flex items-center gap-3 p-3">
                    <Avatar className="h-10 w-10">
                        {photoURL ? (
                            <AvatarImage src={photoURL} alt={displayName}/>
                        ) : (
                            <AvatarFallback>{initialsFromName(displayName)}</AvatarFallback>
                        )}
                    </Avatar>
                    <div className="min-w-0">
                        <div className="flex items-center gap-1">
                            <p className="truncate font-medium">{displayName}</p>
                            {!anon && isVerified && (
                                <BadgeCheck className="h-4 w-4 text-emerald-600"/>
                            )}
                        </div>
                        <p className="truncate text-xs text-muted-foreground">
                            {email || "Anonymous session"}
                        </p>
                    </div>
                </div>

                {!isVerified && !anon && (
                    <div
                        className="mx-3 mb-2 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                        Your email isn’t verified yet.
                        <button
                            onClick={sendVerification}
                            className="ml-1 underline"
                        >
                            Resend verification
                        </button>
                    </div>
                )}

                {popupBlocked && (
                    <div
                        className="mx-3 mb-2 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                        A popup was blocked by your browser. Allow popups and try Google sign-in again.
                    </div>
                )}

                <DropdownMenuSeparator/>

                {/* When anonymous: show sign-in / create account actions like most platforms */}
                {anon ? (
                    <>
                        <DropdownMenuItem onClick={linkOrSignInWithGoogle} disabled={isLoading}
                                          className="cursor-pointer">
                            {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> :
                                <LogIn className="mr-2 h-4 w-4"/>}
                            <span>{popupBlocked ? "Popup blocked. Click again" : isLoading ? "Opening Google…" : "Sign in with Google"}</span>
                        </DropdownMenuItem>


                        {/* Email: sign in */}
                        <EmailAuthDialog
                            triggerClassName="w-full rounded-sm text-left hover:bg-accent px-2 py-2"
                            triggerText="Sign in with Email"
                        />

                        {/* Email: create account */}
                        <EmailAuthDialog
                            triggerClassName="w-full rounded-sm text-left hover:bg-accent px-2 py-2"
                            triggerText="Create account"
                        />

                        <DropdownMenuSeparator/>

                        <DropdownMenuItem
                            onClick={() => navigate("/settings")}
                            className="cursor-pointer"
                        >
                            <Settings className="mr-2 h-4 w-4"/>
                            <span>Settings</span>
                        </DropdownMenuItem>
                    </>
                ) : (
                    <>
                        {/* When authenticated */}
                        {email && isPassword && (
                            <DropdownMenuItem
                                onClick={() => resetPassword(email)}
                                className="cursor-pointer"
                            >
                                <KeyRound className="mr-2 h-4 w-4"/>
                                <span>Reset password</span>
                            </DropdownMenuItem>
                        )}

                        <DropdownMenuItem
                            onClick={() => navigate("/settings")}
                            className="cursor-pointer"
                        >
                            <Settings className="mr-2 h-4 w-4"/>
                            <span>Settings</span>
                        </DropdownMenuItem>

                        {hasStripeCustomer && (
                            <DropdownMenuItem
                                onClick={() => navigate("/subscription")}
                                className="cursor-pointer"
                            >
                                <CreditCard className="mr-2 h-4 w-4"/>
                                <span>{isSubscribed ? "Manage subscription" : "Subscription"}</span>
                            </DropdownMenuItem>
                        )}

                        <DropdownMenuSeparator/>

                        <DropdownMenuItem
                            onClick={signOut}
                            className="cursor-pointer text-destructive focus:text-destructive"
                        >
                            <LogOut className="mr-2 h-4 w-4"/>
                            <span>Sign out</span>
                        </DropdownMenuItem>
                    </>
                )}
            </DropdownMenuContent>
        </DropdownMenu>
    );
};

export default UserMenu;
