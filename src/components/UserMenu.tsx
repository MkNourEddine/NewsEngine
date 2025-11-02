import {useAuth} from "@/contexts/AuthContext.tsx";
import {Button} from "@/components/ui/button"
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {Avatar, AvatarFallback, AvatarImage} from "@/components/ui/avatar"
import {Badge} from "@/components/ui/badge"
import {LogOut, Crown, Settings, CreditCard} from "lucide-react"
import {Link} from "react-router-dom";

export function UserMenu() {
    const {user, userData, customerData, signOut} = useAuth()

    if (!user || !userData) return null

    const hasStripeCustomer = !!customerData?.stripeCustomerId;

    const isPremium = customerData?.subscription?.status === "active"

    const initials = userData.displayName
        ? userData.displayName
            .split(" ")
            .map((n) => n[0])
            .join("")
            .toUpperCase()
        : "AU"

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="relative h-10 w-10 rounded-full">
                    <Avatar className="h-10 w-10">
                        {userData.isAnonymous ? (
                            <img
                                src="data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMTIwIiBoZWlnaHQ9IjEyMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxwYXRoIGQ9Ik0wIDBoMTIwdjEyMEgweiIvPjxwYXRoIGQ9Ik02MCAwYzMzLjEzNyAwIDYwIDI2Ljg2MyA2MCA2MHMtMjYuODYzIDYwLTYwIDYwUzAgOTMuMTM3IDAgNjAgMjYuODYzIDAgNjAgMHptMTcuNSA2NC44MzdjLTYuNDU2IDAtMTEuODIyIDQuNTAyLTEzLjIyMiAxMC41MTYtMy4yNjctMS4zOTctNi4zLTEuMDA5LTguNTU2LS4wMzlDNTQuMjgzIDY5LjMgNDguOTE3IDY0LjgzNyA0Mi41IDY0LjgzN2MtNy41MDYgMC0xMy42MTEgNi4wOTItMTMuNjExIDEzLjU4MkMyOC44ODkgODUuOTA4IDM0Ljk5NCA5MiA0Mi41IDkyYzcuMTU2IDAgMTIuOTUtNS41MSAxMy40OTQtMTIuNDk1IDEuMTY3LS44MTUgNC4yNC0yLjMyOCA4LjAxMi4wNzhDNjQuNjI4IDg2LjUyOSA3MC4zODMgOTIgNzcuNSA5MmM3LjUwNiAwIDEzLjYxMS02LjA5MiAxMy42MTEtMTMuNTgxIDAtNy40OS02LjEwNS0xMy41ODItMTMuNjExLTEzLjU4MnptLTM1IDMuODhjNS4zNjcgMCA5LjcyMiA0LjM0NyA5LjcyMiA5LjcwMiAwIDUuMzU1LTQuMzU1IDkuNy05LjcyMiA5LjctNS4zNjcgMC05LjcyMi00LjM0NS05LjcyMi05LjcgMC01LjM1NSA0LjM1NS05LjcwMSA5LjcyMi05LjcwMXptMzUgMGM1LjM2NyAwIDkuNzIyIDQuMzQ3IDkuNzIyIDkuNzAyIDAgNS4zNTUtNC4zNTUgOS43LTkuNzIyIDkuNy01LjM2NyAwLTkuNzIyLTQuMzQ1LTkuNzIyLTkuNyAwLTUuMzU1IDQuMzU1LTkuNzAxIDkuNzIyLTkuNzAxek05NSA1N0gyNXY0aDcwdi00ek03Mi44NzQgMjkuMzRjLS44LTEuODItMi44NjYtMi43OC00Ljc4NS0yLjE0M0w2MCAyOS45MTRsLTguMTI4LTIuNzE3LS4xOTItLjA1OGMtMS45MjgtLjUzMy0zLjk1NC41MS00LjY2OSAyLjM4N0wzOC4xNDQgNTNoNDMuNzEyTDcyLjk1IDI5LjUyNnoiIGZpbGw9IiNEQURDRTAiLz48L2c+PC9zdmc+"
                                alt="Anonymous User"
                                className="h-full w-full object-cover rounded-full bg-news-blue p-1"
                            />
                        ) : (
                            <>
                                <AvatarImage src={userData.photoURL} alt={userData.displayName}/>
                                <AvatarFallback className="bg-news-blue text-white">{initials}</AvatarFallback>
                            </>
                        )}
                    </Avatar>

                    {isPremium && (
                        <Crown className="absolute -top-1 -right-1 h-4 w-4 text-news-yellow"/>
                    )}
                </Button>
            </DropdownMenuTrigger>

            <DropdownMenuContent className="w-56" align="end" forceMount>
                <div className="flex flex-col space-y-1 p-2">
                    {userData.isAnonymous ? (
                        <p className="text-sm font-medium leading-none">Anonymous User</p>
                    ) : (
                        <p className="text-sm font-medium leading-none">{userData.displayName}</p>
                    )}
                    {userData.email && <p className="text-xs leading-none text-muted-foreground">{userData.email}</p>}
                    <div className="flex items-center gap-2 mt-2">
                        {isPremium ? (
                            <Badge variant="secondary"
                                   className="bg-news-yellow/10 text-news-yellow border-news-yellow/20">
                                <Crown className="h-3 w-3 mr-1"/>
                                Premium
                            </Badge>
                        ) : (
                            <Badge variant="outline">Free Plan</Badge>
                        )}
                    </div>
                </div>

                <DropdownMenuSeparator/>

                {hasStripeCustomer && <Link to="/subscription">
                    <DropdownMenuItem>
                        <CreditCard className="mr-2 h-4 w-4"/>
                        <span>Subscription</span>
                    </DropdownMenuItem>
                </Link>}

                <Link to="/settings">
                    <DropdownMenuItem>
                        <Settings className="mr-2 h-4 w-4"/>
                        <span>Settings</span>
                    </DropdownMenuItem>
                </Link>

                {!userData.isAnonymous && (
                    <>
                        <DropdownMenuSeparator/>

                        <DropdownMenuItem onClick={signOut} className="text-destructive">
                            <LogOut className="mr-2 h-4 w-4"/>
                            <span>Sign out</span>
                        </DropdownMenuItem>
                    </>
                )}
            </DropdownMenuContent>
        </DropdownMenu>
    )
}
