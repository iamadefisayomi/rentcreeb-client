"use client"

import { _reviewsSort } from "@/_data/images"
import { reviewAction, type DashboardReview } from "@/actions/reviews"
import useAlert from "@/hooks/useAlert"
import dayjs from "dayjs"
import DropDownComp from "@/components/DropdownComp"
import { Button } from "@/components/ui/button"
import { Flag, Reply, Search, ThumbsUp } from "lucide-react"
import { useMemo, useState } from "react"
import { CalendarIcon } from "lucide-react"

import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/components/ui/avatar"
import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from "@/components/ui/hover-card"
import Rating from "@/components/Rating"
import {
    Pagination,
    PaginationContent,
    PaginationItem,
    PaginationLink,
    PaginationNext,
    PaginationPrevious,
  } from "@/components/ui/pagination"
import { cn } from "@/lib/utils"





const PER_PAGE = 6

export default function Reviews ({title, reviews, canReply = false}: {title: string, reviews: DashboardReview[], canReply?: boolean}) {
    const [sort, setSort] = useState('newest')
    const [search, setSearch] = useState<string | null>(null)
    const sorted = useMemo(() => {
        const q = (search ?? "").trim().toLowerCase()
        const list = reviews.filter((r) => !q || [r.name, r.comment, r.propertyTitle ?? ""].some((v) => v.toLowerCase().includes(q)))
        const by: Record<string, (a: DashboardReview, b: DashboardReview) => number> = {
            newest: (a, b) => +new Date(b.date) - +new Date(a.date),
            oldest: (a, b) => +new Date(a.date) - +new Date(b.date),
            "highest rated": (a, b) => b.rating - a.rating,
            "lowest rated": (a, b) => a.rating - b.rating,
            "most helpful": (a, b) => b.helpful - a.helpful,
            "most relevant": (a, b) => b.helpful - a.helpful || b.comment.length - a.comment.length,
        }
        return [...list].sort(by[sort.toLowerCase()] ?? by.newest)
    }, [reviews, sort, search])
    const totalPage = Math.max(1, customDivision(sorted.length, PER_PAGE))
    const [page, setPage] = useState(1)
    const nextPage = () => page < totalPage && setPage(page+1)
    const prevPage = () => page > 1 && setPage(page - 1)

    return (
        <div className="w-full flex flex-col">
            <h2 className="text-xs font-semibold capitalize pb-4">{title}</h2>

            <div className="border rounded-lg min-h-[400px] flex flex-col">
                <div className="w-full flex flex-col md:flex-row items-start gap-4 md:gap-2 md:items-center justify-between p-4 md:p-2 border-b">
                    <p className="text-[11px] text-muted-foreground">
                        Showing <span className="font-bold">{sorted.length ? `${(page - 1) * PER_PAGE + 1} - ${Math.min(page * PER_PAGE, sorted.length)}` : "0"}</span> of <span className="font-bold">{sorted.length}</span> results 
                    </p>

                    <div className="flex items-center gap-2">
                        <p className="text-[11px] font-medium capitalize">sort by:</p>
                        <DropDownComp 
                            title={sort}
                            className="w-fit gap-2 border text-[11px]" 
                            component={
                                    <div className="flex w-[100px] flex-col gap-2">
                                    {
                                            _reviewsSort.map((_sort, index) => (
                                            <Button key={index} onClick={() => setSort(_sort)} className="text-[11px] w-full capitalize" variant='ghost'>
                                                {_sort}
                                            </Button>
                                        ))
                                    }
                                    </div>
                            }
                        />
                        {search !== null && <input autoFocus value={search} onChange={(e) => { setSearch(e.target.value); setPage(1) }} placeholder="Search reviews" className="h-8 w-40 rounded-[8px] border px-2 text-[11px] outline-none" />}
                        <Button variant="ghost" className="rounded-[8px] w-8 h-8 bg-muted" size='icon' onClick={() => setSearch(search === null ? "" : null)} aria-label="Search reviews">
                            <Search className="w-4"/>
                        </Button>
                    </div>
                </div>

                <div className="w-full flex flex-col ">
                    {
                        sorted.length ? sorted.slice((page - 1) * PER_PAGE, page * PER_PAGE).map((review) => (
                            <div key={review.id} className="border-b p-4">
                                <SingleReview review={review} canReply={canReply} />
                            </div>
                        )) : (
                            <p className="p-6 text-center text-xs text-muted-foreground">
                                {search ? "No reviews match your search." : canReply ? "You have no reviews yet. Renters can review a property after inspecting it through RentCreeb." : "You have not written any reviews yet. You can review a property after you inspect it."}
                            </p>
                        )
                    }
                </div>

                <div className=" p-2 flex items-center justify-end">
                    <PaginationNav currectPage={page} totalPage={totalPage} prevPage={prevPage} nextPage={nextPage} />
                </div>
            </div>
        </div>
    )
}




