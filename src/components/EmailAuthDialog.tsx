import * as React from "react";
import {
    Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger
} from "@/components/ui/dialog";
import {Tabs, TabsList, TabsTrigger, TabsContent} from "@/components/ui/tabs";
import {Label} from "@/components/ui/label";
import {Input} from "@/components/ui/input";
import {Button} from "@/components/ui/button";
import {Mail, Loader2} from "lucide-react";
import {cn} from "@/lib/utils";
import {useAuth} from "@/contexts/AuthContext.tsx";

export default function EmailAuthDialog({
                                            triggerClassName,
                                            triggerText = "Sign in with email",
                                        }: { triggerClassName?: string; triggerText?: string }) {
    const {
        emailSignIn, emailSignUp, resetPassword, sendVerification,
        isLoading, user, lastAuthError, popupBlocked
    } = useAuth();

    const [open, setOpen] = React.useState(false);
    const [email, setEmail] = React.useState("");
    const [password, setPassword] = React.useState("");
    const [displayName, setDisplayName] = React.useState("");

    const onSignIn = async (e: React.FormEvent) => {
        e.preventDefault();
        await emailSignIn(email, password);
        setOpen(false);
    };

    const onSignUp = async (e: React.FormEvent) => {
        e.preventDefault();
        await emailSignUp(email, password, displayName);
        // keep open; user may need to verify email
    };

    const onReset = async () => {
        if (!email) return;
        await resetPassword(email);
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
                    <DialogTitle>Email</DialogTitle>
                    <DialogDescription>
                        Sign in or create an account with your email and password.
                    </DialogDescription>
                </DialogHeader>

                {popupBlocked && (
                    <div
                        className="mb-3 rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                        Your browser blocked a popup. Allow popups for this site if you use Google sign-in.
                    </div>
                )}

                {lastAuthError && (
                    <div className="mb-3 rounded-md border border-red-300 bg-red-50 px-3 py-2 text-xs text-red-700">
                        {lastAuthError}
                    </div>
                )}

                <Tabs defaultValue="signin">
                    <TabsList className="grid w-full grid-cols-2">
                        <TabsTrigger value="signin">Sign in</TabsTrigger>
                        <TabsTrigger value="signup">Create account</TabsTrigger>
                    </TabsList>

                    <TabsContent value="signin" className="mt-4">
                        <form onSubmit={onSignIn} className="space-y-3">
                            <div className="space-y-1">
                                <Label htmlFor="email">Email</Label>
                                <Input id="email" type="email" autoComplete="username" value={email} onChange={e => setEmail(e.target.value)}
                                       required/>
                            </div>
                            <div className="space-y-1">
                                <Label htmlFor="password">Password</Label>
                                <Input id="password" type="password" autoComplete="current-password" value={password}
                                       onChange={e => setPassword(e.target.value)} required/>
                            </div>
                            <div className="flex items-center justify-between">
                                <Button type="submit" disabled={isLoading} className="w-full">
                                    {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : null}
                                    Sign in
                                </Button>
                            </div>
                        </form>

                        <button
                            type="button"
                            onClick={onReset}
                            className="mt-2 text-xs text-muted-foreground hover:underline"
                        >
                            Forgot password?
                        </button>
                    </TabsContent>

                    <TabsContent value="signup" className="mt-4">
                        <form onSubmit={onSignUp} className="space-y-3">
                            <div className="space-y-1">
                                <Label htmlFor="name">Display name</Label>
                                <Input id="name" autoComplete="name" value={displayName} onChange={e => setDisplayName(e.target.value)}/>
                            </div>
                            <div className="space-y-1">
                                <Label htmlFor="email2">Email</Label>
                                <Input id="email2" type="email" autoComplete="username" value={email} onChange={e => setEmail(e.target.value)}
                                       required/>
                            </div>
                            <div className="space-y-1">
                                <Label htmlFor="password2">Password</Label>
                                <Input id="password2" type="password" autoComplete="new-password" value={password}
                                       onChange={e => setPassword(e.target.value)} required/>
                            </div>
                            <Button type="submit" disabled={isLoading} className="w-full">
                                {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : null}
                                Create account
                            </Button>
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
