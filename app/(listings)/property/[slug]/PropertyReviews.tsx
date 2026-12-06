"use client";

import { useState } from "react";
import dayjs from "dayjs";
import { ThumbsUp } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import useAlert from "@/hooks/useAlert";
import { useAuth } from "@/hooks/useAuth";
import { addReview, flagReview, replyToReview, toggleReviewHelpful } from "@/actions/reviews";
import CdnImg from "@/components/CdnImg";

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

const date = (d?: string | null) => (d ? dayjs(d).format("D MMM, YY") : "");

/** "Reviews" section: reviews of this listing on the left, "Leave a Review" on the right. */
export default function PropertyReviews({ propertyId, propertySlug, agentId, agent, reviews }: {
  propertyId: string; propertySlug?: string; agentId: string | null; agent: Person; reviews: PropertyReview[];
}) {
  const [items, setItems] = useState(reviews);
  return (
    <section className="w-full bg-[#edefff] px-4 py-12 md:py-20 xl:px-0" aria-labelledby="reviews-title">
      <div className="mx-auto flex w-full max-w-[1240px] flex-col items-center gap-8">
        <div className="flex flex-col items-center gap-1 text-center">
          <p className="text-xs font-medium uppercase text-primary">Leave a Review</p>
          <h2 id="reviews-title" className="text-2xl font-semibold text-[#1c1d38] md:text-3xl">Reviews</h2>
        </div>

        <div className="grid w-full grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,736fr)_minmax(0,480fr)]">
          <div className="w-full overflow-hidden rounded-2xl bg-[#fbfcff]">
            {items.length ? (
              items.map((r) => <ReviewCard key={r._id} review={r} agentId={agentId} agent={agent} propertySlug={propertySlug} />)
            ) : (
              <p className="border border-[#dbdffb] px-6 py-12 text-center text-xs text-[#585b8b] rounded-2xl">
                No reviews yet. Tenants can review this home after inspecting it through RentCreeb.
              </p>
            )}
          </div>
          <ReviewForm propertyId={propertyId} onAdded={(r) => setItems((cur) => [r, ...cur])} />
        </div>
      </div>
    </section>
  );
}

function Stars({ value, size = 16 }: { value: number; size?: number }) {
  return (
    <span className="flex items-center" aria-hidden>
      {[1, 2, 3, 4, 5].map((n) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={n} src={`/property-detail/${n <= Math.round(value) ? "star-filled" : "star-outline"}.svg`} alt="" width={size} height={size} style={{ width: size, height: size }} />
      ))}
    </span>
  );
}

function Avatar({ person }: { person: Person }) {
  const name = person?.name ?? "RentCreeb user";
  return person?.image ? (
    // eslint-disable-next-line @next/next/no-img-element
    <CdnImg w={40} src={person.image} alt="" className="size-10 shrink-0 rounded-full bg-white object-cover" />
  ) : (
    <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#e4e7fd] text-xs font-semibold uppercase text-[#323460]">
      {name.split(" ").map((w) => w[0]).slice(0, 2).join("")}
    </span>
  );
}

function NameDate({ person, when }: { person: Person; when?: string | null }) {
  return (
    <div className="flex min-w-0 flex-col gap-1 leading-none">
      <p className="truncate text-xs font-semibold text-[#1c1d38]">{person?.name ?? "RentCreeb user"}</p>
      {when && <p className="text-[11px] text-[#585b8b]">{date(when)}</p>}
    </div>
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
  const isAgent = !!user && !!agentId && user.id === agentId;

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
    setAlert(res.message ?? "Reported", res.success ? "success" : "error");
  };
  const onReply = async () => {
    setBusy(true);
    const res = await replyToReview(review._id, draft, propertySlug);
    setBusy(false);
    if (!res.success) return setAlert(res.message, "error");
    setReply({ text: res.data.reply, at: res.data.repliedAt });
    setReplying(false);
    setDraft("");
  };

  return (
    <article className="flex flex-col gap-2 border border-[#dbdffb] px-4 py-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <Avatar person={author} />
          <NameDate person={author} when={review.createdAt} />
        </div>
        <div className="flex shrink-0 items-center gap-1.5" aria-label={`${review.rating} out of 5 stars`}>
          <span className="text-sm font-medium leading-none text-[#1c1d38]">{Number(review.rating).toFixed(1)}</span>
          <Stars value={review.rating} size={13} />
        </div>
      </div>

      <div className="flex flex-col gap-3 sm:px-[52px]">
        {review.message && <p className="text-xs leading-relaxed text-[#242549]">{review.message}</p>}

        <div className="flex items-center gap-5 text-[11px] leading-none text-[#585b8b]">
          <button type="button" onClick={onHelpful} className={cn("flex items-center gap-2 hover:text-[#1c1d38]", helpful.on && "text-primary")}>
            <ThumbsUp className="size-3.5" strokeWidth={1.5} /> Helpful{helpful.count > 0 ? ` (${helpful.count})` : ""}
          </button>
          <button type="button" onClick={onFlag} className="flex items-center gap-2 hover:text-[#1c1d38]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/property-detail/flag.svg" alt="" width={16} height={16} className="size-3.5" /> Flag
          </button>
          {isAgent && (
            <button type="button" onClick={() => { setReplying((v) => !v); setDraft(reply.text ?? ""); }} className="flex items-center gap-2 hover:text-[#1c1d38]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/property-detail/reply.svg" alt="" width={16} height={16} className="size-3.5" /> Reply
            </button>
          )}
        </div>

        {replying && (
          <div className="flex flex-col gap-2">
            <textarea
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              rows={3}
              maxLength={1000}
              placeholder="Write a reply to this review"
              className="w-full rounded-xl border-2 border-[#edefff] bg-[#f8f9ff] px-3 py-2 text-xs text-[#1c1d38] outline-none placeholder:text-[#8589bb] focus:border-primary"
            />
            <div className="flex gap-2 self-end">
              <Button variant="ghost" size="sm" onClick={() => setReplying(false)}>Cancel</Button>
              <Button size="sm" loading={busy} onClick={onReply}>Post reply</Button>
            </div>
          </div>
        )}

        {reply.text && !replying && (
          <div className="flex flex-col gap-2 pt-3">
            <div className="flex min-w-0 items-center gap-3">
              <Avatar person={agent} />
              <NameDate person={agent} when={reply.at} />
            </div>
            <p className="text-xs leading-relaxed text-[#242549] sm:pl-[52px]">{reply.text}</p>
          </div>
        )}
      </div>
    </article>
  );
}

