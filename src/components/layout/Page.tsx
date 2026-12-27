import type { ReactNode } from "react";
import { Crumbs } from "@/components/seo/Crumbs";
import type { Hour } from "@/lib/hours";

interface PageProps {
  // The hour the page takes its colours from.
  hour: Hour;
  wide?: boolean;
  crumbs: { label: string; href?: string }[];
  title: string;
  intro: string;
  children: ReactNode;
}

// Every page that isn't a lesson or the wall itself.
export function Page({ hour, wide, crumbs, title, intro, children }: PageProps) {
  return (
    <div data-hour={hour} data-measure={wide ? "wide" : undefined} className="frame pt-8 lg:pt-16">
      <Crumbs items={crumbs} />
      <h1 className="text-title">{title}</h1>
      <p className="mt-4 max-w-[41rem]">{intro}</p>
      <div className="mt-10 lg:mt-14">{children}</div>
    </div>
  );
}
