"use client";

import { useMemo, useState } from "react";
import { ExternalLink, Globe, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import useAlert from "@/hooks/useAlert";
import { updateSocial } from "@/actions/social";
import { cn } from "@/lib/utils";
import type { SocialsType } from "./formSchemas";

type Key = "facebook" | "instagram" | "twitter" | "linkedin" | "tiktok" | "website";

/** Networks shown on your public profile. Handles are turned into full links. */
const NETWORKS: { key: Key; label: string; base?: string; placeholder: string }[] = [
  { key: "instagram", label: "Instagram", base: "https://instagram.com/", placeholder: "@yourname or link" },
  { key: "facebook", label: "Facebook", base: "https://facebook.com/", placeholder: "yourname or link" },
  { key: "twitter", label: "X (Twitter)", base: "https://x.com/", placeholder: "@yourname or link" },
  { key: "linkedin", label: "LinkedIn", base: "https://linkedin.com/in/", placeholder: "yourname or link" },
  { key: "tiktok", label: "TikTok", base: "https://tiktok.com/@", placeholder: "@yourname or link" },
  { key: "website", label: "Website", placeholder: "yourwebsite.com" },
];

/** "@ada", "ada" or a link → a full https:// link (empty stays empty). */
function toUrl(key: Key, raw: string): string {
  const v = raw.trim();
  if (!v) return "";
  if (/^https?:\/\//i.test(v)) return v;
  const n = NETWORKS.find((x) => x.key === key)!;
  // A link without https:// ("instagram.com/ada", "mysite.ng") just needs the scheme.
  const domain = n.base ? new URL(n.base).hostname : "";
  if (!n.base || v.includes("/") || v.toLowerCase().includes(domain)) return `https://${v.replace(/^\/+/, "")}`;
  // Otherwise it's a handle: "@ada", "ada" or "ada.obi".
  return n.base + v.replace(/^@/, "");
}
const validUrl = (u: string) => { try { const x = new URL(u); return /^https?:$/.test(x.protocol) && x.hostname.includes("."); } catch { return false; } };

/** Account → Social profiles. */
export default function SocialsComponent({ socials }: { socials: SocialsType; title?: string }) {
  const { setAlert } = useAlert();
  const initial = useMemo(() => Object.fromEntries(NETWORKS.map((n) => [n.key, String((socials as any)?.[n.key] ?? "")])) as Record<Key, string>, [socials]);
  const [values, setValues] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [busy, setBusy] = useState(false);

  const links = Object.fromEntries(NETWORKS.map((n) => [n.key, toUrl(n.key, values[n.key])])) as Record<Key, string>;
  const errors = Object.fromEntries(NETWORKS.map((n) => [n.key, links[n.key] && !validUrl(links[n.key]) ? "That doesn't look like a valid link" : ""])) as Record<Key, string>;
  const dirty = NETWORKS.some((n) => links[n.key] !== toUrl(n.key, saved[n.key]));
  const invalid = Object.values(errors).some(Boolean);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!dirty || invalid) return;
    setBusy(true);
    const res = await updateSocial(links as SocialsType);
    setBusy(false);
    if (!res.success) return setAlert(res.message ?? "Could not save your links", "error");
    setValues(links); setSaved(links);
    setAlert("Social profiles saved", "success");
  };

  return (
    <div className="flex w-full flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h1 className="text-sm font-semibold text-slate-800">Social profiles</h1>
        <p className="text-xs text-muted-foreground">Add the profiles you want people to see on your RentCreeb profile. A handle like @yourname is enough.</p>
      </div>
      <form onSubmit={save} className="flex flex-col gap-4 rounded-2xl border bg-white p-5">
        <h2 className="flex items-center gap-2 text-xs font-semibold text-slate-800"><Share2 className="size-4 text-primary" /> Your links</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {NETWORKS.map((n) => (
            <label key={n.key} className="flex flex-col gap-1.5">
              <span className="flex items-center justify-between text-xs font-medium text-slate-700">
                <span className="flex items-center gap-1.5">{n.key === "website" && <Globe className="size-3.5 text-slate-500" />}{n.label}</span>
                {links[n.key] && !errors[n.key] && (
                  <a href={links[n.key]} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[10px] font-medium text-primary hover:underline">Open <ExternalLink className="size-3" /></a>
                )}
              </span>
              <input value={values[n.key]} onChange={(e) => setValues({ ...values, [n.key]: e.target.value })} placeholder={n.placeholder} autoComplete="off" spellCheck={false}
                className={cn("h-11 w-full rounded-xl border-2 bg-slate-50 px-3 text-xs text-slate-800 outline-none placeholder:text-slate-400 focus:border-primary", errors[n.key] ? "border-red-300" : "border-slate-100")} />
              {errors[n.key] ? <span className="text-[11px] text-red-600">{errors[n.key]}</span>
                : links[n.key] && links[n.key] !== values[n.key].trim() ? <span className="truncate text-[10px] text-muted-foreground">Saves as {links[n.key]}</span> : null}
            </label>
          ))}
        </div>
        <div className="flex items-center gap-3 border-t pt-4">
          <Button type="submit" className="h-10 text-xs" loading={busy} disabled={!dirty || invalid}>Save changes</Button>
          {dirty && <Button type="button" variant="ghost" className="h-10 text-xs" onClick={() => setValues(saved)}>Discard</Button>}
          {!dirty && <span className="text-[11px] text-muted-foreground">All changes saved</span>}
        </div>
      </form>
    </div>
  );
}
