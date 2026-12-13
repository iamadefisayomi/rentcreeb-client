import Link from "next/link";
import { BadgeCheck, Clock, GraduationCap, MapPin, Star, Zap } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ArtisanCard, Category } from "@/actions/artisans";
import CdnImg from "@/components/CdnImg";

const naira = (k: number) => `₦${Math.round(k / 100).toLocaleString("en-NG")}`;
const LEVEL: Record<string, string> = { bronze: "bg-orange-50 text-orange-800", silver: "bg-slate-100 text-slate-700", gold: "bg-amber-50 text-amber-800", elite: "bg-violet-50 text-violet-800" };
export function LevelPill({ level, label }: { level?: string; label?: string }) {
  if (!level || level === "none") return null;
  return <span className={cn("rounded-full px-2 py-0.5 text-[10px] font-semibold", LEVEL[level])}>{label ?? level}</span>;
}

/** Artisan directory (server-rendered; filters are plain links / a GET form so it works without JS). */
export function Directory({ artisans, categories, q }: { artisans: ArtisanCard[]; categories: Category[]; q: Record<string, string | undefined> }) {
  const link = (patch: Record<string, string | undefined>) => "?" + new URLSearchParams(Object.entries({ ...q, ...patch }).filter(([, v]) => v) as [string, string][]).toString();
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-3 py-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="text-2xl font-semibold text-slate-800">Hire a trusted artisan</h1>
          <p className="text-xs text-muted-foreground">Verified plumbers, electricians, cleaners and more. Pay into RentCreeb’s protected payment; the artisan is paid when you confirm the work.</p></div>
        <Link href="/dashboard/engagement/jobs/new" className="rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-white">Post a job</Link>
      </div>
      <form className="flex flex-wrap gap-2" action="">
        {q.serviceCode && <input type="hidden" name="serviceCode" value={q.serviceCode} />}
        <input name="q" defaultValue={q.q} placeholder="Name or skill" className="h-9 flex-1 rounded-lg border px-3 text-xs outline-none focus:border-primary" />
        <input name="area" defaultValue={q.area} placeholder="Area, e.g. Yaba" className="h-9 flex-1 rounded-lg border px-3 text-xs outline-none focus:border-primary" />
        <button className="h-9 rounded-lg bg-slate-800 px-4 text-xs font-semibold text-white">Search</button>
      </form>
      <div className="flex flex-wrap gap-1.5">
        <Link href={link({ serviceCode: undefined })} className={cn("rounded-full border px-3 py-1 text-[11px]", !q.serviceCode ? "border-primary bg-primary text-white" : "bg-white text-slate-600")}>All</Link>
        {categories.map((c) => <Link key={c.code} href={link({ serviceCode: c.code })} className={cn("rounded-full border px-3 py-1 text-[11px]", q.serviceCode === c.code ? "border-primary bg-primary text-white" : "bg-white text-slate-600")}>{c.name}</Link>)}
      </div>
      <div className="flex flex-wrap gap-1.5 text-[11px]">
        {([["available", "Available now"], ["verified", "ID verified"], ["professional", "Professionally verified"], ["emergency", "Emergency"]] as const).map(([k, l]) => (
          <Link key={k} href={link({ [k]: q[k] ? undefined : "true" })} className={cn("rounded-full border px-3 py-1", q[k] ? "border-slate-800 bg-slate-800 text-white" : "bg-white text-slate-600")}>{l}</Link>
        ))}
      </div>
      {!artisans.length && <p className="rounded-2xl border border-dashed bg-white p-10 text-center text-xs text-muted-foreground">No artisans match yet. <Link className="text-primary underline underline-offset-2" href="/dashboard/engagement/jobs/new">Post your job</Link> and we’ll send it to the best matches nearby.</p>}
      <ul className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
        {artisans.map((a) => (
          <li key={a.id}>
            <Link href={`/artisans/${a.id}`} className="flex h-full gap-3 rounded-2xl border bg-white p-4 transition hover:border-primary/40 hover:shadow-sm">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {a.avatarUrl ? <CdnImg w={56} src={a.avatarUrl} alt="" className="size-14 rounded-xl object-cover" /> : <span className="flex size-14 items-center justify-center rounded-xl bg-primary/10 text-lg font-semibold text-primary">{a.name[0]}</span>}
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                {a.sponsored && <span className="text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">Sponsored</span>}
                <p className="truncate text-sm font-semibold text-slate-800">{a.name}</p>
                <p className="flex items-center gap-1 truncate text-[11px] text-muted-foreground"><MapPin className="size-3" />{[a.skill, a.areas.slice(0, 2).join(", ")].filter(Boolean).join(" · ")}</p>
                <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                  {a.reviews ? <span className="flex items-center gap-0.5 font-semibold text-slate-700"><Star className="size-3 fill-amber-400 text-amber-400" />{a.rating.toFixed(1)} ({a.reviews})</span> : <span className="text-muted-foreground">New</span>}
                  <LevelPill level={a.level} label={a.levelLabel} />
                  {a.identityVerified && <span className="flex items-center gap-0.5 text-primary"><BadgeCheck className="size-3" />ID</span>}
                  {a.professionalVerified && <span className="flex items-center gap-0.5 text-emerald-700"><GraduationCap className="size-3" />Pro verified</span>}
                  {a.emergency && <span className="flex items-center gap-0.5 text-red-600"><Zap className="size-3" />Emergency</span>}
                </div>
                <p className="flex items-center gap-1 text-[11px] text-muted-foreground"><Clock className="size-3" />{a.available ? "Available" : "Busy"}{a.responseMinutes != null ? ` · replies in ~${a.responseMinutes < 60 ? `${a.responseMinutes} min` : `${Math.round(a.responseMinutes / 60)} h`}` : ""}</p>
              </div>
            </Link>
          </li>
        ))}
      </ul>
      <p className="text-center text-[10px] text-muted-foreground">Sponsored profiles are paid placements and always labelled. Everyone else is ranked on their earned level, reviews and availability.</p>
    </div>
  );
}

