"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import dayjs from "dayjs";
import { BadgeCheck, Flag, MessageSquareReply, PenLine, ShieldCheck, Star, ThumbsUp } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import useAlert from "@/hooks/useAlert";
import { useAuth } from "@/hooks/useAuth";
import { addReview, flagReview, replyToReview, toggleReviewHelpful } from "@/actions/reviews";
import CdnImg from "@/components/CdnImg";
import Routes from "@/Routes";

export type PropertyReview = {
  _id: string;
  rating: number;
  message: string;
  createdAt: string;
  reply: string | null;
  repliedAt?: string | null;
  helpfulCount?: number;
  userId: { _id?: string; name?: string; image?: string | null } | string | null;
};
type Person = { _id?: string; name?: string; image?: string | null } | null;

const SORTS = [
  { v: "newest", label: "Newest" }, { v: "helpful", label: "Most helpful" }, { v: "high", label: "Highest rated" }, { v: "low", label: "Lowest rated" },
] as const;
const WORDS = ["", "Poor", "Fair", "Good", "Very good", "Excellent"];
const PAGE = 5;
const when = (d?: string | null) => (d ? dayjs(d).format("D MMM YYYY") : "");

/**
 * Reviews of this listing: the average and how the stars split (tap a row to filter), sorting, then each review with
 * the lister's reply. Only tenants who completed an inspection of this home through RentCreeb can post one.
 */
