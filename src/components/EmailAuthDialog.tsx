import * as React from "react";
import {
    Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger
} from "@/components/ui/dialog";
import {Tabs, TabsList, TabsTrigger, TabsContent} from "@/components/ui/tabs";
import {Label} from "@/components/ui/label";
import {Input} from "@/components/ui/input";
import {Button} from "@/components/ui/button";
import {t} from '@/i18n';
import {Mail, Loader2, Link2} from "lucide-react";
import {cn} from "@/lib/utils";
import {useAuth} from "@/contexts/AuthContext";
import {friendlyAuthMessage, validateEmailPassword} from "@/lib/authErrorMessages";

type TabKey = "signin" | "signup";

export default function EmailAuthDialog({
                                            triggerClassName,
                                            triggerText = "Sign in with email",
                                            defaultTab = "signin"
                                        }: {
    triggerClassName?: string;
    triggerText?: string;
    defaultTab?: TabKey;
}) {
    const {
        emailSignIn, emailSignUp, resetPassword, sendVerification,
        isLoading, user, lastAuthError, lastInfo, popupBlocked,
        emailLinkGuest,
    } = useAuth();

    const [open, setOpen] = React.useState(false);
    const [tab, setTab] = React.useState<TabKey>(defaultTab);
    const [email, setEmail] = React.useState("");
    const [password, setPassword] = React.useState("");
    const [displayName, setDisplayName] = React.useState("");

    const [fieldErrors, setFieldErrors] = React.useState<Record<string, string>>({});
    const [localInfo, setLocalInfo] = React.useState<string | undefined>();

    React.useEffect(() => {
        if (open) setTab(defaultTab);
    }, [open, defaultTab]);

    const handleSignIn = async (e: React.FormEvent) => {
        e.preventDefault();
        const errs = validateEmailPassword(email, password, false);
        setFieldErrors(errs);
        if (Object.keys(errs).length) return;
        await emailSignIn(email, password);
        setOpen(false);
    };

    const handleSignUp = async (e: React.FormEvent) => {
        e.preventDefault();
        const errs = validateEmailPassword(email, password, true);
        setFieldErrors(errs);
        if (Object.keys(errs).length) return;
        await emailSignUp(email, password, displayName);
        // keep dialog open so user can resend verification if needed
    };

    const handleReset = async () => {
        const trimmed = email.trim();
        if (!trimmed) {
            setFieldErrors({email: "Please enter your email to reset your password."});
            return;
        }
        await resetPassword(trimmed);
        setLocalInfo("We’ve sent a reset link.");
    };

    const handleLinkEmail = async () => {
        const errs = validateEmailPassword(email, password, true);
        setFieldErrors(errs);
        if (Object.keys(errs).length) return;
        await emailLinkGuest(email, password, displayName);
    };

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button className={cn("w-full justify-start", triggerClassName)} variant="ghost">
                    <Mail className="mr-2 h-4 w-4"/>
                    {triggerText}
                </Button>
            </DialogTrigger>

            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>{t('auth.email')}</DialogTitle>
                    <DialogDescription>
                        {tab === "signin"
                            ? t('auth.signInDesc')
                            : t('auth.signUpDesc')}
                    </DialogDescription>
                </DialogHeader>

                {(popupBlocked || lastAuthError || lastInfo || localInfo) && (
                    <div className="mb-3 space-y-2">
                        {popupBlocked && (
                            <div
                                className="rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                                {t('auth.popupBlocked')}
                            </div>
                        )}
                        {lastAuthError && (
                            <div className="rounded-md border border-red-300 bg-red-50 px-3 py-2 text-xs text-red-700">
                                {friendlyAuthMessage(undefined, lastAuthError)}
                            </div>
                        )}
                        {(lastInfo || localInfo) && (
                            <div
                                className="rounded-md border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
                                {lastInfo || localInfo}
                            </div>
                        )}
                    </div>
                )}

                <Tabs value={tab} onValueChange={(v) => setTab(v as TabKey)}>
                    <TabsList className="grid w-full grid-cols-2">
                        <TabsTrigger value="signin">{t('auth.signIn')}</TabsTrigger>
                        <TabsTrigger value="signup">{t('auth.createAccount')}</TabsTrigger>
                    </TabsList>

                    <TabsContent value="signin" className="mt-4">
                        <form onSubmit={handleSignIn} className="space-y-3">
                            <div className="space-y-1">
                                <Label htmlFor="email">{t('auth.email')}</Label>
                                <Input
                                    id="email"
                                    type="email"
                                    autoComplete="username"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                />
                                {fieldErrors.email && <p className="text-xs text-red-600 mt-1">{fieldErrors.email}</p>}
                            </div>
                            <div className="space-y-1">
                                <Label htmlFor="password">{t('auth.password')}</Label>
                                <Input
                                    id="password"
                                    type="password"
                                    autoComplete="current-password"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                />
                                {fieldErrors.password &&
                                    <p className="text-xs text-red-600 mt-1">{fieldErrors.password}</p>}
                            </div>

                            <div className="flex flex-col gap-2">
                                <Button type="submit" disabled={isLoading} className="w-full">
                                    {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : null}
                                    {t('auth.signIn')}
                                </Button>
                            </div>
                        </form>

                        <button
                            type="button"
                            onClick={handleReset}
                            className="mt-2 text-xs text-muted-foreground hover:underline"
                        >
                            {t('auth.forgotPassword')}
                        </button>
                    </TabsContent>

                    <TabsContent value="signup" className="mt-4">
                        <form onSubmit={handleSignUp} className="space-y-3">
                            <div className="space-y-1">
                                <Label htmlFor="name">{t('auth.name')}</Label>
                                <Input
                                    id="name"
                                    autoComplete="name"
                                    value={displayName}
                                    onChange={(e) => setDisplayName(e.target.value)}
                                />
                            </div>
                            <div className="space-y-1">
                                <Label htmlFor="email2">{t('auth.email')}</Label>
                                <Input
                                    id="email2"
                                    type="email"
                                    autoComplete="username"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                />
                                {fieldErrors.email && <p className="text-xs text-red-600 mt-1">{fieldErrors.email}</p>}
                            </div>
                            <div className="space-y-1">
                                <Label htmlFor="password2">{t('auth.password')}</Label>
                                <Input
                                    id="password2"
                                    type="password"
                                    autoComplete="new-password"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                />
                                {fieldErrors.password &&
                                    <p className="text-xs text-red-600 mt-1">{fieldErrors.password}</p>}
                                {!fieldErrors.password && (
                                    <p className="text-[11px] text-muted-foreground mt-1">{t('auth.passwordHint')}</p>
                                )}
                            </div>

                            <div className="flex flex-col gap-2">
                                <Button type="submit" disabled={isLoading} className="w-full">
                                    {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : null}
                                    {t('auth.createAccount')}
                                </Button>

                                <Button
                                    type="button"
                                    onClick={handleLinkEmail}
                                    disabled={isLoading}
                                    variant="secondary"
                                    className="w-full"
                                    title="Convert your guest session into an account with this email"
                                >
                                    {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> :
                                        <Link2 className="mr-2 h-4 w-4"/>}
                                    {t('auth.createAndKeepGuest')}
                                </Button>
                            </div>
                        </form>

                        {user?.email && !user.emailVerified && (
                            <Button variant="secondary" className="mt-2 w-full" onClick={sendVerification}>
                                Resend verification email
                            </Button>
                        )}
                    </TabsContent>
                </Tabs>
            </DialogContent>
        </Dialog>
    );
}