/** Public, shareable artisan profile with a printable QR code. */
export function Profile({ data, qrSvg, shareUrl }: { data: any; qrSvg: string; shareUrl: string }) {
  const a = data.artisan; const name = a.businessName || [a.first_name, a.last_name].filter(Boolean).join(" ") || "Artisan";
  const detail = data.ratingDetail ?? {};
  const aspects: [string, string][] = [["quality", "Work quality"], ["professionalism", "Professionalism"], ["punctuality", "Punctuality"], ["pricing", "Price as agreed"], ["cleanliness", "Tidiness"], ["communication", "Communication"]];
  return (
    <div className="mx-auto grid w-full max-w-6xl gap-6 px-3 py-8 lg:grid-cols-[1fr_300px]">
      <div className="flex flex-col gap-4">
        <div className="flex gap-4 rounded-2xl border bg-white p-5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {a.logoUrl || a.avatar_url ? <CdnImg w={80} src={a.logoUrl || a.avatar_url} alt="" className="size-20 rounded-2xl object-cover" /> : <span className="flex size-20 items-center justify-center rounded-2xl bg-primary/10 text-2xl font-semibold text-primary">{name[0]}</span>}
          <div className="flex flex-1 flex-col gap-1.5">
            <h1 className="text-2xl font-semibold text-slate-800">{name}</h1>
            <p className="text-xs text-muted-foreground">{[a.skill_category, (a.service_areas ?? []).slice(0, 3).join(", "), a.years_experience ? `${a.years_experience} years’ experience` : null].filter(Boolean).join(" · ")}</p>
            <div className="flex flex-wrap gap-1.5"><LevelPill level={a.level} label={a.levelLabel} />
              {(data.badges ?? []).map((b: any) => <span key={b.key} className={cn("rounded-full px-2 py-0.5 text-[10px] font-semibold", b.key === "professional" ? "bg-emerald-50 text-emerald-700" : "bg-primary/10 text-primary")}>{b.label}</span>)}</div>
            <p className="text-xs text-slate-700">{a.rating_count ? `★ ${Number(a.rating_avg).toFixed(1)} from ${a.rating_count} verified reviews` : "No reviews yet"} · {a.jobsCompleted} jobs completed{a.responseMinutes != null ? ` · usually replies in ${a.responseMinutes < 60 ? `${a.responseMinutes} min` : `${Math.round(a.responseMinutes / 60)} h`}` : ""}</p>
          </div>
        </div>
        {a.bio && <Box title="About"><p className="text-xs text-slate-700">{a.bio}</p></Box>}
        {(data.services ?? []).length > 0 && (
          <Box title="Services">
            <ul className="divide-y">{data.services.map((s: any) => (
              <li key={s.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs">
                <div><p className="font-semibold text-slate-800">{s.name}</p><p className="text-muted-foreground">{[s.starting_price_kobo ? `from ${naira(s.starting_price_kobo)}${s.unit_label ? ` / ${s.unit_label}` : ""}` : "Price on quote", s.est_duration, s.warranty_days ? `${s.warranty_days}-day warranty` : null, s.emergency ? "Emergency call-outs" : null].filter(Boolean).join(" · ")}</p></div>
                <Link href={`/dashboard/engagement/jobs/new?artisanId=${data.artisan.id}&artisanName=${encodeURIComponent(name)}&serviceId=${s.id}&serviceCode=${s.category_code}`} className="rounded-lg border border-primary px-3 py-1.5 text-[11px] font-semibold text-primary">Request</Link>
              </li>))}</ul>
            <p className="pt-2 text-[10px] text-muted-foreground">“From” prices are a guide. You approve the final quote before any work starts.</p>
          </Box>
        )}
        {aspects.some(([k]) => detail[k] != null) && <Box title="How customers rate the work"><div className="grid grid-cols-2 gap-2 text-xs md:grid-cols-3">{aspects.filter(([k]) => detail[k] != null).map(([k, l]) => <div key={k} className="rounded-lg bg-slate-50 p-2"><p className="text-muted-foreground">{l}</p><p className="font-semibold text-slate-800">{detail[k]}★</p></div>)}</div></Box>}
        {(data.portfolio ?? []).length > 0 && <Box title="Portfolio"><div className="grid grid-cols-3 gap-2 md:grid-cols-4">{data.portfolio.map((p: any) => (
          // eslint-disable-next-line @next/next/no-img-element
          <CdnImg w={300} key={p.id} src={p.url} alt={p.caption ?? ""} className="aspect-square w-full rounded-lg object-cover" />
        ))}</div></Box>}
        {(data.reviews ?? []).length > 0 && (
          <Box title="Reviews"><ul className="divide-y">{data.reviews.map((r: any) => (
            <li key={r.id} className="py-2.5 text-xs"><p className="font-semibold text-slate-800">{"★".repeat(r.rating)}<span className="text-slate-300">{"★".repeat(5 - r.rating)}</span> <span className="font-normal text-muted-foreground">· {r.reviewer?.first_name ?? "Customer"} · verified job</span></p>
              {r.comment && <p className="text-slate-700">{r.comment}</p>}{r.reply && <p className="mt-1 rounded bg-slate-50 p-2 text-muted-foreground">Reply: {r.reply}</p>}</li>))}</ul></Box>
        )}
      </div>
      <aside className="flex flex-col gap-3 self-start lg:sticky lg:top-24">
        <Link href={`/dashboard/engagement/jobs/new?artisanId=${data.artisan.id}&artisanName=${encodeURIComponent(name)}`} className="rounded-xl bg-primary px-4 py-3 text-center text-sm font-semibold text-white">Request {name.split(" ")[0]}</Link>
        <div className="rounded-2xl border bg-white p-4 text-xs">
          <p className="mb-1 font-semibold text-slate-800">Coverage</p>
          <p className="text-muted-foreground">{(a.coverageLgas?.length ? a.coverageLgas : a.service_areas ?? []).join(", ") || "Ask the artisan"}</p>
          {a.maxTravelKm && <p className="text-muted-foreground">Travels up to {a.maxTravelKm} km{a.travelFeeKobo ? ` · travel fee ${naira(a.travelFeeKobo)}` : ""}</p>}
          {a.warrantyPolicy && <><p className="mb-1 mt-3 font-semibold text-slate-800">Warranty</p><p className="text-muted-foreground">{a.warrantyPolicy}</p><p className="mt-1 text-[10px] text-muted-foreground">Given by the artisan or their business, not by RentCreeb.</p></>}
        </div>
        <div className="flex flex-col items-center gap-2 rounded-2xl border bg-white p-4 text-center">
          <div className="size-36" dangerouslySetInnerHTML={{ __html: qrSvg }} aria-label="QR code for this profile" role="img" />
          <p className="break-all text-[10px] text-muted-foreground">{shareUrl}</p>
          <p className="text-[10px] text-muted-foreground">Scan to open this profile. Print it on cards or flyers.</p>
        </div>
      </aside>
    </div>
  );
}
function Box({ title, children }: { title: string; children: React.ReactNode }) {
  return <section className="rounded-2xl border bg-white p-5"><h2 className="mb-2 text-sm font-semibold text-slate-800">{title}</h2>{children}</section>;
}
