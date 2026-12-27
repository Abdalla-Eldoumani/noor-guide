"use client";

import { useTranslations } from "next-intl";
import { Place } from "@/components/tools/Place";

const TIPS = ["tip1", "tip2", "tip3", "tip4"] as const;

export function MasjidFinderClient() {
  const t = useTranslations("masjidFinder");

  return (
    <>
      <Place>
        {({ lat, lng }) => (
          <ul className="space-y-8">
            {[
              { key: "google", href: `https://www.google.com/maps/search/mosque+near+${lat},${lng}` },
              { key: "osm", href: `https://www.openstreetmap.org/search?query=mosque+near+${lat}%2C${lng}` },
            ].map(({ key, href }) => (
              <li key={key}>
                <a
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-block py-1 text-head font-semibold"
                >
                  {t(`${key}SearchTitle`)}
                </a>
                <p className="mt-1">{t(`${key}SearchBody`)}</p>
              </li>
            ))}
          </ul>
        )}
      </Place>

      <section className="mt-20">
        <h2 className="text-head">{t("tipsHeading")}</h2>
        <ul className="mt-6 list-disc space-y-3 ps-6">
          {TIPS.map((key) => (
            <li key={key}>{t(key)}</li>
          ))}
        </ul>
      </section>
    </>
  );
}
