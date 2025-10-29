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

    const isPremium = customerData?.subscription?.status === "active"
    const displayName = userData.displayName || "Anonymous User"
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
                        <AvatarImage src={userData.photoURL} alt={displayName}/>
                        <AvatarFallback className="bg-news-blue text-white">{initials}</AvatarFallback>
                    </Avatar>
                    {isPremium && <Crown className="absolute -top-1 -right-1 h-4 w-4 text-news-yellow"/>}
                </Button>
            </DropdownMenuTrigger>

            <DropdownMenuContent className="w-56" align="end" forceMount>
                <div className="flex flex-col space-y-1 p-2">
                    <p className="text-sm font-medium leading-none">{displayName}</p>
                    {userData.email && <p className="text-xs leading-none text-muted-foreground">{userData.email}</p>}
                    <div className="flex items-center gap-2 mt-2">
                        {isPremium ? (
                            <Badge variant="secondary"
                                   className="bg-news-yellow/10 text-news-yellow border-news-yellow/20">
                                <Crown className="h-3 w-3 mr-1"/>
                                Premium
                            </Badge>
                        ) : (
                            <Badge variant="outline">Free</Badge>
                        )}
                        {userData.isAnonymous && (
                            <Badge variant="outline" className="text-xs">
                                Anonymous
                            </Badge>
                        )}
                    </div>
                </div>

                <DropdownMenuSeparator/>

                <Link to="/subscription">
                    <DropdownMenuItem>
                        <CreditCard className="mr-2 h-4 w-4"/>
                        <span>Subscription</span>
                    </DropdownMenuItem>
                </Link>

                <Link to="/settings">
                    <DropdownMenuItem>
                        <Settings className="mr-2 h-4 w-4"/>
                        <span>Settings</span>
                    </DropdownMenuItem>
                </Link>

                <DropdownMenuSeparator/>

                <DropdownMenuItem onClick={signOut} className="text-destructive">
                    <LogOut className="mr-2 h-4 w-4"/>
                    <span>Sign out</span>
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
    )
}
