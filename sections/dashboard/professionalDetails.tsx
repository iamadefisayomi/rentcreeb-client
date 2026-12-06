"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { BadgeCheck, Briefcase, Check, MapPin, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import useAlert from "@/hooks/useAlert";
import { cn } from "@/lib/utils";
import { _experienceOptions, _specializationOptions } from "@/_data/images";
import { saveProfessionalDetails, type ProfessionalDetails } from "@/actions/professional";
import CdnImg from "@/components/CdnImg";

const field = "h-11 w-full rounded-xl border-2 border-slate-100 bg-slate-50 px-3 text-xs text-slate-800 outline-none placeholder:text-slate-400 focus:border-primary";
const label = "text-xs font-medium text-slate-700";
const ROLE: Record<string, string> = { agent: "Agent", estate_manager: "Estate manager", landlord: "Landlord" };

/** Professional tools → Professional details (same fields as the app's agent profile, plus experience & specialisations). */
export default function ProfessionalDetailsForm({ details, name, avatar }: { details: ProfessionalDetails; name: string; avatar: string | null }) {
  const { setAlert } = useAlert();
  const [v, setV] = useState({ agencyName: details.agencyName, licenseNumber: details.licenseNumber, location: details.location, bio: details.bio, experience: details.experience, specializations: details.specializations });
  const [saved, setSaved] = useState(v);
  const [pending, start] = useTransition();
  const dirty = JSON.stringify(v) !== JSON.stringify(saved);
  const set = (k: keyof typeof v) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => setV({ ...v, [k]: e.target.value });
  const toggleSpec = (s: string) => setV((c) => ({ ...c, specializations: c.specializations.includes(s) ? c.specializations.filter((x) => x !== s) : c.specializations.length >= 5 ? c.specializations : [...c.specializations, s] }));

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    start(async () => {
      const r = await saveProfessionalDetails(v);
      setAlert(r.message, r.success ? "success" : "error");
      if (r.success) setSaved(v);
    });
  };

  return (
    <div className="flex w-full flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h1 className="text-sm font-semibold text-slate-800">Professional details</h1>
        <p className="text-xs text-muted-foreground">Shown on your public agent profile on the website and in the RentCreeb app.</p>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_280px]">
        <form onSubmit={save} className="flex flex-col gap-4 rounded-2xl border bg-white p-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="flex flex-col gap-1.5"><span className={label}>{details.role === "landlord" ? "Company name" : "Agency / company name"}</span>
              <input value={v.agencyName} onChange={set("agencyName")} maxLength={120} placeholder="e.g. Okonkwo Realty Ltd." className={field} />
            </label>
            <label className="flex flex-col gap-1.5"><span className={label}>Licence / registration number</span>
              <input value={v.licenseNumber} onChange={set("licenseNumber")} maxLength={60} placeholder="e.g. LASREA/AG/2021/4821" className={cn(field, "uppercase")} />
            </label>
            <label className="flex flex-col gap-1.5"><span className={label}>Location</span>
              <input value={v.location} onChange={set("location")} maxLength={80} placeholder="e.g. Lekki, Lagos" className={field} />
            </label>
            <label className="flex flex-col gap-1.5"><span className={label}>Years of experience</span>
              <select value={v.experience} onChange={set("experience")} className={field}>
                <option value="">Choose…</option>{_experienceOptions.map((o) => <option key={o}>{o}</option>)}
              </select>
            </label>
          </div>

          <label className="flex flex-col gap-1.5">
            <span className="flex justify-between"><span className={label}>Bio</span><span className={cn("text-[10px]", v.bio.length > 280 ? "text-amber-600" : "text-muted-foreground")}>{v.bio.length}/300</span></span>
            <textarea value={v.bio} onChange={set("bio")} maxLength={300} rows={4} placeholder="Tell tenants and landlords about your experience, the areas you cover and how you work."
              className="w-full resize-none rounded-xl border-2 border-slate-100 bg-slate-50 p-3 text-xs text-slate-800 outline-none placeholder:text-slate-400 focus:border-primary" />
          </label>

          <fieldset className="flex flex-col gap-2">
            <legend className={cn(label, "mb-2")}>Specialisations <span className="font-normal text-muted-foreground">(up to 5)</span></legend>
            <div className="flex flex-wrap gap-2">
              {_specializationOptions.map((s) => {
                const on = v.specializations.includes(s);
                return (
                  <button key={s} type="button" aria-pressed={on} onClick={() => toggleSpec(s)}
                    className={cn("inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-[11px] font-medium transition-colors", on ? "border-primary bg-primary/10 text-primary" : "bg-white text-slate-600 hover:border-primary")}>
                    {on && <Check className="size-3" />}{s}
                  </button>
                );
              })}
            </div>
          </fieldset>

          <div className="flex items-center gap-3 border-t pt-4">
            <Button type="submit" className="h-10 text-xs" loading={pending} disabled={!dirty}>Save details</Button>
            {dirty ? <Button type="button" variant="ghost" className="h-10 text-xs" onClick={() => setV(saved)}>Discard</Button> : <span className="text-[11px] text-muted-foreground">All changes saved</span>}
          </div>
        </form>

        {/* Live preview of the directory card */}
        <aside className="flex h-fit flex-col gap-3 rounded-2xl border bg-white p-5 lg:sticky lg:top-24">
          <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">Preview</p>
          <div className="flex items-center gap-3">
            {avatar ? <CdnImg w={48} src={avatar} alt="" className="size-12 rounded-full object-cover" /> : <span className="flex size-12 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold uppercase text-primary">{name.slice(0, 2)}</span>}
            <div className="min-w-0">
              <p className="flex items-center gap-1 truncate text-xs font-semibold text-slate-800">{name}{details.verified && <BadgeCheck className="size-3.5 text-primary" />}</p>
              <p className="truncate text-[11px] text-muted-foreground">{v.agencyName || ROLE[details.role] || "Agent"}</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-slate-600">
            {v.location && <span className="flex items-center gap-1"><MapPin className="size-3" />{v.location}</span>}
            {v.experience && <span className="flex items-center gap-1"><Briefcase className="size-3" />{v.experience}</span>}
            {details.ratingCount > 0 && <span className="flex items-center gap-1"><Star className="size-3 fill-amber-400 text-amber-400" />{Number(details.rating).toFixed(1)} ({details.ratingCount})</span>}
          </div>
          {v.bio && <p className="line-clamp-4 text-[11px] text-muted-foreground">{v.bio}</p>}
          {v.specializations.length > 0 && <div className="flex flex-wrap gap-1">{v.specializations.map((s) => <span key={s} className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] text-slate-600">{s}</span>)}</div>}
          <Link href={`/agents/${details.userId}`} className="text-[11px] font-medium text-primary hover:underline">View my public profile</Link>
        </aside>
      </div>
    </div>
  );
}
