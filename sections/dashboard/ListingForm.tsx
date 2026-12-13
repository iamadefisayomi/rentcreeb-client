"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, BedDouble, Check, KeyRound, Tag, CheckCircle2, ImagePlus, Info, Loader2, MapPin, Minus, Pencil, Plus, Star, Trash2, Video, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import useAlert from "@/hooks/useAlert";
import { cn } from "@/lib/utils";
import Routes from "@/Routes";
import { compressImage } from "@/utils/imageFiles";
import GenerateDescription from "@/sections/dashboard/GenerateDescription";
import {
  AMENITIES, COMMERCIAL_USES, LAND_TITLES, LISTING_TYPES, MAX_VIDEO_LINKS, NEARBY_CATEGORIES, SECURITY, VIDEO_HOSTS,
  KIND_INFO, RESIDENTIAL_TYPES, isCommercial, isLand, kindLabel, perSuffix, priceLabel, typeLabel, type PricePeriod,
} from "@/lib/listing";
import ShortletFields, { shortletFromSettings, shortletProblem, shortletToApi, SHORTLET_DEFAULTS, type ShortletForm } from "@/sections/shortlets/ShortletFields";
import { hostShortlets, saveShortletSettings } from "@/actions/shortlets";
import { createListing, removeListingMedia, submitListing, updateListing, uploadListingPhotos, type ListingInput, type MediaRow } from "@/actions/listings";
import { track } from "@/lib/track";

const AddPropertyMap = dynamic(() => import("@/components/AddPropertyMap"), { ssr: false, loading: () => <div className="h-64 animate-pulse rounded-xl bg-slate-100" /> });

const STEPS_FOR = (shortlet: boolean) => ["Basic information", "Location", "Photos & video", shortlet ? "Pricing & booking" : "Amenities & pricing", "Review"];
const MIN_PHOTOS = 5;
const MAX_PHOTOS = 30;
const num = (s: string) => Number(String(s).replace(/[^\d.]/g, "")) || 0;
const naira = (n: number) => `₦${Math.round(n).toLocaleString("en-NG")}`;
const kobo = (s: string) => Math.round(num(s) * 100);
const money = (k?: number | null) => (k ? String(Math.round(k / 100)) : "");

/** A photo in the grid: one already saved on the listing, or a new file picked in this session. */
type Item = { key: string; url: string; saved?: MediaRow; file?: File };

const input = "h-11 w-full rounded-xl border-2 border-slate-100 bg-white px-3 text-xs outline-none placeholder:text-slate-400 focus:border-primary";
const card = "flex flex-col gap-4 rounded-2xl border bg-white p-5";

function Field({ label, optional, hint, children }: { label: string; optional?: boolean; hint?: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-[11px] font-medium text-slate-700">{label}{optional && <span className="font-normal text-muted-foreground"> (optional)</span>}</span>
      {children}
      {hint && <span className="text-[10px] text-muted-foreground">{hint}</span>}
    </label>
  );
}
function Stepper({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-[11px] font-medium text-slate-700">{label}</span>
      <div className="flex h-11 items-center justify-between rounded-xl border-2 border-slate-100 px-2">
        <button type="button" aria-label={`Fewer ${label}`} onClick={() => onChange(Math.max(0, value - 1))} className="rounded-lg p-1.5 hover:bg-slate-100"><Minus className="size-3.5" /></button>
        <span className="text-xs font-semibold">{value}</span>
        <button type="button" aria-label={`More ${label}`} onClick={() => onChange(Math.min(50, value + 1))} className="rounded-lg p-1.5 hover:bg-slate-100"><Plus className="size-3.5" /></button>
      </div>
    </div>
  );
}
function Money({ label, value, onChange, placeholder, optional, hint }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string; optional?: boolean; hint?: string }) {
  return (
    <Field label={label} optional={optional} hint={hint}>
      <div className="relative">
        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">₦</span>
        <input inputMode="numeric" className={cn(input, "pl-7")} placeholder={placeholder} value={value ? Number(value).toLocaleString("en-NG") : ""} onChange={(e) => onChange(e.target.value.replace(/\D/g, ""))} />
      </div>
    </Field>
  );
}
function Toggle({ on, label, onClick }: { on: boolean; label: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={on}
      className={cn("flex items-center gap-2 rounded-xl border-2 px-3 py-2.5 text-left text-[11px] transition-colors", on ? "border-primary bg-primary/5 font-medium text-primary" : "border-slate-100 text-slate-600 hover:border-slate-200")}>
      <span className={cn("flex size-4 shrink-0 items-center justify-center rounded border", on ? "border-primary bg-primary text-white" : "border-slate-300")}>{on && <Check className="size-3" />}</span>{label}
    </button>
  );
}

/**
 * Add / edit a listing (same 5 steps, fields and checks as the app's Add Listing). Saves to the backend directly:
 * a draft can be saved half-done; submitting sends it for review (reviewed within 24 hours).
 */
