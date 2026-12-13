"use client";

import { memo } from "react";
import { BadgeCheck, LayoutDashboard, LifeBuoy, LoaderCircle, LogOut, MessageSquare, Settings, type LucideIcon } from "lucide-react";
import { roleLabel } from "@/lib/roles";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import Routes from "@/Routes";
import Link from "next/link";
import { useRouter } from "next/navigation";
import useResponsive from "@/hooks/useResponsive";
import { useAuth } from "@/hooks/useAuth";

// NoUser component for unauthenticated state
export const NoUser = memo(() => (
  <div className='flex items-center gap-2'>
    <Link href={Routes.login}>
      <Button variant='outline' size='sm' className="md:w-fit w-full px-6">Sign In</Button>
    </Link>
    <Link href={Routes.signup}>
      <Button size='sm' className="md:w-fit px-6 w-full">Sign Up</Button>
    </Link>
  </div>
  
));
NoUser.displayName = "NoUser";

const QUICK_LINKS: { label: string; href: string; icon: LucideIcon }[] = [
  { label: "Dashboard", href: Routes.dashboard.home, icon: LayoutDashboard },
  { label: "Messages", href: Routes.dashboard.engagement.message, icon: MessageSquare },
  { label: "Verification", href: Routes.dashboard["account management"].verification, icon: BadgeCheck },
  { label: "Help & contact", href: Routes.contact, icon: LifeBuoy },
];

// Main UserMenu component
const UserMenu = memo(() => {

  const router = useRouter();
  const isDesktop = useResponsive() === "desktop";
  const { user, isPending} = useAuth();
  const {logOut} = useAuth()


  if (isPending) return <LoaderCircle className="w-4 h-4 animate-spin" />;
  if (!user) return <NoUser />;

  const avatarFallback = user?.name?.slice(0, 2) || user.email?.slice(0, 2) || "G";

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Avatar role="button" tabIndex={0} aria-label="Account menu" className="w-10 h-10 border-2 border-muted p-[1px] cursor-pointer ">
          <AvatarImage
            src={user.image || ""}
            className="w-full h-full object-cover rounded-full"
            alt="User Avatar"
          />
          <AvatarFallback className="uppercase text-sm">{avatarFallback}</AvatarFallback>
        </Avatar>
      </PopoverTrigger>
      <PopoverContent className="w-[400px] flex flex-col p-0 mr-5" sideOffset={15}>
        <div className="p-4 flex items-start gap-2">
          <Avatar className="w-11 h-11 border-2 border-muted p-[1px]">
            <AvatarImage className="w-full h-full object-cover rounded-full" src={user.image || ""} alt="User Avatar" />
            <AvatarFallback className="uppercase text-sm">{avatarFallback}</AvatarFallback>
          </Avatar>
          <div className="flex flex-col gap-2 w-full">
            <div>
              <p className="flex items-center gap-2 text-xs capitalize">{user.name || "Guest"}
                {roleLabel(user.role) && <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-medium normal-case text-primary">{roleLabel(user.role)}</span>}
              </p>
              <p className="text-muted-foreground text-[11px] lowercase">{user.email}</p>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <Button
                onClick={() => router.push(Routes.dashboard["account management"]["account information"])}
                variant="outline"
                size="sm"
                className="text-[11px] flex items-center gap-2"
              >
                <Settings className="w-4" />
                Manage Account
              </Button>
              <Button
                onClick={logOut}
                variant="outline"
                size="sm"
                className="text-[11px] flex items-center gap-2"
              >
                <LogOut className="w-4" />
                Sign-Out
              </Button>
            </div>
          </div>
        </div>
        <nav aria-label="Account shortcuts" className="grid grid-cols-2 gap-1 border-t p-2">
          {QUICK_LINKS.map(({ label, href, icon: Icon }) => (
            <Link key={href} href={href} className="flex items-center gap-2 rounded-lg px-3 py-2 text-[11px] font-medium text-slate-700 hover:bg-muted hover:text-primary">
              <Icon aria-hidden className="size-4 text-primary" /> {label}
            </Link>
          ))}
        </nav>
        <div className="w-full flex items-center justify-center border-t p-4 bg-muted rounded-b-md">
          <p className="text-[10px] text-muted-foreground">RentCreeb &copy; {new Date().getFullYear()} All Rights Reserved.</p>
        </div>
      </PopoverContent>
    </Popover>
    
  )
});

UserMenu.displayName = "UserMenu";

export default UserMenu;
