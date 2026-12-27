"use client";

import { useTranslations } from "next-intl";
import { Place } from "@/components/tools/Place";
import { QiblaNeedle } from "@/components/tools/QiblaNeedle";
import { getQiblaDirection } from "@/lib/qibla";

export function QiblaClient() {
  const t = useTranslations("qibla");

  return (
    <>
      <Place>
        {({ lat, lng }) => (
          <>
            <QiblaNeedle bearing={getQiblaDirection(lat, lng)} />
            <p className="mt-3">{t("trueNorthNote")}</p>
          </>
        )}
      </Place>
      <section className="mt-20">
        <h2 className="text-head">{t("aboutHeading")}</h2>
        <p className="mt-4">{t("aboutBody")}</p>
      </section>
    </>
  );
}