function ReviewForm({ propertyId, onAdded }: { propertyId: string; onAdded: (r: PropertyReview) => void }) {
  const { user } = useAuth();
  const { setAlert } = useAlert();
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);

  const reset = () => { setRating(0); setComment(""); };
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return setAlert("Sign in to leave a review", "info");
    if (!rating) return setAlert("Choose a star rating", "warning");
    setBusy(true);
    const res = await addReview({ propertyId, rating, message: comment.trim() || undefined });
    setBusy(false);
    if (!res?.success) return setAlert(res?.message ?? "Could not post your review", "warning");
    onAdded({ ...(res.data as any), userId: { _id: user.id, name: user.name, image: user.image } });
    reset();
    setAlert("Thanks! Your review is live.", "success");
  };

  const field = "h-11 w-full rounded-xl border-2 border-[#edefff] bg-[#f8f9ff] px-4 text-xs text-[#1c1d38] outline-none placeholder:text-[#8589bb] read-only:cursor-default";
  const label = "text-xs font-medium text-[#585b8b]";

  return (
    <form onSubmit={submit} className="flex w-full flex-col gap-4 rounded-2xl border border-[#dbdffb] bg-[#fbfcff] p-5 shadow-[0px_0px_80px_0px_rgba(94,97,135,0.15)]">
      <div className="flex items-start justify-between">
        <div className="flex flex-col gap-1">
          <h3 className="text-sm font-semibold text-[#1c1d38]">Leave a Review</h3>
          <p className="text-xs text-[#585b8b]">Share your inspection experience.</p>
        </div>
        <button type="button" onClick={reset} aria-label="Clear the form" className="rounded-md p-0.5 hover:bg-[#edefff]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/property-detail/close.svg" alt="" width={24} height={24} className="size-5" />
        </button>
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend className={cn(label, "mb-2")}>Rating</legend>
        <div className="flex items-center gap-2" onMouseLeave={() => setHover(0)}>
          {[1, 2, 3, 4, 5].map((n) => (
            <button key={n} type="button" aria-label={`${n} star${n > 1 ? "s" : ""}`} aria-pressed={rating === n} onClick={() => setRating(n)} onMouseEnter={() => setHover(n)}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/property-detail/${n <= (hover || rating) ? "star-filled" : "star-outline"}.svg`} alt="" width={24} height={24} className="size-5" />
            </button>
          ))}
        </div>
      </fieldset>

      {/* The review is posted from your RentCreeb account; these show which account that is. */}
      <label className="flex flex-col gap-2"><span className={label}>Name</span>
        <input className={field} readOnly value={user?.name ?? ""} placeholder="Your Name" />
      </label>
      <label className="flex flex-col gap-2"><span className={label}>Email</span>
        <input className={field} readOnly value={user?.email ?? ""} placeholder="Your Email" />
      </label>
      <label className="flex flex-col gap-2"><span className={label}>Phone number</span>
        <input className={field} readOnly value={user?.phone ?? ""} placeholder="Your phone number" />
      </label>
      <label className="flex flex-col gap-2"><span className={label}>Comment</span>
        <textarea
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          maxLength={1000}
          placeholder="What should others know?"
          className="h-24 w-full resize-none rounded-xl border-2 border-[#edefff] bg-[#f8f9ff] p-4 text-xs text-[#1c1d38] outline-none placeholder:text-[#8589bb] focus:border-primary"
        />
      </label>

      <Button type="submit" loading={busy} className="h-12 w-full rounded-xl text-xs font-medium">Submit Review</Button>
      {!user && <p className="-mt-2 text-center text-[11px] text-[#585b8b]">Sign in with the account you booked the inspection with.</p>}
    </form>
  );
}
