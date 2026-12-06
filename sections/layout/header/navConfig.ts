import Routes from "@/Routes";

export const navConfig = [
  {
    title: "Home",
    href: Routes.home,
  },
   {
    title: "About Us",
    href: Routes.aboutUs,
  },
  {
    title: "Listings",
    menu: {
      buy: { label: "For Sale", href: Routes.buy },
      rent: { label: "For Rent", href: Routes.rent },
      shortLet: { label: "Short Let", href: Routes.shortLet },
      coTenancy: { label: "Co-Tenancy", href: "/co-tenancy" },
      land: { label: "Land", href: Routes.land },
    },
  },
  {
    title: "Shortlets",
    href: Routes.shortLet,
  },
  {
    title: "Services",
    href: Routes.services,
  },
  {
    title: "RentKeepa",
    href: Routes.rentkeepa,
  },
  {
    title: "Agents",
    href: Routes.agents,
  },
  {
    title: "Artisans",
    href: "/artisans",
  },
  // {
  //   title: "Neighborhoods",
  //   href: Routes.neighborhoods,
  // },
  // {
  //   title: "Agents",
  //   href: Routes.agents,
  // },
  // {
  //   title: "Mortgage",
  //   menu: {
  //     mortgage: { label: "Mortgage Overview", href: Routes.mortgage },
  //     calculator: { label: "Mortgage Calculator", href: Routes.calculator },
  //   },
  // },
  // {
  //   title: "Resources",
  //   menu: {
  //     blog: { label: "Blog", href: Routes.blog },
  //     faq: { label: "FAQ", href: Routes.faq },
  //     // careers: { label: "Careers", href: Routes.careers },
  //     services: { label: "Services", href: Routes.services },
  //   },
  // },
 
  {
    title: "Contact",
    href: Routes.contact,
  },
];
