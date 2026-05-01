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
    LogOut,
    Settings,
    CreditCard,
    BadgeCheck,
    Loader2,
    Link2,
    User as UserIcon,
    Chrome,
    Key
} from "lucide-react";
import {useNavigate} from "react-router-dom";
import {t} from "@/i18n";
import {getRelativeTime} from "@/lib/utils.ts";
import {Badge} from "@/components/ui/badge.tsx";

const UserMenu: React.FC = () => {
    const {
        user,
        userData,
        customerData,
        isLoading,
        googleContinue,
        googleLinkGuest,
        sendVerification,
        resetPassword,
        signOut,
        popupBlocked,
    } = useAuth();

    const navigate = useNavigate();

    if (!user || !userData) return null;

    const photoURL = userData?.photoURL || undefined;
    const displayName = userData?.displayName || t('auth.guest');
    const email = user.email || undefined;
    const anon = !!user.isAnonymous;

    const isVerified = !!user.emailVerified;
    const hasStripeCustomer = !!customerData?.stripeCustomerId;
    const isSubscribed = customerData?.subscription?.status === "active";

    const isPassword = user.providerData[0]?.providerId === "password";

    const rawLastLogin = (user.metadata as any)?.lastLoginAt ?? null;

    const lastLoginRelative = rawLastLogin ? getRelativeTime(rawLastLogin) : null;

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="sm" className="h-9 px-2">
                    <div className="flex items-center gap-2">
                        <Avatar className="h-7 w-7">
                            {photoURL && (
                                <AvatarImage src={photoURL} alt={displayName}/>
                            )}
                            <AvatarFallback className="bg-muted text-muted-foreground">
                                <UserIcon className="h-4 w-4"/>
                            </AvatarFallback>
                        </Avatar>
                        <div className="flex flex-col items-start">
                            <span className="max-w-[120px] truncate text-xs font-medium">
                                {displayName}
                            </span>
                        </div>
                    </div>
                </Button>
            </DropdownMenuTrigger>

            <DropdownMenuContent align="end" className="w-72" forceMount>
                <div className="flex items-center gap-3 p-3">
                    <Avatar className="h-10 w-10">
                        {photoURL && (
                            <AvatarImage src={photoURL} alt={displayName}/>
                        )}
                        <AvatarFallback className="bg-muted text-muted-foreground">
                            <UserIcon/>
                        </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                        <div className="flex items-center gap-1">
                            <p className="truncate font-medium">{displayName}</p>
                            {!anon && isVerified && (
                                <BadgeCheck className="h-4 w-4 text-emerald-600"/>
                            )}
                            {isSubscribed && (
                                <Badge variant="outline"
                                       className="text-xs bg-green-50 text-green-700 border-green-200">
                                    {t('auth.premium')}
                                </Badge>
                            )}
                        </div>
                        <p className="truncate text-xs text-muted-foreground">
                            {email || t('auth.anonymousSession')}
                        </p>

                        {lastLoginRelative && (
                            <p className="text-[11px] text-muted-foreground">
                                {anon
                                    ? t('auth.sessionCreated')
                                    : t('auth.lastSignedIn')}
                                &nbsp;{lastLoginRelative}
                            </p>
                        )}
                    </div>
                </div>

                {email && !isVerified && !anon && (
                    <div
                        className="mx-3 mb-2 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                        {t('auth.emailNotVerified')}
                        <button
                            onClick={sendVerification}
                            className="ml-1 underline"
                        >
                            {t('auth.resendVerification')}
                        </button>
                    </div>
                )}

                {popupBlocked && (
                    <div
                        className="mx-3 mb-2 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                        {t('auth.popupBlocked')}
                    </div>
                )}

                <DropdownMenuSeparator/>

                {anon ? (
                    <>
                        <DropdownMenuItem
                            onClick={googleContinue}
                            disabled={isLoading}
                            className="cursor-pointer"
                        >
                            {isLoading ? (
                                <Loader2 className="mr-2 h-4 w-4 animate-spin"/>
                            ) : (
                                <Chrome className="mr-2 h-4 w-4"/>
                            )}
                            <span>{t('auth.signInWithGoogle')}</span>
                        </DropdownMenuItem>

                        <DropdownMenuItem
                            onClick={googleLinkGuest}
                            disabled={isLoading}
                            className="cursor-pointer"
                        >
                            {isLoading ? (
                                <Loader2 className="mr-2 h-4 w-4 animate-spin"/>
                            ) : (
                                <Link2 className="mr-2 h-4 w-4"/>
                            )}
                            <span>{t('auth.linkGuestDataGoogle')}</span>
                        </DropdownMenuItem>

                        <EmailAuthDialog
                            triggerClassName="w-full rounded-sm px-2 py-2 text-left hover:bg-accent text-sm"
                            triggerText={t('auth.signInWithEmail')}
                            defaultTab="signin"
                        />
                        <EmailAuthDialog
                            triggerClassName="w-full rounded-sm px-2 py-2 text-left hover:bg-accent text-sm"
                            triggerText={t('auth.createAccount')}
                            defaultTab="signup"
                        />

                        <DropdownMenuSeparator/>

                        <DropdownMenuItem
                            onClick={() => navigate("/settings")}
                            className="cursor-pointer"
                        >
                            <Settings className="mr-2 h-4 w-4"/>
                            <span>{t('auth.settings')}</span>
                        </DropdownMenuItem>
                    </>
                ) : (
                    <>
                        {email && isPassword && (
                            <DropdownMenuItem
                                onClick={() => resetPassword(email)}
                                className="cursor-pointer"
                            >
                                <Key className="mr-2 h-4 w-4"/>
                                <span>{t('auth.resetPassword')}</span>
                            </DropdownMenuItem>
                        )}

                        <DropdownMenuItem
                            onClick={() => navigate("/settings")}
                            className="cursor-pointer"
                        >
                            <Settings className="mr-2 h-4 w-4"/>
                            <span>{t('auth.settings')}</span>
                        </DropdownMenuItem>

                        {hasStripeCustomer && (
                            <DropdownMenuItem
                                onClick={() => navigate("/subscription")}
                                className="cursor-pointer"
                            >
                                <CreditCard className="mr-2 h-4 w-4"/>
                                <span>
                                    {isSubscribed
                                        ? t('auth.manageSubscription')
                                        : t('auth.subscription')}
                                </span>
                            </DropdownMenuItem>
                        )}

                        <DropdownMenuSeparator/>

                        <DropdownMenuItem
                            onClick={signOut}
                            className="cursor-pointer text-destructive focus:text-destructive"
                        >
                            <LogOut className="mr-2 h-4 w-4"/>
                            <span>{t('auth.signOut')}</span>
                        </DropdownMenuItem>
                    </>
                )}
            </DropdownMenuContent>
        </DropdownMenu>
    );
};

export default UserMenu;
