"use client";

import { useLocale, useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { routing, type Locale } from "@/i18n/routing";

const NAV = [
  { href: "/learn", key: "learn" },
  { href: "/tools", key: "tools" },
  { href: "/progress", key: "progress" },
] as const;

const LANGUAGES: Record<Locale, string> = {
  en: "English",
  ar: "العربية",
  fr: "Français",
};

export default function Header() {
  const t = useTranslations("nav");
  const tSite = useTranslations("site");
  const tCommon = useTranslations("common");
  const tLandmarks = useTranslations("landmarks");
  const locale = useLocale();
  const pathname = usePathname();

  return (
    <header className="site-head">
      <div className="frame flex flex-wrap items-baseline gap-x-6 gap-y-1 py-4 text-small lg:gap-x-8 lg:py-6">
        <Link href="/" className="py-2 text-body font-semibold no-underline">
          {tSite("name")}
        </Link>
        <nav aria-label={tLandmarks("mainNav")} className="site-nav order-1 basis-full sm:order-none sm:basis-auto">
          <ul className="flex flex-wrap gap-x-6 lg:gap-x-8">
            {NAV.map(({ href, key }) => {
              const here = pathname === href || pathname.startsWith(`${href}/`);
              return (
                <li key={key}>
                  <Link
                    href={href}
                    aria-current={here ? "page" : undefined}
                    className={`inline-block py-2 ${here ? "" : "no-underline"}`}
                  >
                    {t(key)}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
        <nav aria-label={tCommon("language")} className="ms-auto">
          <ul className="flex gap-x-5">
            {routing.locales
              .filter((other) => other !== locale)
              .map((other) => (
                <li key={other}>
                  {/* One Arabic word isn't worth fetching a font for. */}
                  <Link
                    href={pathname}
                    locale={other}
                    lang={other}
                    className={`inline-block py-2 no-underline ${other === "ar" ? "font-[system-ui]" : ""}`}
                  >
                    {LANGUAGES[other]}
                  </Link>
                </li>
              ))}
          </ul>
        </nav>
      </div>
    </header>
  );
}
