"use client"

import React, { memo, useMemo, ReactNode } from "react";
import Logo from "@/components/Logo";
import { Facebook, Twitter, Instagram, Linkedin, Music2, Youtube, Phone, MapPin, Mail } from "lucide-react";
import { isHiddenHref, useSiteConfig } from "@/contexts/SiteConfig";
import Link from "next/link";
import Routes from "@/Routes";
import { openCookieSettings } from "@/lib/consent";
import { StoreButtons } from "@/components/AppDownload";


// Contents of a footer menu item. The menu item is already the link (see MenuComponent), so this must not be a link too.
const ContactLink: React.FC<ContactLinkProps> = memo(({ ariaLabel, title, icon, text }) => (
  <span aria-label={ariaLabel} title={title} className="flex items-center gap-2 font-normal text-xs">
    {icon}
    <span className="text-xs text-slate-400 lowercase">{text}</span>
  </span>
));

ContactLink.displayName = 'ContactLink'

type Menu = {
  header: string;
  list: { label: string | ReactNode; url?: string }[];
};

const Footer: React.FC = () => {
  const site = useSiteConfig();
  // Contact details from the admin Control centre (Website → Contact details), minus links to hidden pages.
  const memoizedFooterListMenu = useMemo(
    () => footerListMenu(site.contact).map((m) => ({ ...m, list: m.list.filter((i) => !isHiddenHref(i.url, site.hiddenPages)) })),
    [site.contact, site.hiddenPages],
  );

  return (
    <footer className="bg-[#0A111F] ">
      <div className="w-full flex items-center justify-center p-6 md:p-2">
        <div className="w-full max-w-8xl py-10 flex md:flex-row flex-col gap-10 md:gap-2 items-start justify-between">
          <ContactInfo />

          <div className="grid grid-cols-1 sm:grid-cols-2 sm:gap-6 md:grid-cols-3 w-full gap-12 max-w-4xl">
            {memoizedFooterListMenu.map((menu, index) => (
              <MenuComponent key={index} menu={menu} />
            ))}
          </div>
        </div>
      </div>

      <div className="w-full ">
        <div className="w-full  border-t border-slate-600 max-w-8xl mx-auto flex gap-2 flex-col p-2 md:px-0 py-10 md:flex-row justify-between items-center">
          <p className="text-xs cursor-default text-slate-400">&copy; 2025 RentCreeb. All rights reserved.</p>

          <ul className="flex items-center gap-2 text-xs text-slate-400 font-medium capitalize">
            <li><Link href={Routes.privacy} className="hover:text-white">privacy policy</Link></li>
            <li><Link href={Routes.terms} className="hover:text-white">terms of service</Link></li>
            <li><Link href={`${Routes.privacy}#cookies-and-similar-technologies`} className="hover:text-white">cookie policy</Link></li>
            <li><button type="button" onClick={openCookieSettings} className="capitalize hover:text-white">cookie settings</button></li>
          </ul>
        </div>
      </div>

      <div className="w-full flex items-center justify-center pb-4">
        <img src="/footer-bottom.svg" alt="bottom" className="w-full" />
      </div>
    </footer>
    
  );
};

const DEFAULT_CONTACT = { email: "enquiry@rentcreeb.com", phone: "+234 816 920 8730", address: "123 Victoria Island, Lagos, Nigeria" };