function SingleReview ({review, canReply}: {review: DashboardReview, canReply: boolean}) {
    const {setAlert} = useAlert()
    const [helpful, setHelpful] = useState(review.helpful)
    const [reply, setReply] = useState(review.reply)
    const [replying, setReplying] = useState(false)
    const [draft, setDraft] = useState("")
    const user = { name: review.name, image: review.avatar, email: review.propertyTitle ?? "" }
    const avatarFallback = review.name.slice(0, 2) || "G";
    const act = async (action: "helpful" | "flag" | "reply", text?: string) => {
        const res = await reviewAction(review.id, action, text)
        if (!res.success) return setAlert(res.message, "error")
        if (action === "helpful") setHelpful((h) => h + 1)
        if (action === "reply") { setReply(text ?? ""); setReplying(false); setDraft("") }
        setAlert(res.message, "success")
    }
  return (
    <div className="w-full flex flex-col md:flex-row items-start gap-2">
        <HoverCard>
            <HoverCardTrigger asChild>
                <Avatar className="w-10 h-10 bg-slate-100 cursor-pointer">
                <AvatarImage
                    src={user?.image || ""}
                    className="w-full h-full object-cover rounded-full"
                    alt="User Avatar"
                />
                <AvatarFallback className="uppercase text-sm">{avatarFallback}</AvatarFallback>
                </Avatar>
            </HoverCardTrigger>
            <HoverCardContent className="w-fit p-4">
                <div className="flex flex-col items-center gap-2">
                <Avatar className="w-8 h-8 border border-primary p-1 bg-slate-100 cursor-pointer" >
                <AvatarImage
                    src={user?.image || ""}
                    className="w-full h-full object-cover rounded-full"
                    alt="User Avatar"
                />
                <AvatarFallback className="uppercase text-sm">{avatarFallback}</AvatarFallback>
                </Avatar>
                <div className="flex flex-col items-center gap-1">
                    <h4 className="text-[11px] font-semibold">{user?.name}</h4>
                    <p className="text-[10px] text-muted-foreground">{user?.email}</p>
                    <div className="flex items-center pt-2">
                    <CalendarIcon className="mr-2 h-4 w-4 opacity-70" />{" "}
                    <span className="text-[10px] font-semibold text-muted-foreground">
                        Reviewed {dayjs(review.date).format("MMMM YYYY")}
                    </span>
                    </div>
                </div>
                </div>
            </HoverCardContent>
        </HoverCard>

        {/* -------- */}
        <div className="w-full flex flex-col gap-3">
            <div className="w-full flex items-center justify-between gap-2">
                <div className="flex flex-col items-start gap-1">
                    <h2 className="text-xs capitalize font-bold">{review.name}</h2>
                    <p className="text-[11px] text-gray-600 capitalize">{dayjs(review.date).format("MMM D YYYY")}{review.propertyTitle ? ` · ${review.propertyTitle}` : ""}</p>
                </div>
                <div className="flex items-center gap-2">
                    <span className="text-md font-semibold text-gray-600 ">{review.rating.toFixed(1)}</span>
                    <Rating length={review.rating} className="text-primary fill-current" />
                </div>
            </div>

            <p className="text-xs text-gray-700">{review.comment || "No comment."}</p>

            <div className="grid grid-cols-4 gap-2 md:w-1/2 w-full my-1">
            {
                review.photos.slice(0, 4).map((photo, index) => (
                    <a key={index} href={review.propertyId ? `/property/${review.propertyId}` : undefined} className="relative rounded-md">
                        <img
                            src={photo}
                            alt=""
                            className={cn("object-cover w-full h-full rounded-md aspect-square")}
                        />
                        {review.photos.length > 4 && index === 3 && <div className="absolute inset-0 bg-black rounded-md opacity-50 z-0"/>}
                        {review.photos.length > 4 && index === 3 && (
                            <p className="absolute inset-0 flex items-center justify-center text-white text-xs font-medium">
                            {review.photos.length}+
                            </p>
                        )}
                    </a>
                ))
            }
            </div>

            <div className="flex items-center gap-2">
                <Button onClick={() => act("helpful")} className="capitalize text-gray-600 text-[11px] flex items-center gap-2" variant='ghost' >
                    <ThumbsUp className="w-4" />
                    Helpful{helpful ? ` (${helpful})` : ""}
                </Button>
                {!review.mine && <Button onClick={() => act("flag")} className="capitalize text-gray-600 text-[11px] flex items-center gap-2" variant='ghost' >
                    <Flag className="w-4" />
                    flag
                </Button>}
                {canReply && !reply && <Button onClick={() => setReplying(!replying)} className="capitalize text-gray-600 text-[11px] flex items-center gap-2" variant='ghost' >
                    <Reply className="w-4" />
                    reply
                </Button>}
            </div>

            {reply && (
                <div className="border-l-2 border-primary pl-3 text-xs text-gray-700">
                    <span className="font-semibold">{review.mine ? "Agent reply" : "Your reply"}: </span>{reply}
                </div>
            )}
            {replying && (
                <div className="flex items-start gap-2">
                    <textarea value={draft} onChange={(e) => setDraft(e.target.value)} rows={2} maxLength={1000} placeholder="Write a reply" className="w-full rounded-md border p-2 text-xs outline-none focus:border-primary" />
                    <Button disabled={!draft.trim()} onClick={() => act("reply", draft)} className="text-[11px]">Send</Button>
                </div>
            )}
        </div>

    </div>
  )
}

  
function PaginationNav ({nextPage, prevPage, currectPage, totalPage}: {nextPage: any, prevPage: any, currectPage: number, totalPage: number}) {

    return (
      <Pagination className="w-fit ">
        <PaginationContent className=" w-fit">

          <PaginationItem>
            <PaginationPrevious onClick={prevPage} />
          </PaginationItem>

          <PaginationItem>
          <PaginationLink href="#" isActive>
            {currectPage}
          </PaginationLink>
        </PaginationItem>

        <span className="text-[10px] lowercase text-muted-foreground font-medium mx-1">of</span>

        <PaginationItem>
          <PaginationLink href="#">
            {totalPage}
          </PaginationLink>
        </PaginationItem>

          <PaginationItem>
            <PaginationNext onClick={nextPage}/>
          </PaginationItem>

        </PaginationContent>
      </Pagination>
    )
  }


function customDivision(dividend: number, divisor: number) {
    const remainder = dividend % divisor;
    return remainder === 0 ? dividend / divisor : Math.floor(dividend / divisor) + 1;
  }