export default function ListingForm({ listing }: { listing?: any }) {
  const router = useRouter();
  const { setAlert } = useAlert();
  const edit = listing ?? null;
  const draftEdit = edit?.status === "unlisted";
  const [step, setStep] = useState(1);
  const [busy, setBusy] = useState<"draft" | "submit" | null>(null);
  const [progress, setProgress] = useState("");
  const [done, setDone] = useState<{ title: string; body: string } | null>(null);

  const [f, setF] = useState({
    title: edit?.title ?? "", type: edit?.property_type ?? "", description: edit?.description ?? "",
    // A sale price always means "for sale" (older app listings may not have listed_in set).
    listedIn: (edit?.price_period === "outright" ? "for-sale" : edit?.listed_in && edit.listed_in !== "for-sale" ? edit.listed_in : "for-rent") as ListingInput["listedIn"],
    beds: edit?.bedrooms ?? 1, baths: edit?.bathrooms ?? 1, parking: edit?.parking_spaces ?? (edit?.parking ? 1 : 0),
    size: edit?.size_sqm ? String(edit.size_sqm) : "", year: edit?.year_built ? String(edit.year_built) : "",
    plots: edit?.plot_count ? String(edit.plot_count) : "", titleDoc: edit?.title_document ?? "", use: edit?.commercial_use ?? "",
    address: edit?.address ?? "", area: edit?.area ?? "", city: edit?.city ?? "Lagos", state: edit?.state ?? "Lagos", landmark: edit?.landmark ?? "",
    amenities: (edit?.amenities ?? []) as string[], security: (edit?.security_features ?? []) as string[],
    price: money(edit?.price_kobo), period: (edit?.listed_in === "short-let" ? "night" : edit?.price_period ?? "year") as PricePeriod,
    fee: money(edit?.inspection_fee_kobo), caution: money(edit?.caution_fee_kobo), agency: money(edit?.agency_fee_kobo),
  });
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((p) => ({ ...p, [k]: v }));
  // Shortlet (nightly stays): booking settings saved with the listing (calendar and requests live in Hosting).
  const [sl, setSl] = useState<ShortletForm>(SHORTLET_DEFAULTS);
  useEffect(() => {
    if (!edit?.id || edit.listed_in !== "short-let") return;
    hostShortlets().then((r) => { const row = r.success ? r.data.listings.find((x: any) => x.id === edit.id) : null; const st = Array.isArray(row?.shortlet_settings) ? row.shortlet_settings[0] : row?.shortlet_settings; if (st) setSl(shortletFromSettings(st)); });
  }, [edit?.id, edit?.listed_in]);
  const shortlet = f.listedIn === "short-let";
  const STEPS = STEPS_FOR(shortlet);
  const forSale = f.period === "outright";
  // Short lets are homes: no land or commercial property in the type list.
  const typeChoices = shortlet ? RESIDENTIAL_TYPES : LISTING_TYPES;
  // New listings must say what they are first (For rent / For sale / Short let); edits already know.
  const [kindChosen, setKindChosen] = useState(!!edit);
  const kindText = kindLabel({ listed_in: f.listedIn, price_period: f.period, property_type: f.type });
  /** For rent / For sale / Short let (land: For sale / Lease). Sale is one price; rent and short lets are per year or month. */
  const setListing = (k: ListingInput["listedIn"]) => setF((p) => ({
    ...p, listedIn: k, type: k === "short-let" && (isLand(p.type) || isCommercial(p.type)) ? "" : p.type,
    period: k === "for-sale" ? "outright" : k === "short-let" ? "night" : p.period === "outright" || p.period === "night" ? "year" : p.period,
  }));
  const changeType = (t: string) => setF((p) => {
    // Land is sold or leased (per year), never a short let or monthly rent.
    if (isLand(t)) return { ...p, type: t, listedIn: p.listedIn === "short-let" ? "for-sale" : p.listedIn, period: p.listedIn === "for-rent" ? "year" : "outright" };
    if (isCommercial(t) && p.listedIn === "short-let") return { ...p, type: t, listedIn: "for-rent", period: "year" };
    return { ...p, type: t };
  });
  const toggle = (k: "amenities" | "security", v: string) => setF((p) => ({ ...p, [k]: p[k].includes(v) ? p[k].filter((x) => x !== v) : [...p[k], v] }));
  const [pin, setPin] = useState<[number, number] | null>(edit?.lat != null && edit?.lng != null ? [Number(edit.lat), Number(edit.lng)] : null);

  // Photos: saved + new, in display order (first = cover).
  const seq = useRef(0);
  const [items, setItems] = useState<Item[]>(() => [...(edit?.property_media ?? [])].sort((a: MediaRow, b: MediaRow) => a.position - b.position).filter((m: MediaRow) => m.media_type !== "video").map((m: MediaRow) => ({ key: `s:${m.id}`, url: m.url, saved: m })));
  const [orderChanged, setOrderChanged] = useState(false);
  const [removing, setRemoving] = useState<string | null>(null);
  const [dragKey, setDragKey] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  const [videos, setVideos] = useState<string[]>(edit?.video_urls ?? []);
  const [videoInput, setVideoInput] = useState("");
  const [places, setPlaces] = useState<{ category: string; name: string; km: string }[]>([]);

  const addFiles = (list: FileList | null) => {
    if (!list) return;
    const room = MAX_PHOTOS - items.length;
    const picked = [...list].filter((x) => x.type.startsWith("image/")).slice(0, room);
    if (list.length > room) setAlert(`Up to ${MAX_PHOTOS} photos per listing`, "error");
    setItems((it) => [...it, ...picked.map((file) => ({ key: `n:${++seq.current}`, url: URL.createObjectURL(file), file }))]);
    if (fileInput.current) fileInput.current.value = "";
  };
  const removeItem = async (it: Item) => {
    if (it.saved && edit) {
      const live = ["approved", "pending", "rented"].includes(edit.status);
      if (live && items.length <= 1) return setAlert("A live listing needs at least one photo. Add another first.", "error");
      setRemoving(it.key);
      const r = await removeListingMedia(edit.id, it.saved.id);
      setRemoving(null);
      if (!r.success) return setAlert(r.message, "error");
    }
    if (it.file) URL.revokeObjectURL(it.url);
    setItems((x) => x.filter((y) => y.key !== it.key));
  };
  const move = (key: string, to: number) => {
    setItems((x) => { const from = x.findIndex((y) => y.key === key); if (from < 0 || from === to) return x; const c = [...x]; const [m] = c.splice(from, 1); c.splice(to, 0, m); return c; });
    setOrderChanged(true);
  };
  const addVideo = () => {
    const v = videoInput.trim();
    if (!VIDEO_HOSTS.test(v)) return setAlert("Paste a YouTube, Vimeo, TikTok, Instagram, Facebook, Loom, Dailymotion or Streamable link", "error");
    if (videos.includes(v)) return setVideoInput("");
    if (videos.length >= MAX_VIDEO_LINKS) return setAlert(`Up to ${MAX_VIDEO_LINKS} video links`, "error");
    setVideos([...videos, v]); setVideoInput("");
  };

  const land = isLand(f.type), commercial = isCommercial(f.type);
  const problems: Record<number, string | null> = {
    1: !kindChosen ? "Choose whether this property is for rent, for sale or a short let" : f.title.trim().length < 3 ? "Enter a property title (at least 3 characters)" : !f.type ? "Choose a property type" : null,
    2: f.address.trim().length < 5 ? "Enter the street address" : !f.area.trim() ? "Enter the area / neighbourhood" : null,
    3: items.length < 1 ? `Add at least one photo (${MIN_PHOTOS}+ recommended)` : null,
    4: num(f.price) <= 0 ? (f.period === "outright" ? "Enter the sale price" : f.period === "night" ? "Enter the price per night" : `Enter the ${f.period === "year" ? "annual" : "monthly"} rent`) : shortlet ? shortletProblem(sl) : null,
    5: null,
  };
  const next = () => { const p = problems[step]; if (p) return setAlert(p, "error"); setStep(step + 1); window.scrollTo({ top: 0, behavior: "smooth" }); };

  const body = (): ListingInput => ({
    title: f.title.trim(), description: f.description.trim() || undefined, propertyType: f.type || "apartment", listedIn: f.period === "outright" ? "for-sale" : f.listedIn,
    bedrooms: land || commercial ? 0 : f.beds, bathrooms: land ? 0 : f.baths, parking: f.parking > 0, parkingSpaces: f.parking,
    sizeSqm: num(f.size) || undefined, yearBuilt: num(f.year) || undefined,
    plotCount: land && num(f.plots) ? num(f.plots) : undefined, titleDocument: (land || forSale) && f.titleDoc ? f.titleDoc : undefined, commercialUse: commercial && f.use ? f.use : undefined,
    address: f.address.trim(), area: f.area.trim(), city: f.city.trim() || "Lagos", state: f.state.trim() || "Lagos", landmark: f.landmark.trim() || undefined,
    ...(pin ? { lat: pin[0], lng: pin[1] } : {}),
    priceKobo: kobo(f.price), pricePeriod: f.period,
    inspectionFeeKobo: num(f.fee) ? kobo(f.fee) : undefined, cautionFeeKobo: f.listedIn !== "for-sale" && num(f.caution) ? kobo(f.caution) : undefined, agencyFeeKobo: num(f.agency) ? kobo(f.agency) : undefined,
    amenities: f.amenities, securityFeatures: f.security, videoUrls: videos,
  });

  /** Compress and upload the new photos (5 at a time); returns their URLs in grid order. */
  const uploadNew = async (files: File[]) => {
    const urls: string[] = [];
    for (let i = 0; i < files.length; i += 5) {
      setProgress(`Uploading photos ${i + 1}–${Math.min(i + 5, files.length)} of ${files.length}…`);
      const fd = new FormData();
      for (const file of files.slice(i, i + 5)) {
        const small = await compressImage(file).catch(() => file);
        fd.append("files", new File([small], file.name.replace(/\.[^.]+$/, "") + ".jpg", { type: small.type || "image/jpeg" }));
      }
      const r = await uploadListingPhotos(fd);
      if (!r.success) throw new Error(r.message);
      urls.push(...r.data);
    }
    return urls;
  };

  const saveShortlet = async (id: string) => {
    setProgress("Saving booking settings…");
    const r = await saveShortletSettings(id, shortletToApi(sl, kobo(f.price)));
    if (!r.success) throw new Error(`Listing saved, but the booking settings were not: ${r.message}. Open Hosting to finish.`);
  };

  const save = async (publish: boolean) => {
    const checks = !publish ? [] : edit ? [1, 2, 4] : [1, 2, 3, 4];
    const first = checks.map((k) => problems[k]).find(Boolean);
    if (first) return setAlert(first, "error");
    const started = f.title.trim() || f.type || f.address.trim() || num(f.price) || items.length;
    if (!publish && !edit && !started) return setAlert("Fill in at least one detail before saving a draft", "error");
    setBusy(publish ? "submit" : "draft");
    try {
      const fresh = items.filter((x) => x.file);
      const urls = await uploadNew(fresh.map((x) => x.file!));
      const urlOf = new Map(fresh.map((x, i) => [x.key, urls[i]]));
      setProgress("Saving…");
      if (edit) {
        const newIndex = new Map(fresh.map((x, i) => [x.key, i]));
        const order = orderChanged || fresh.length ? items.map((x) => (x.saved ? x.saved.id : newIndex.get(x.key)!)) : [];
        const r = await updateListing(edit.id, body(), urls.map((url) => ({ url, type: "image" as const })), order);
        if (!r.success) throw Object.assign(new Error(r.message), { code: r.code });
        if (shortlet) await saveShortlet(edit.id);
        if (draftEdit && publish) {
          const s = await submitListing(edit.id);
          if (!s.success) throw Object.assign(new Error(s.message), { code: s.code });
          setDone({ title: "Listing submitted!", body: "Your property is under review. We'll notify you once it's approved and live (usually within 24 hours)." });
        } else setDone({ title: draftEdit ? "Draft saved" : "Changes saved", body: edit.status === "rejected" ? "Your changes were saved and the listing was sent for review again." : draftEdit ? "Your draft is saved privately. Publish it from My Properties when you're ready." : "Your listing has been updated." });
      } else {
        const media = items.map((x) => urlOf.get(x.key)).filter(Boolean).map((url) => ({ url: url!, type: "image" as const }));
        const nearby = places.filter((p) => p.name.trim() && num(p.km) > 0).map((p) => ({ category: p.category, name: p.name.trim(), distanceKm: num(p.km) }));
        const r = await createListing(body(), media, publish, nearby);
        if (!r.success) throw Object.assign(new Error(r.message), { code: r.code });
        if (shortlet) await saveShortlet(r.data.id);
        track(publish ? "listing_submitted" : "listing_draft_saved", { label: shortlet ? "shortlet" : "rent_or_sale" });
        setDone(publish
          ? { title: "Listing submitted!", body: "Your property is under review. We'll notify you once it's approved and live (usually within 24 hours)." }
          : { title: "Draft saved", body: "Your property is saved privately. Publish it from My Properties when you're ready." });
      }
      items.forEach((x) => x.file && URL.revokeObjectURL(x.url));
      router.refresh();
    } catch (e: any) {
      setAlert(e?.message || "Could not save the listing", "error");
      if (e?.code === "SUBSCRIPTION_REQUIRED" || e?.code === "LISTING_LIMIT_REACHED") router.push(Routes.dashboard["professional tools"]["my plan"]);
      else if (e?.code === "VERIFICATION_REQUIRED") router.push(Routes.dashboard["account management"].verification);
    } finally { setBusy(null); setProgress(""); }
  };

  const cover = items[0]?.url ?? null;
  const summary = useMemo(() => ([
    [1, "Listing type", shortlet ? "Short let · booked by the night" : f.period === "outright" ? "For sale · one asking price" : land ? "Lease · per year" : `For rent · ${f.period === "month" ? "monthly" : "yearly"}`],
    [1, "Basic information", land ? ["Land", num(f.plots) ? `${num(f.plots)} plot(s)` : "", f.titleDoc].filter(Boolean).join(" · ") : commercial ? ["Commercial", f.use].filter(Boolean).join(" · ") : `${typeLabel(f.type || "apartment")} · ${f.beds} bed · ${f.baths} bath`],
    [2, "Location", [f.address, f.area, f.city].filter(Boolean).join(", ") || "—"],
    [3, "Photos & video", `${items.length} photo${items.length === 1 ? "" : "s"}${videos.length ? ` · ${videos.length} video link${videos.length === 1 ? "" : "s"}` : ""}`],
    ...(shortlet ? [] : [[4, "Amenities", f.amenities.length ? f.amenities.join(", ") : "None selected"] as const]),
    [4, "Pricing", `${naira(num(f.price))}${perSuffix(f.period)}${num(f.fee) ? ` · ${naira(num(f.fee))} inspection fee` : ""}`],
  ] as const), [f, items.length, videos.length, land, commercial]);

  if (done) {
    return (
      <div className="mx-auto flex w-full max-w-md flex-col items-center gap-3 rounded-2xl border bg-white p-8 text-center">
        <span className="flex size-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-600"><CheckCircle2 className="size-8" /></span>
        <h2 className="text-lg font-semibold text-slate-800">{done.title}</h2>
        <p className="text-xs text-muted-foreground">{done.body}</p>
        <div className="mt-2 flex w-full gap-2">
          <Button asChild className="h-10 flex-1 text-xs"><Link href={Routes.dashboard["professional tools"]["my properties"]}>View my properties</Link></Button>
          {!edit && <Button variant="outline" className="h-10 flex-1 text-xs" onClick={() => window.location.reload()}>Add another</Button>}
        </div>
      </div>
    );
  }

  return (
    <div className="flex w-full flex-col gap-4">
      {/* Header + progress */}
      <div className="flex flex-col gap-3 rounded-2xl border bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-base font-semibold text-slate-800">{edit ? (draftEdit ? "Continue your draft" : "Edit listing") : "Add a new property"}</h1>
            <p className="flex items-center gap-2 text-[11px] text-muted-foreground">Step {step} of {STEPS.length} · {STEPS[step - 1]}{kindChosen && <span className={cn("rounded-full px-2 py-0.5 text-[10px] font-semibold", KIND_INFO[f.listedIn].badge)}>{kindText}</span>}</p>
          </div>
          {(!edit || draftEdit) && <Button variant="outline" className="h-9 text-[11px]" loading={busy === "draft"} disabled={!!busy} onClick={() => save(false)}>Save as draft</Button>}
        </div>
        <ol className="grid grid-cols-5 gap-1.5">
          {STEPS.map((s, i) => (
            <li key={s}>
              <button type="button" onClick={() => (i + 1 < step || edit) && setStep(i + 1)} className="flex w-full flex-col gap-1 text-left" aria-current={step === i + 1 ? "step" : undefined}>
                <span className={cn("h-1.5 rounded-full", i + 1 <= step ? "bg-primary" : "bg-slate-100")} />
                <span className={cn("hidden truncate text-[10px] sm:block", i + 1 === step ? "font-medium text-primary" : "text-muted-foreground")}>{s}</span>
              </button>
            </li>
          ))}
        </ol>
        {edit?.status === "rejected" && edit?.rejection_reason && <p className="rounded-xl bg-red-50 p-3 text-[11px] text-red-700"><b>Changes requested:</b> {edit.rejection_reason}</p>}
      </div>

      {step === 1 && (<>
        <div className={card}>
          <h3 className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">What are you listing?</h3>
          <div className={cn("grid gap-2", land || commercial ? "sm:grid-cols-2" : "sm:grid-cols-3")} role="radiogroup" aria-label="What are you listing?">
            {(land || commercial ? (["for-rent", "for-sale"] as const) : (["for-rent", "for-sale", "short-let"] as const)).map((k) => {
              const on = kindChosen && f.listedIn === k; const Icon = k === "for-sale" ? Tag : k === "short-let" ? BedDouble : KeyRound;
              return (
                <button key={k} type="button" role="radio" aria-checked={on} onClick={() => { setKindChosen(true); setListing(k); }}
                  className={cn("flex items-start gap-3 rounded-xl border-2 p-3 text-left transition-colors", on ? KIND_INFO[k].ring : "border-slate-100 hover:border-slate-200")}>
                  <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-lg", on ? KIND_INFO[k].badge : "bg-slate-100 text-slate-500")}><Icon className="size-4" /></span>
                  <span className="flex flex-col gap-0.5">
                    <span className="text-xs font-semibold text-slate-800">{k === "for-rent" && land ? "Lease" : KIND_INFO[k].label}</span>
                    <span className="text-[10px] leading-snug text-muted-foreground">{k === "for-rent" && land ? "Land leased by the year." : KIND_INFO[k].blurb}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
        <div className={card}>
          <Field label="Property title"><input className={input} maxLength={200} placeholder={shortlet ? "e.g. Cosy studio with fast Wi-Fi in Lekki Phase 1" : forSale ? (land ? "e.g. 2 plots of dry land with C of O in Ibeju-Lekki" : "e.g. 4-bedroom detached duplex for sale in Lekki") : land ? "e.g. 1 plot for lease in Ikeja" : "e.g. Lovely 3-bedroom flat in Lekki"} value={f.title} onChange={(e) => set("title", e.target.value)} /></Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Property type">
              <select className={input} value={f.type} onChange={(e) => changeType(e.target.value)}>
                <option value="">Choose a type</option>
                {typeChoices.map((t) => <option key={t} value={t}>{typeLabel(t)}</option>)}
              </select>
            </Field>
          </div>
          {land ? (
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Number of plots"><input className={input} inputMode="decimal" placeholder="e.g. 2" value={f.plots} onChange={(e) => set("plots", e.target.value.replace(/[^\d.]/g, ""))} /></Field>
              <Field label="Title document"><select className={input} value={f.titleDoc} onChange={(e) => set("titleDoc", e.target.value)}><option value="">Choose</option>{LAND_TITLES.map((t) => <option key={t}>{t}</option>)}</select></Field>
            </div>
          ) : commercial ? (
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Use"><select className={input} value={f.use} onChange={(e) => set("use", e.target.value)}><option value="">Choose</option>{COMMERCIAL_USES.map((t) => <option key={t}>{t}</option>)}</select></Field>
              <Stepper label="Toilets" value={f.baths} onChange={(v) => set("baths", v)} />
              <Stepper label="Parking spaces" value={f.parking} onChange={(v) => set("parking", v)} />
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-3">
              <Stepper label="Bedrooms" value={f.beds} onChange={(v) => set("beds", v)} />
              <Stepper label="Bathrooms" value={f.baths} onChange={(v) => set("baths", v)} />
              <Stepper label="Parking spaces" value={f.parking} onChange={(v) => set("parking", v)} />
            </div>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Property size (sqm)" optional><input className={input} inputMode="numeric" placeholder="e.g. 120" value={f.size} onChange={(e) => set("size", e.target.value.replace(/\D/g, ""))} /></Field>
            {forSale && !land && <Field label="Title document" optional><select className={input} value={f.titleDoc} onChange={(e) => set("titleDoc", e.target.value)}><option value="">Choose</option>{LAND_TITLES.map((t) => <option key={t}>{t}</option>)}</select></Field>}
            {!land && !shortlet && <Field label="Year built" optional><input className={input} inputMode="numeric" maxLength={4} placeholder="e.g. 2019" value={f.year} onChange={(e) => set("year", e.target.value.replace(/\D/g, ""))} /></Field>}
          </div>
          <Field label="Description" optional>
            <textarea className={cn(input, "h-auto min-h-32 py-3 leading-relaxed")} maxLength={5000} placeholder={shortlet ? "What makes the stay special: the view, power and Wi-Fi, what's nearby, who it suits (business trips, couples, families)…" : forSale ? "Describe the property, its condition, the title and documents, the estate or street, and why it's a good buy…" : "Describe the property, the street, power and water supply, and who it suits…"} value={f.description} onChange={(e) => set("description", e.target.value)} />
          </Field>
          <GenerateDescription className="self-start" description={f.description} setDescription={(t: string) => set("description", t)} property={{
            listing: f.listedIn === "for-sale" ? "For sale" : f.listedIn === "short-let" ? "Short let" : land ? "Lease" : "For rent",
            type: f.type ? typeLabel(f.type) : undefined, title: f.title || undefined,
            ...(land ? { plots: f.plots || undefined, titleDocument: f.titleDoc || undefined }
              : commercial ? { use: f.use || undefined, toilets: f.baths, parkingSpaces: f.parking || undefined }
              : { bedrooms: f.beds, bathrooms: f.baths, parkingSpaces: f.parking || undefined }),
            sizeSqm: f.size || undefined, yearBuilt: f.year || undefined,
            area: f.area || undefined, city: f.city || undefined, state: f.state || undefined, landmark: f.landmark || undefined,
            amenities: f.amenities, security: f.security,
            price: num(f.price) ? `${naira(num(f.price))}${perSuffix(f.period)}` : undefined,
          }} />
        </div>
      </>)}

      {step === 2 && (
        <div className={card}>
          <Field label="Street address"><input className={input} placeholder="e.g. 14 Abiodun Olorunniwo Street" value={f.address} onChange={(e) => set("address", e.target.value)} /></Field>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Area / neighbourhood"><input className={input} placeholder="e.g. Lekki Phase 1" value={f.area} onChange={(e) => set("area", e.target.value)} /></Field>
            <Field label="City"><input className={input} value={f.city} onChange={(e) => set("city", e.target.value)} /></Field>
            <Field label="State"><input className={input} value={f.state} onChange={(e) => set("state", e.target.value)} /></Field>
          </div>
          <Field label="Nearby landmark" optional><input className={input} maxLength={120} placeholder="e.g. Close to Lekki Toll Gate" value={f.landmark} onChange={(e) => set("landmark", e.target.value)} /></Field>
          <div className="flex flex-col gap-1.5">
            <span className="flex items-center justify-between text-[11px] font-medium text-slate-700">
              <span>Map pin <span className="font-normal text-muted-foreground">(optional, click the map)</span></span>
              {pin && <button type="button" onClick={() => setPin(null)} className="text-[10px] text-red-600 hover:underline">Remove pin</button>}
            </span>
            <AddPropertyMap className="h-64 overflow-hidden rounded-xl" position={pin ?? undefined} address={[f.address, f.area, f.city].filter(Boolean).join(", ")} onSelect={(c) => setPin([c[0], c[1]])} />
            <span className="text-[10px] text-muted-foreground">{pin ? <><MapPin className="mr-1 inline size-3" />{pin[0].toFixed(5)}, {pin[1].toFixed(5)}</> : "A pin helps tenants find the street and shows nearby places."}</span>
          </div>
          {!edit && (
            <div className="flex flex-col gap-2 border-t pt-4">
              <span className="text-[11px] font-medium text-slate-700">Nearby places <span className="font-normal text-muted-foreground">(optional)</span></span>
              {places.map((p, i) => (
                <div key={i} className="grid grid-cols-[minmax(0,1fr)_minmax(0,2fr)_80px_auto] gap-2">
                  <select className={input} value={p.category} onChange={(e) => setPlaces(places.map((x, j) => (j === i ? { ...x, category: e.target.value } : x)))}>{NEARBY_CATEGORIES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
                  <input className={input} placeholder="Name" value={p.name} onChange={(e) => setPlaces(places.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} />
                  <input className={input} inputMode="decimal" placeholder="km" value={p.km} onChange={(e) => setPlaces(places.map((x, j) => (j === i ? { ...x, km: e.target.value.replace(/[^\d.]/g, "") } : x)))} />
                  <button type="button" aria-label="Remove place" onClick={() => setPlaces(places.filter((_, j) => j !== i))} className="rounded-lg px-2 text-slate-400 hover:text-red-600"><X className="size-4" /></button>
                </div>
              ))}
              {places.length < 8 && <button type="button" onClick={() => setPlaces([...places, { category: "education", name: "", km: "" }])} className="self-start text-[11px] font-medium text-primary hover:underline">+ Add a nearby place</button>}
            </div>
          )}
        </div>
      )}

      {step === 3 && (
        <>
          <p className="flex gap-2 rounded-xl bg-primary/5 p-3 text-[11px] text-slate-700"><Info className="size-4 shrink-0 text-primary" />Add at least <b>{MIN_PHOTOS} photos</b>. The first photo is the cover: drag photos to reorder or tap ★ to make one the cover. Photos are watermarked “Posted on RentCreeb”.</p>
          <div className={card}>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-5">
              {items.map((it, i) => (
                <div key={it.key} draggable onDragStart={() => setDragKey(it.key)} onDragOver={(e) => e.preventDefault()} onDrop={() => { if (dragKey) move(dragKey, i); setDragKey(null); }}
                  className={cn("group relative aspect-square cursor-grab overflow-hidden rounded-xl border bg-slate-100", dragKey === it.key && "opacity-50")}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={it.url} alt={`Photo ${i + 1}`} className="size-full object-cover" />
                  {i === 0 ? <span className="absolute left-1.5 top-1.5 rounded-full bg-primary px-2 py-0.5 text-[9px] font-semibold text-white">Cover</span>
                    : <button type="button" onClick={() => move(it.key, 0)} aria-label="Make cover" className="absolute left-1.5 top-1.5 rounded-full bg-white/90 p-1 text-slate-600 opacity-0 transition group-hover:opacity-100"><Star className="size-3" /></button>}
                  {it.file && edit && !draftEdit && <span className="absolute bottom-1.5 left-1.5 rounded-full bg-emerald-600 px-1.5 py-0.5 text-[9px] text-white">New</span>}
                  <button type="button" onClick={() => removeItem(it)} disabled={removing === it.key} aria-label="Remove photo" className="absolute right-1.5 top-1.5 rounded-full bg-white/90 p-1 text-red-600 opacity-0 transition group-hover:opacity-100 disabled:opacity-100">
                    {removing === it.key ? <Loader2 className="size-3 animate-spin" /> : <Trash2 className="size-3" />}
                  </button>
                </div>
              ))}
              {items.length < MAX_PHOTOS && (
                <button type="button" onClick={() => fileInput.current?.click()} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); addFiles(e.dataTransfer.files); }}
                  className="flex aspect-square flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-primary/40 text-[11px] font-medium text-primary hover:bg-primary/5">
                  <ImagePlus className="size-5" />Add photos
                </button>
              )}
            </div>
            <input ref={fileInput} type="file" multiple accept="image/jpeg,image/png,image/webp,image/heic" className="sr-only" onChange={(e) => addFiles(e.target.files)} />
            <p className="text-[10px] text-muted-foreground">{items.length} photo{items.length === 1 ? "" : "s"}{items.length && items.length < MIN_PHOTOS ? ` · ${MIN_PHOTOS - items.length} more recommended` : ""}{edit && items.some((x) => x.file) ? " · new photos upload when you save" : ""}</p>
          </div>
          <div className={card}>
            <div><h3 className="flex items-center gap-2 text-xs font-semibold text-slate-800"><Video className="size-4 text-primary" />Video tour <span className="font-normal text-muted-foreground">(optional)</span></h3>
              <p className="text-[10px] text-muted-foreground">Paste a link from YouTube, Vimeo, TikTok, Instagram, Facebook, Loom, Dailymotion or Streamable. Up to {MAX_VIDEO_LINKS}.</p></div>
            <div className="flex gap-2">
              <input className={input} type="url" placeholder="https://youtu.be/…" value={videoInput} onChange={(e) => setVideoInput(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addVideo(); } }} />
              <Button type="button" className="h-11 text-xs" disabled={!videoInput.trim()} onClick={addVideo}>Add</Button>
            </div>
            {videos.length > 0 && <ul className="flex flex-col gap-1.5">{videos.map((v) => <li key={v} className="flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-2 text-[11px]"><Video className="size-3.5 text-primary" /><span className="flex-1 truncate">{v}</span><button type="button" aria-label="Remove video" onClick={() => setVideos(videos.filter((x) => x !== v))}><X className="size-3.5 text-slate-400 hover:text-red-600" /></button></li>)}</ul>}
          </div>
        </>
      )}

      {step === 4 && (
        <>
          {!shortlet && <div className={card}>
            <h3 className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Amenities</h3>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">{AMENITIES.map((a) => <Toggle key={a} label={a} on={f.amenities.includes(a)} onClick={() => toggle("amenities", a)} />)}</div>
            <h3 className="mt-2 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Security features</h3>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">{SECURITY.map((a) => <Toggle key={a} label={a} on={f.security.includes(a)} onClick={() => toggle("security", a)} />)}</div>
          </div>}
          <div className={card}>
            <div className="flex items-center justify-between"><h3 className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Pricing</h3>
              <button type="button" onClick={() => setStep(1)} className={cn("rounded-full px-2.5 py-0.5 text-[10px] font-semibold", KIND_INFO[f.listedIn].badge)}>{kindText} · Change</button></div>
            {shortlet ? (
              <p className="text-[11px] text-muted-foreground">Listed as a <b className="text-slate-700">short let</b>: guests book by the night on RentCreeb and pay online. Set your nightly price and booking rules below.</p>
            ) : f.listedIn === "for-sale" ? (
              <p className="text-[11px] text-muted-foreground">Listed <b className="text-slate-700">for sale</b>: enter the asking price. Change this in step 1.</p>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {((land ? ["year"] : f.listedIn === "short-let" ? ["month", "year"] : ["year", "month"]) as PricePeriod[]).map((p) => (
                  <button key={p} type="button" onClick={() => set("period", p)} className={cn("rounded-full px-3 py-1.5 text-[11px] font-medium", f.period === p ? "bg-primary text-white" : "bg-slate-100 text-slate-600")}>
                    {p === "year" ? (land ? "Lease (per year)" : f.listedIn === "short-let" ? "Per year" : "Annual rent") : f.listedIn === "short-let" ? "Per month" : "Monthly rent"}
                  </button>
                ))}
              </div>
            )}
            <div className="grid gap-4 sm:grid-cols-2">
              <Money label={priceLabel(f.period)} value={f.price} onChange={(v) => set("price", v)} placeholder={f.period === "outright" ? "e.g. 25,000,000" : f.period === "night" ? "e.g. 80,000" : f.period === "year" ? "e.g. 1,200,000" : "e.g. 150,000"} />
              {!shortlet && <Money label="Inspection fee" value={f.fee} onChange={(v) => set("fee", v)} placeholder="e.g. 5,000" hint="Charged per inspection booking. Leave blank for the platform default." />}
              {f.listedIn === "for-rent" && <Money label="Caution fee" optional value={f.caution} onChange={(v) => set("caution", v)} placeholder="e.g. 100,000" />}
              {!shortlet && <Money label={f.listedIn === "for-sale" ? "Agency / commission fee" : "Agency fee"} optional value={f.agency} onChange={(v) => set("agency", v)} placeholder={f.listedIn === "for-sale" ? "e.g. 500,000" : "e.g. 100,000"} />}
            </div>
          </div>
          {shortlet && <ShortletFields value={sl} onChange={setSl} />}
        </>
      )}

      {step === 5 && (
        <div className="grid gap-4 lg:grid-cols-[320px_minmax(0,1fr)]">
          <div className="overflow-hidden rounded-2xl border bg-white">
            <div className="relative flex aspect-[4/3] items-center justify-center bg-slate-100">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {cover ? <img src={cover} alt="Cover" className="size-full object-cover" /> : <span className="text-[11px] text-muted-foreground">No cover photo</span>}
              <span className={cn("absolute left-2 top-2 rounded-full px-2 py-0.5 text-[10px] font-semibold", KIND_INFO[f.listedIn].badge)}>{kindText}</span>
            </div>
            <div className="flex flex-col gap-1 p-4">
              <p className="truncate text-sm font-semibold text-slate-800">{f.title || "Untitled property"}</p>
              <p className="flex items-center gap-1 text-[11px] text-muted-foreground"><MapPin className="size-3" />{[f.area, f.city].filter(Boolean).join(", ") || "—"}</p>
              <p className="text-sm font-bold text-primary">{naira(num(f.price))} <span className="text-[10px] font-normal text-muted-foreground">{perSuffix(f.period)}</span></p>
            </div>
          </div>
          <div className="flex flex-col gap-3">
            <ul className="divide-y rounded-2xl border bg-white">
              {summary.map(([st, k, v]) => (
                <li key={k} className="flex items-center gap-3 p-4">
                  <span className="min-w-0 flex-1"><span className="block text-[10px] text-muted-foreground">{k}</span><span className="line-clamp-2 text-xs font-medium text-slate-800">{v}</span></span>
                  <button type="button" onClick={() => setStep(st)} aria-label={`Edit ${k}`} className="rounded-lg p-2 text-primary hover:bg-primary/5"><Pencil className="size-3.5" /></button>
                </li>
              ))}
            </ul>
            <p className="flex gap-2 rounded-xl bg-primary/5 p-3 text-[11px] text-slate-700"><Info className="size-4 shrink-0 text-primary" /><span><b>Listing review:</b> every listing is checked within 24 hours before it goes live. You&apos;ll get a notification once it&apos;s approved.</span></p>
          </div>
        </div>
      )}

      {/* Footer */}
      <div className="sticky bottom-0 z-10 flex items-center justify-between gap-2 rounded-2xl border bg-white/95 p-3 backdrop-blur">
        <Button variant="ghost" className="h-10 text-xs" disabled={step === 1 || !!busy} onClick={() => setStep(step - 1)}><ArrowLeft className="mr-1 size-3.5" />Back</Button>
        {progress && <span className="hidden truncate text-[11px] text-muted-foreground sm:block">{progress}</span>}
        {step < STEPS.length
          ? <Button className="h-10 text-xs" disabled={!!busy} onClick={next}>Continue<ArrowRight className="ml-1 size-3.5" /></Button>
          : <Button className="h-10 text-xs" loading={busy === "submit"} disabled={!!busy} onClick={() => save(true)}>{edit && !draftEdit ? (edit.status === "rejected" ? "Save & resubmit" : "Save changes") : "Submit for review"}</Button>}
      </div>
    </div>
  );
}