const footerListMenu = (c: { email: string | null; phone: string | null; address: string | null }): Menu[] => {
  const email = c.email || DEFAULT_CONTACT.email, phone = c.phone || DEFAULT_CONTACT.phone, address = c.address || DEFAULT_CONTACT.address;
  return [
  {
    header: "about rentcreeb",
    list: [
      { label: "about us", url: Routes.aboutUs },
      { label: "how it works", url: `${Routes.home}#how-it-works` },
      { label: "our team", url: `${Routes.home}#our-team` },
      { label: "careers", url: Routes.careers },
      { label: "mobile app", url: Routes.mobileApp },
    ],
  },
  {
    header: "quick links",
    list: [
      { label: "list property", url: `${Routes.rent}?type=house` },
      { label: "Find agent", url: Routes.agents },
      { label: "Legal services", url: Routes.legal },
      { label: "book inspection", url: Routes.inspection },
    ],
  },
  {
    header: "help & support",
    list: [
      { label: <ContactLink
                ariaLabel="Our email"
                title="Our email"
                icon={<Mail className="size-4 text-slate-400" />}
                text={email}
              />, url: `mailto:${email}`},
      { label: <ContactLink
                ariaLabel="Our phone"
                title="Our phone"
                icon={<Phone className="size-4 text-slate-400" />}
                text={phone}
              />, url: `tel:${phone.replace(/[^\d+]/g, "")}` },
      { label: <ContactLink
                ariaLabel="Our address"
                title="Our address"
                icon={<MapPin className="size-4 text-slate-400" />}
                text={address}
              />, url: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`},
    ],
  }
  ];
};

// Social links: the admin Control centre's (Website → Social links) replace these defaults one by one.
const DEFAULT_SOCIALS: Partial<Record<"instagram" | "x" | "facebook" | "linkedin" | "tiktok" | "youtube", string>> = {
  facebook: "https://www.facebook.com/Rentcreeb",
  instagram: "https://www.instagram.com/therentcreeb/",
  linkedin: "https://www.linkedin.com/company/rentcreeb/",
};
const SOCIAL_ICONS = [
  ["facebook", Facebook, "Facebook"], ["x", Twitter, "X"], ["instagram", Instagram, "Instagram"], ["linkedin", Linkedin, "LinkedIn"], ["tiktok", Music2, "TikTok"], ["youtube", Youtube, "YouTube"],
] as const;

const SocialLinks: React.FC = () => {
  const { socials } = useSiteConfig();
  const links = { ...DEFAULT_SOCIALS, ...socials };
  return (
    <div className="flex items-center gap-4 pt-1">
      {SOCIAL_ICONS.filter(([k]) => links[k]).map(([k, Icon, label]) => (
        <a key={k} href={links[k]} target="_blank" rel="noopener noreferrer" aria-label={`RentCreeb on ${label}`}>
          <Icon className="text-muted-foreground hover:rotate-[360deg] hover:text-primary duration-500 ease-in-out size-[18px]" />
        </a>
      ))}
    </div>
  );
};

const ContactInfo: React.FC = memo(() => (
  <div className="flex flex-col items-start gap-6 max-w-sm w-full">
    <div className="flex flex-col gap-4 md:gap-3">
      <Logo isDark />
      <p className="text-xs text-slate-400">
       Rentcreeb connects landlords, tenants and skilled artisans through digital property management, reliable maintenance services and RentKeepa, our rental savings platform. We’re building a simpler, more transparent way to manage properties, maintain homes and prepare for rent.
      </p>
    </div>

    <div className="flex flex-col gap-2">
      <p className="text-xs font-medium text-slate-300">Get the RentCreeb app</p>
      <StoreButtons size="sm" />
    </div>

    <div className="space-y-3 text-sm">

      <SocialLinks />
    </div>
  </div>
  
));
ContactInfo.displayName = 'ContactInfo'

type ContactLinkProps = {
  ariaLabel: string;
  title: string;
  icon: ReactNode;
  text: string;
};



type MenuComponentProps = {
  menu: Menu;
};

const MenuComponent: React.FC<MenuComponentProps> = memo(({ menu }) => (
  <div className="w-full">
    <h4 className="scroll-m-20 cursor-default text-sm text-white capitalize font-semibold mb-4 tracking-tight">
      {menu.header}
    </h4>
    <ul className="flex flex-col items-start text-xs capitalize">
      {menu.list.map((item, index) => (
        <li key={index} className="w-full text-slate-400">
          <Link href={item.url || "#"} className="block w-full py-2 rounded-lg hover:bg-slate-900 hover:pl-2 duration-500 ease-in-out">{item.label}</Link>
        </li>
      ))}
    </ul>
  </div>
  
));

MenuComponent.displayName = 'MenuComponent'
type SocialIconProps = {
  icon: ReactNode;
};

const SocialIcon: React.FC<SocialIconProps> = memo(({ icon }) => (
  <span className="p-1 border rounded-full border-primary w-7 h-7 flex items-center justify-center hover:border-slate-300 group cursor-pointer duration-200">
    {icon}
  </span>
));

SocialIcon.displayName = 'SocialIcon'
Footer.displayName = 'Footer'
export default Footer;
