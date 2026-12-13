"use client";

import { useEffect, useState, type CSSProperties } from "react";
import Logo from "@/components/Logo";
import { ChevronRight, LayoutDashboard, LogOut, Menu, Settings, X } from "lucide-react";
import { useVisibleNav } from "./navConfig";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import Notification from "@/components/Notification";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import Routes from "@/Routes";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";
import MessageNotification from "@/components/MessageNotification";
import { cn } from "@/lib/utils";
import { NoUser } from "./userMenu";
import { navFor } from "@/sections/dashboard/nav";

/* Menu item entrance animation (plays each time the sheet / accordion mounts) */
const MENU_CSS = `
@keyframes mh-in {
  from { opacity: 0; transform: translate3d(-14px, 0, 0); }
  to   { opacity: 1; transform: none; }
}
@keyframes mh-glow {
  0%, 100% { transform: translate3d(0, 0, 0); }
  50%      { transform: translate3d(0, -14px, 0); }
}
@media (prefers-reduced-motion: no-preference) {
  .mh-item { animation: mh-in 0.45s cubic-bezier(0.22, 1, 0.36, 1) both; animation-delay: calc(var(--i, 0) * 40ms + 120ms); }
  .mh-sub  { animation: mh-in 0.35s cubic-bezier(0.22, 1, 0.36, 1) both; animation-delay: calc(var(--i, 0) * 45ms); }
  .mh-glow { animation: mh-glow 8s ease-in-out infinite; }
}
`;

const stagger = (i: number) => ({ "--i": i }) as CSSProperties;

const isActivePath = (pathname: string | null, href?: string) => {
  if (!pathname || !href || href === "#") return false;
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
};