export default function PropertyReviews({ propertyId, propertySlug, agentId, agent, reviews }: {
  propertyId: string; propertySlug?: string; agentId: string | null; agent: Person; reviews: PropertyReview[];
}) {
  const [items, setItems] = useState(reviews);
  const [sort, setSort] = useState<(typeof SORTS)[number]["v"]>("newest");
  const [stars, setStars] = useState(0);
  const [shown, setShown] = useState(PAGE);

  const count = items.length;
  const average = count ? items.reduce((a, r) => a + Number(r.rating || 0), 0) / count : 0;
  const split = [5, 4, 3, 2, 1].map((n) => ({ n, c: items.filter((r) => Math.round(r.rating) === n).length }));
  const list = useMemo(() => {
    const out = items.filter((r) => !stars || Math.round(r.rating) === stars);
    const t = (r: PropertyReview) => new Date(r.createdAt).getTime() || 0;
    return out.sort((a, b) =>
      sort === "helpful" ? (b.helpfulCount ?? 0) - (a.helpfulCount ?? 0) || t(b) - t(a)
        : sort === "high" ? b.rating - a.rating || t(b) - t(a)
          : sort === "low" ? a.rating - b.rating || t(b) - t(a)
            : t(b) - t(a));
  }, [items, sort, stars]);

  return (
    <section className="w-full border-t bg-white px-4 py-12 md:py-16" aria-labelledby="reviews-title">
      <div className="mx-auto grid w-full max-w-7xl grid-cols-1 items-start gap-8 lg:grid-cols-[340px_minmax(0,1fr)] lg:gap-12">
        {/* Summary + write a review */}
        <div className="flex flex-col gap-5 lg:sticky lg:top-20">
          <div className="flex flex-col gap-1">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-primary">From people who visited</p>
            <h2 id="reviews-title" className="text-2xl font-semibold text-slate-900">Reviews</h2>
          </div>

          <div className="flex flex-col gap-4 rounded-3xl border bg-slate-50 p-5">
            <div className="flex items-center gap-4">
              <span className="text-4xl font-semibold tracking-tight text-slate-900">{count ? average.toFixed(1) : "–"}</span>
              <span className="flex flex-col gap-1">
                <Stars value={average} size={16} label={count ? `Average ${average.toFixed(1)} out of 5` : "No ratings yet"} />
                <span className="text-[11px] text-slate-500">{count ? `${count} review${count === 1 ? "" : "s"}` : "No reviews yet"}</span>
              </span>
            </div>
            {count > 0 && (
              <ul className="flex flex-col gap-1.5" aria-label="Filter by rating">
                {split.map(({ n, c }) => (
                  <li key={n}>
                    <button type="button" disabled={!c} onClick={() => { setStars((s) => (s === n ? 0 : n)); setShown(PAGE); }} aria-pressed={stars === n}
                      className={cn("flex w-full items-center gap-2 rounded-lg px-1.5 py-1 text-[11px] text-slate-600 transition-colors enabled:hover:bg-white disabled:opacity-50", stars === n && "bg-white ring-1 ring-primary/30")}>
                      <span className="w-3 text-right font-medium">{n}</span>
                      <Star aria-hidden className="size-3 fill-amber-400 text-amber-400" />
                      <span className="h-2 flex-1 overflow-hidden rounded-full bg-slate-200">
                        <span className="block h-full rounded-full bg-amber-400" style={{ width: `${count ? (c / count) * 100 : 0}%` }} />
                      </span>
                      <span className="w-6 text-right tabular-nums">{c}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <p className="flex items-start gap-2 border-t pt-3 text-[11px] leading-relaxed text-slate-500">
              <ShieldCheck aria-hidden className="mt-0.5 size-3.5 shrink-0 text-emerald-600" />
              Only tenants who inspected this home through RentCreeb can review it, so every review comes from a real visit.
            </p>
          </div>

          <ReviewForm propertyId={propertyId} onAdded={(r) => { setItems((cur) => [r, ...cur]); setStars(0); setSort("newest"); }} />
        </div>

        {/* The reviews */}
        <div className="flex min-w-0 flex-col gap-4">
          {count > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-[11px] text-slate-600" aria-live="polite">
                {stars ? <>Showing {list.length} {stars}-star review{list.length === 1 ? "" : "s"} · <button type="button" onClick={() => setStars(0)} className="text-primary underline">Show all</button></> : <>{count} review{count === 1 ? "" : "s"}</>}
              </p>
              <label className="flex items-center gap-2 text-[11px] text-slate-600">
                Sort by
                <select value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} className="h-8 rounded-full border bg-white px-3 text-[11px] text-slate-800">
                  {SORTS.map((s) => <option key={s.v} value={s.v}>{s.label}</option>)}
                </select>
              </label>
            </div>
          )}

          {count === 0 ? (
            <div className="flex flex-col items-center gap-2 rounded-3xl border border-dashed px-6 py-14 text-center">
              <span className="flex size-12 items-center justify-center rounded-full bg-amber-50"><Star aria-hidden className="size-6 text-amber-400" /></span>
              <p className="text-sm font-semibold text-slate-900">No reviews yet</p>
              <p className="max-w-sm text-[11px] leading-relaxed text-slate-500">Inspect this home through RentCreeb and you can be the first to say what it&apos;s really like.</p>
            </div>
          ) : (
            <>
              <ul className="flex flex-col gap-3">
                {list.slice(0, shown).map((r) => (
                  <li key={r._id}><ReviewCard review={r} agentId={agentId} agent={agent} propertySlug={propertySlug} /></li>
                ))}
              </ul>
              {list.length > shown && (
                <button type="button" onClick={() => setShown((s) => s + PAGE)}
                  className="self-center rounded-full border px-5 py-2 text-[11px] font-semibold text-slate-800 hover:bg-slate-50">
                  Show more reviews ({list.length - shown} left)
                </button>
              )}
            </>
          )}
        </div>
      </div>
    </section>
  );
}

function Stars({ value, size = 16, label }: { value: number; size?: number; label?: string }) {
  return (
    <span className="flex items-center gap-0.5" role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      {[1, 2, 3, 4, 5].map((n) => {
        const fill = Math.max(0, Math.min(1, value - (n - 1)));
        return (
          <span key={n} className="relative inline-block" style={{ width: size, height: size }}>
            <Star className="absolute inset-0 text-slate-300" style={{ width: size, height: size }} strokeWidth={1.5} />
            <span className="absolute inset-0 overflow-hidden" style={{ width: `${fill * 100}%` }}>
              <Star className="fill-amber-400 text-amber-400" style={{ width: size, height: size }} strokeWidth={1.5} />
            </span>
          </span>
        );
      })}
    </span>
  );
}

function Avatar({ person, size = 40 }: { person: Person; size?: number }) {
  const name = person?.name ?? "RentCreeb user";
  const [broken, setBroken] = useState(false); // a photo that won't load falls back to initials
  return person?.image && !broken ? (
    <CdnImg w={size} src={person.image} alt="" onError={() => setBroken(true)} className="shrink-0 rounded-full bg-slate-100 object-cover" style={{ width: size, height: size }} />
  ) : (
    <span className="flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-blue-100 to-violet-100 text-xs font-semibold uppercase text-slate-700" style={{ width: size, height: size }}>
      {name.split(" ").map((w) => w[0]).slice(0, 2).join("")}
    </span>
  );
}

function ReviewCard({ review, agentId, agent, propertySlug }: { review: PropertyReview; agentId: string | null; agent: Person; propertySlug?: string }) {
  const { user } = useAuth();
  const { setAlert } = useAlert();
  const author: Person = typeof review.userId === "object" ? review.userId : null;
  const [helpful, setHelpful] = useState({ on: false, count: review.helpfulCount ?? 0 });
  const [reply, setReply] = useState({ text: review.reply, at: review.repliedAt ?? null });
  const [replying, setReplying] = useState(false);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [flagged, setFlagged] = useState(false);
  const [more, setMore] = useState(false);
  const isAgent = !!user && !!agentId && user.id === agentId;
  const mine = !!user && typeof review.userId === "object" && review.userId?._id === user.id;
  const long = (review.message?.length ?? 0) > 320;

  const needLogin = () => (user ? false : (setAlert("Sign in to continue", "info"), true));
  const onHelpful = async () => {
    if (needLogin()) return;
    const res = await toggleReviewHelpful(review._id);
    if (!res.success) return setAlert(res.message, "error");
    setHelpful({ on: res.data.helpful, count: res.data.helpfulCount });
  };
  const onFlag = async () => {
    if (needLogin()) return;
    const res = await flagReview(review._id);
    if (res.success) setFlagged(true);
    setAlert(res.message ?? "Reported", res.success ? "success" : "error");
  };
  const onReply = async () => {
    if (!draft.trim()) return setAlert("Write a reply first", "warning");
    setBusy(true);
    const res = await replyToReview(review._id, draft, propertySlug);
    setBusy(false);
    if (!res.success) return setAlert(res.message, "error");
    setReply({ text: res.data.reply, at: res.data.repliedAt });
    setReplying(false);
    setDraft("");
  };

  return (
    <article className="flex flex-col gap-3 rounded-3xl border bg-white p-5">
      <header className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <Avatar person={author} />
          <div className="flex min-w-0 flex-col gap-0.5">
            <p className="flex items-center gap-1.5 truncate text-xs font-semibold text-slate-900">
              {author?.name ?? "RentCreeb user"}{mine && <span className="rounded-full bg-slate-100 px-1.5 py-0.5 text-[9px] font-medium text-slate-600">You</span>}
            </p>
            <p className="flex items-center gap-1 text-[10px] text-emerald-700"><BadgeCheck aria-hidden className="size-3" />Verified inspection</p>
          </div>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1">
          <Stars value={review.rating} size={13} label={`${review.rating} out of 5 stars`} />
          <time dateTime={review.createdAt} className="text-[10px] text-slate-500">{when(review.createdAt)}</time>
        </div>
      </header>

      {review.message ? (
        <div className="flex flex-col gap-1">
          <p className={cn("whitespace-pre-line text-xs leading-relaxed text-slate-700", long && !more && "line-clamp-4")}>{review.message}</p>
          {long && <button type="button" onClick={() => setMore((m) => !m)} className="self-start text-[11px] font-semibold text-primary underline underline-offset-2">{more ? "Show less" : "Read more"}</button>}
        </div>
      ) : <p className="text-[11px] italic text-slate-500">Rated {WORDS[Math.round(review.rating)]?.toLowerCase() || `${review.rating} stars`}, no comment.</p>}

      {reply.text && !replying && (
        <div className="flex gap-3 rounded-2xl bg-slate-50 p-4">
          <Avatar person={agent} size={32} />
          <div className="flex min-w-0 flex-col gap-1">
            <p className="text-[11px] font-semibold text-slate-900">Response from {agent?.name ?? "the lister"} <span className="font-normal text-slate-500">· {when(reply.at)}</span></p>
            <p className="whitespace-pre-line text-xs leading-relaxed text-slate-700">{reply.text}</p>
          </div>
        </div>
      )}

      {replying && (
        <div className="flex flex-col gap-2">
          <label className="sr-only" htmlFor={`reply-${review._id}`}>Your reply</label>
          <textarea id={`reply-${review._id}`} value={draft} onChange={(e) => setDraft(e.target.value)} rows={3} maxLength={1000}
            placeholder="Thank them, or explain what you've done about it"
            className="w-full rounded-2xl border bg-slate-50 px-3 py-2 text-xs text-slate-900 outline-none placeholder:text-slate-400 focus:border-primary focus:bg-white" />
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] text-slate-500">{draft.length}/1000 · posting again replaces your reply</span>
            <span className="flex gap-2">
              <Button variant="ghost" size="sm" onClick={() => setReplying(false)}>Cancel</Button>
              <Button size="sm" loading={busy} onClick={onReply}>Post reply</Button>
            </span>
          </div>
        </div>
      )}

      <footer className="flex items-center gap-1 border-t border-slate-100 pt-3 text-[11px] text-slate-600">
        <button type="button" onClick={onHelpful} aria-pressed={helpful.on}
          className={cn("flex items-center gap-1.5 rounded-full px-2.5 py-1.5 hover:bg-slate-100", helpful.on && "bg-primary/10 text-primary")}>
          <ThumbsUp aria-hidden className="size-3.5" />Helpful{helpful.count > 0 ? ` (${helpful.count})` : ""}
        </button>
        {isAgent && (
          <button type="button" onClick={() => { setReplying((v) => !v); setDraft(reply.text ?? ""); }} className="flex items-center gap-1.5 rounded-full px-2.5 py-1.5 hover:bg-slate-100">
            <MessageSquareReply aria-hidden className="size-3.5" />{reply.text ? "Edit reply" : "Reply"}
          </button>
        )}
        {!mine && (
          <button type="button" onClick={onFlag} disabled={flagged} className="ml-auto flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-60">
            <Flag aria-hidden className="size-3.5" />{flagged ? "Reported" : "Report"}
          </button>
        )}
      </footer>
    </article>
  );
}

function ReviewForm({ propertyId, onAdded }: { propertyId: string; onAdded: (r: PropertyReview) => void }) {
  const { user } = useAuth();
  const { setAlert } = useAlert();
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  if (!user) {
    return (
      <div className="flex flex-col gap-3 rounded-3xl border p-5">
        <p className="text-xs font-semibold text-slate-900">Visited this home?</p>
        <p className="text-[11px] leading-relaxed text-slate-500">Sign in with the account you booked your inspection with to leave a review.</p>
        <Link href={Routes.login} className="flex h-10 items-center justify-center rounded-xl bg-slate-900 text-xs font-semibold text-white hover:bg-slate-800">Sign in to review</Link>
      </div>
    );
  }
  if (user.role && user.role !== "tenant") {
    return <p className="rounded-3xl border p-5 text-[11px] leading-relaxed text-slate-500">Reviews come from tenants after an inspection. Listers can reply to reviews of their own homes.</p>;
  }
  if (done) {
    return (
      <div className="flex flex-col items-center gap-2 rounded-3xl border border-emerald-200 bg-emerald-50 p-5 text-center">
        <BadgeCheck aria-hidden className="size-6 text-emerald-600" />
        <p className="text-xs font-semibold text-emerald-900">Thanks, your review is live</p>
        <p className="text-[11px] text-emerald-800">It helps the next person decide.</p>
      </div>
    );
  }
  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="flex h-11 items-center justify-center gap-2 rounded-xl bg-primary text-xs font-semibold text-white hover:bg-primary/90">
        <PenLine aria-hidden className="size-4" />Write a review
      </button>
    );
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rating) return setAlert("Choose a star rating", "warning");
    setBusy(true);
    const res = await addReview({ propertyId, rating, message: comment.trim() || undefined });
    setBusy(false);
    if (!res?.success) return setAlert(res?.message ?? "Could not post your review", "warning");
    onAdded({ ...(res.data as any), userId: { _id: user.id, name: user.name, image: user.image } });
    setDone(true);
  };
  const shown = hover || rating;

  return (
    <form onSubmit={submit} className="flex flex-col gap-4 rounded-3xl border p-5 shadow-sm">
      <div className="flex items-center gap-3">
        <Avatar person={{ name: user.name, image: user.image }} size={32} />
        <p className="text-[11px] text-slate-500">Posting as <b className="text-slate-900">{user.name}</b></p>
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-xs font-semibold text-slate-900">How was it?</legend>
        <div role="radiogroup" aria-label="Your rating" className="flex items-center gap-1" onMouseLeave={() => setHover(0)}>
          {[1, 2, 3, 4, 5].map((n) => (
            <button key={n} type="button" role="radio" aria-checked={rating === n} aria-label={`${n} star${n > 1 ? "s" : ""}, ${WORDS[n]}`}
              onClick={() => setRating(n)} onMouseEnter={() => setHover(n)} className="rounded-md p-0.5 transition-transform hover:scale-110">
              <Star aria-hidden className={cn("size-7", n <= shown ? "fill-amber-400 text-amber-400" : "text-slate-300")} strokeWidth={1.5} />
            </button>
          ))}
          <span className="ml-2 text-[11px] font-medium text-slate-600" aria-live="polite">{WORDS[shown]}</span>
        </div>
      </fieldset>

      <label className="flex flex-col gap-1.5">
        <span className="text-xs font-semibold text-slate-900">Your review <span className="font-normal text-slate-500">(optional)</span></span>
        <textarea value={comment} onChange={(e) => setComment(e.target.value)} maxLength={1000} rows={5}
          placeholder="What was the home like in person? The area, water and power, how the lister handled the visit…"
          className="w-full resize-none rounded-2xl border bg-slate-50 p-3 text-xs text-slate-900 outline-none placeholder:text-slate-400 focus:border-primary focus:bg-white" />
        <span className="self-end text-[10px] text-slate-500">{comment.length}/1000</span>
      </label>

      <div className="flex gap-2">
        <Button type="button" variant="ghost" className="h-11 flex-1 rounded-xl text-xs" onClick={() => { setOpen(false); setRating(0); setComment(""); }}>Cancel</Button>
        <Button type="submit" loading={busy} className="h-11 flex-[2] rounded-xl text-xs font-semibold">Post review</Button>
      </div>
    </form>
  );
}
