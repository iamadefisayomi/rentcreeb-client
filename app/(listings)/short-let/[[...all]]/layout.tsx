import type { ReactNode } from "react";
import ListingsLayout from "../../ListingsLayout";
import { landingIntro, resolveLanding } from "../../landing";

type Props = { children: ReactNode; params: Promise<{ all?: string[] }> };

export default async function Layout({ children, params }: Props) {
  const l = await resolveLanding("short-let", (await params).all);
  const root = !(await params).all?.length;
  return <ListingsLayout heading={root ? undefined : l.heading} intro={root ? undefined : await landingIntro(l)} crumbs={l.crumbs}>{children}</ListingsLayout>;
}