export default function MobileHeader() {
  const [open, setOpen] = useState(false);
  const visibleNav = useVisibleNav();
  const [isSticky, setIsSticky] = useState(true);
  const { user, logOut } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const avatarFallback = (user && user?.name?.slice(0, 2)) || user?.email?.slice(0, 2) || "G";

  useEffect(() => {
    let timeout: NodeJS.Timeout;

    const handleScroll = () => {
      setIsSticky(true);
      clearTimeout(timeout);
      timeout = setTimeout(() => {
        setIsSticky(false);
      }, 3000);
    };

    window.addEventListener("scroll", handleScroll);
    return () => {
      window.removeEventListener("scroll", handleScroll);
      clearTimeout(timeout);
    };
  }, []);

  return (
    <div
      className={cn(
        "z-[50] flex h-full min-h-16 w-full items-center justify-between border-b border-slate-200/70 bg-background/70 px-3 py-3 shadow-[0_1px_0_0_rgba(15,23,42,0.03),0_8px_24px_-16px_rgba(15,23,42,0.25)] backdrop-blur-xl transition-all duration-300",
        isSticky ? "sticky left-0 top-0" : "static left-0 top-0",
        open && "pointer-events-none z-0 opacity-0",
      )}
    >
      <div className="flex items-center justify-start">{!open && <Logo />}</div>

      <div className="flex items-center justify-end gap-3">
        {user && (
          <div className="flex items-center gap-0.5 rounded-full border border-slate-200/80 bg-white/70 px-1.5 py-0.5 shadow-sm">
            <Notification />
            <span aria-hidden className="h-4 w-px bg-slate-200" />
            <MessageNotification />
          </div>
        )}

        <Sheet onOpenChange={setOpen} open={open}>
          <SheetTrigger asChild>
            {user ? (
              <Avatar className="size-10 cursor-pointer ring-2 ring-primary/30 ring-offset-2 ring-offset-background transition-all duration-300 hover:ring-primary active:scale-95">
                <AvatarImage
                  src={user.image || ""}
                  className="h-full w-full rounded-full object-cover"
                  alt="User Avatar"
                />
                <AvatarFallback className="bg-gradient-to-br from-primary to-blue-500 text-sm font-semibold uppercase text-white">
                  {avatarFallback}
                </AvatarFallback>
              </Avatar>
            ) : (
              <Button
                size="icon"
                aria-label="Open menu"
                className="rounded-full shadow-md shadow-primary/30 transition-transform duration-300 active:scale-90"
              >
                <Menu className="w-4" />
              </Button>
            )}
          </SheetTrigger>

          <SheetContent className="flex h-full flex-col gap-0 border-0 bg-slate-50 p-0">
            <style>{MENU_CSS}</style>

            {/* Header */}
            <div className="relative shrink-0 overflow-hidden bg-gradient-to-br from-slate-950 via-slate-900 to-blue-950">
              <div aria-hidden className="mh-glow pointer-events-none absolute -right-10 -top-12 size-44 rounded-full bg-primary/30 blur-3xl" />
              <div aria-hidden className="mh-glow pointer-events-none absolute -bottom-16 -left-10 size-40 rounded-full bg-blue-400/10 blur-3xl [animation-delay:-3s]" />

              <SheetHeader className="relative flex min-h-16 flex-row items-start justify-between px-4 pt-4">
                <div className="flex flex-col items-start gap-1">
                  <Logo isDark />
                  <p className="text-[11px] lowercase text-slate-400">One home at a time...</p>
                </div>

                <button
                  onClick={() => setOpen(false)}
                  aria-label="Close menu"
                  className="z-[100] flex size-9 items-center justify-center rounded-full border border-white/10 bg-white/10 outline-none transition-all duration-300 hover:rotate-90 hover:bg-white/20"
                >
                  <X className="size-4 text-white" />
                </button>
              </SheetHeader>

              {user ? (
                <div className="relative mx-4 mb-4 mt-3 flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 p-3 backdrop-blur">
                  <Avatar className="size-11 ring-2 ring-primary/60">
                    <AvatarImage src={user.image || ""} className="h-full w-full rounded-full object-cover" alt="User Avatar" />
                    <AvatarFallback className="bg-gradient-to-br from-primary to-blue-500 text-sm font-semibold uppercase text-white">
                      {avatarFallback}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex min-w-0 flex-col">
                    <p className="truncate text-xs font-semibold text-white">{user.name || "Welcome back"}</p>
                    <p className="truncate text-[11px] text-slate-400">{user.email}</p>
                  </div>
                  {user.role && (
                    <span className="ml-auto shrink-0 rounded-full bg-primary/20 px-2 py-0.5 text-[10px] font-medium capitalize text-primary">
                      {String(user.role).toLowerCase()}
                    </span>
                  )}
                </div>
              ) : (
                <div className="h-4" />
              )}
            </div>

            {/* Links */}
            <div className="flex min-h-0 w-full flex-1 flex-col items-start overflow-y-auto pb-4">
              <div className="w-full px-3 pt-3">
                {visibleNav.map((nav, index) => {
                  const active = isActivePath(pathname, nav.href);
                  return (
                    <div key={index} className="mh-item w-full" style={stagger(index)}>
                      {nav.menu ? (
                        <Accordion type="single" collapsible>
                          <AccordionItem value={nav.title} className="border-0">
                            <AccordionTrigger className="rounded-xl px-3 py-3.5 text-[12px] font-medium capitalize text-slate-700 hover:bg-white hover:text-primary hover:no-underline hover:shadow-sm data-[state=open]:bg-white data-[state=open]:text-primary data-[state=open]:shadow-sm">
                              {nav.title}
                            </AccordionTrigger>
                            <AccordionContent className="pb-1">
                              <div className="ml-5 flex flex-col border-l border-slate-200 pl-2">
                                {Object.values(nav.menu).map((menuItem, subIndex) => {
                                  const subActive = isActivePath(pathname, menuItem.href);
                                  return (
                                    <Link
                                      key={subIndex}
                                      href={menuItem.href}
                                      onClick={() => setOpen(false)}
                                      style={stagger(subIndex)}
                                      className={cn(
                                        "mh-sub group flex items-center justify-between rounded-lg px-3 py-2.5 text-[11px] font-medium transition-colors duration-200",
                                        subActive
                                          ? "bg-primary/10 text-primary"
                                          : "text-slate-600 hover:bg-white hover:text-primary",
                                      )}
                                    >
                                      {menuItem.label}
                                      <ChevronRight className="size-3.5 -translate-x-1 opacity-0 transition-all duration-200 group-hover:translate-x-0 group-hover:opacity-100" />
                                    </Link>
                                  );
                                })}
                              </div>
                            </AccordionContent>
                          </AccordionItem>
                        </Accordion>
                      ) : (
                        <Link
                          href={nav.href || "#"}
                          onClick={() => setOpen(false)}
                          className={cn(
                            "group relative flex items-center justify-between rounded-xl px-3 py-3.5 text-[12px] font-medium capitalize transition-all duration-200",
                            active
                              ? "bg-white text-primary shadow-sm"
                              : "text-slate-700 hover:bg-white hover:text-primary hover:shadow-sm",
                          )}
                        >
                          {active && <span aria-hidden className="absolute inset-y-2 left-0 w-0.5 rounded-full bg-primary" />}
                          {nav.title}
                          <ChevronRight className="size-3.5 -translate-x-1 opacity-0 transition-all duration-200 group-hover:translate-x-0 group-hover:opacity-100" />
                        </Link>
                      )}
                    </div>
                  );
                })}
              </div>

              {user && (
                <div className="mt-4 w-full px-3">
                  <DashboardNav setOpen={setOpen} />
                </div>
              )}
            </div>

            {/* Footer */}
            <SheetFooter className="shrink-0 border-t bg-white/80 px-4 pb-2 pt-4 backdrop-blur">
              {!user ? (
                <NoUser />
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  <Button
                    onClick={() => {
                      setOpen(false);
                      router.push(Routes.dashboard["account management"]["account information"]);
                    }}
                    variant="outline"
                    size="sm"
                    className="flex h-10 items-center gap-2 rounded-xl text-[11px] transition-all duration-200 hover:border-primary hover:text-primary active:scale-95"
                  >
                    <Settings className="w-4" />
                    Manage Account
                  </Button>
                  <Button
                    onClick={logOut}
                    variant="outline"
                    size="sm"
                    className="flex h-10 items-center gap-2 rounded-xl text-[11px] transition-all duration-200 hover:border-red-300 hover:bg-red-50 hover:text-red-600 active:scale-95"
                  >
                    <LogOut className="w-4" />
                    Sign-Out
                  </Button>
                </div>
              )}
              <div className="mt-3 flex w-full items-center justify-center">
                <p className="cursor-default text-[10px] text-muted-foreground">
                  RentCreeb &copy; 2025 All Right Reserved.
                </p>
              </div>
            </SheetFooter>
          </SheetContent>
        </Sheet>
      </div>
    </div>
  );
}

