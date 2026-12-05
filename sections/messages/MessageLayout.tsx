"use client"

import { ReactNode, useState } from "react";
import { useSelectedLayoutSegment } from "next/navigation";
import BaseLayout from "@/sections/layout";
import type { WebUser } from "@/lib/adapters";
import { cn } from "@/lib/utils";
import { DefaultUserCard } from "./messageUsers";
import SearchMessage from "./SearchMessage";
import ChatList from "./ChatList";


type MessageLayoutProps = {
    children: ReactNode;
    user?: WebUser & { role: string };
    userChats?: any;
}

/**
 * Desktop: the original split view (chat list on the left, conversation on the right).
 * Mobile: one pane at a time. The chat list shows by default; opening a chat shows the
 * conversation full screen (ChatIdWindow has a back button to return to the list).
 *
 * `useSelectedLayoutSegment()` is the active child route (e.g. the chat id under /messages),
 * and is null on the /messages index page.
 */
export default function MessageLayout ({children, user, userChats}: MessageLayoutProps) {
   const [filteredChats, setFilteredChats] = useState(userChats)
   const chatOpen = Boolean(useSelectedLayoutSegment());

    return (
        <BaseLayout disableFooter>
            {/* 64px = mobile header height. Adjust if your mobile header is taller or shorter. */}
            <div className="m-auto flex h-[calc(100dvh-64px)] w-full max-w-7xl items-stretch justify-center overflow-hidden md:h-[calc(100vh-75px)] md:items-center">
                <div className="flex h-full w-full flex-col items-start overflow-hidden bg-white md:h-[90%] md:gap-6 md:rounded-xl md:border md:p-6">

                    {/* Title: on mobile only on the list screen */}
                    <div className={cn("w-full items-center justify-between px-4 pb-1 pt-4 md:flex md:p-0", chatOpen ? "hidden" : "flex")}>
                        <h1 className="scroll-m-20 text-start text-xl font-semibold capitalize tracking-tight text-balance text-slate-800 md:text-sm md:text-slate-700">
                            messages
                        </h1>
                    </div>

                    <div className="flex min-h-0 w-full flex-grow overflow-hidden md:rounded-xl md:border">

                        {/* side bar */}
                        <div className={cn(
                            "h-full w-full flex-grow flex-col gap-3 overflow-hidden p-3 md:flex md:max-w-[350px] md:border-r md:p-2",
                            chatOpen ? "hidden" : "flex",
                        )}>
                            <DefaultUserCard user={user} />
                            <SearchMessage userChats={userChats} onFilter={setFilteredChats} />
                            <ChatList currentUserId={user?.id ?? ""} userChats={filteredChats} />
                        </div>

                        {/* main component */}
                        <div className={cn(
                            "h-full min-w-0 w-full flex-grow flex-col overflow-hidden md:flex md:gap-3",
                            chatOpen ? "flex" : "hidden",
                        )}>
                            {children}
                        </div>
                    </div>
                </div>
            </div>
        </BaseLayout>
    )
}