export function DashboardNav({ setOpen }: { setOpen: (open: boolean) => void }) {
  const router = useRouter();
  const pathname = usePathname();
  const { user } = useAuth();
  const handleNavigation = (path: string) => {
    router.push(path);
    setTimeout(() => setOpen(false), 100);
  };

  // Same items as the desktop dashboard sidebar (sections/dashboard/nav.ts).
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex h-12 items-center gap-2 bg-gradient-to-r from-primary/10 via-primary/5 to-transparent px-4">
        <span className="flex size-6 items-center justify-center rounded-lg bg-primary text-white">
          <LayoutDashboard className="size-3.5" />
        </span>
        <h2 className="text-[11px] font-semibold uppercase tracking-wide text-slate-700">Dashboard</h2>
      </div>

      <Accordion type="multiple" className="w-full gap-0">
        {navFor(user?.role).map((g) => (
          <AccordionItem key={g.title} value={g.title} className="border-t border-slate-100">
            <AccordionTrigger className="w-full rounded-none p-4 pl-4 text-[11px] font-medium capitalize text-slate-700 hover:bg-slate-50 hover:text-primary hover:no-underline data-[state=open]:text-primary">
              {g.title}
            </AccordionTrigger>
            <AccordionContent className="pb-2">
              <div className="flex flex-col gap-0.5 px-2">
                {g.items.map((item, idx) => {
                  const active = isActivePath(pathname, item.href);
                  return (
                    <button
                      key={item.href}
                      type="button"
                      onClick={() => handleNavigation(item.href)}
                      style={stagger(idx)}
                      className={cn(
                        "mh-sub group flex h-11 w-full items-center gap-3 rounded-xl px-3 text-left transition-colors duration-200",
                        active ? "bg-primary/10 text-primary" : "text-muted-foreground hover:bg-slate-50 hover:text-primary",
                      )}
                    >
                      <span
                        className={cn(
                          "flex size-7 shrink-0 items-center justify-center rounded-lg transition-all duration-200 group-hover:scale-110",
                          active ? "bg-primary text-white" : "bg-slate-100 group-hover:bg-primary/10",
                        )}
                      >
                        <item.icon className="size-3.5" />
                      </span>
                      <span className="text-[11px] font-medium">{item.label}</span>
                      <ChevronRight className="ml-auto size-3.5 -translate-x-1 opacity-0 transition-all duration-200 group-hover:translate-x-0 group-hover:opacity-100" />
                    </button>
                  );
                })}
              </div>
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </div>
  );
}