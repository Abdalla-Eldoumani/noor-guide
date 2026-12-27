"use client";

import { useId } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { useSettings } from "@/hooks/useSettings";
import { usePrayerTimes } from "@/hooks/usePrayerTimes";
import { PRAYER_METHODS } from "@/config/prayer-methods";
import { Place } from "@/components/tools/Place";
import { PrayerDay } from "@/components/tools/PrayerDay";
import type { GeoPosition } from "@/lib/geolocation";

export function PrayerTimesClient() {
  return <Place>{(location) => <Times location={location} />}</Place>;
}

// "DD-MM-YYYY" as AlAdhan writes it, read and shown in UTC so no zone moves it to another day.
function parseDay(value: string): Date {
  const [dd, mm, yyyy] = value.split("-").map(Number);
  return new Date(Date.UTC(yyyy, mm - 1, dd));
}

function Times({ location }: { location: GeoPosition }) {
  const t = useTranslations("prayerTimes");
  const tMethods = useTranslations("prayerMethods");
  const format = useFormatter();
  const methodId = useId();
  const { prayerMethod, setPrayerMethod } = useSettings();
  const { now, day, nextPrayer, loading, error } = usePrayerTimes(location.lat, location.lng, prayerMethod);
  const date = day && format.dateTime(parseDay(day.date), { dateStyle: "long", timeZone: "UTC" });

  return (
    <div className="space-y-12">
      {loading && <p role="status">{t("loading")}</p>}

      {error && !loading && (
        <div role="alert" className="max-w-[41rem]">
          <p className="font-semibold">{t(error === "network" ? "errorNetwork" : "errorService")}</p>
          <p>{t("errorRetry")}</p>
        </div>
      )}

      {day && !loading && !error && (
        <section className="space-y-6">
          <PrayerDay
            timings={day.timings}
            next={day.stale ? null : nextPrayer}
            now={now}
            timeZone={day.timezone}
          />
          <div className="max-w-[41rem] space-y-3">
            <p>
              {day.stale ? t("staleNote", { date: date ?? "" }) : `${date}.`}{" "}
              {day.timezone &&
                t.rich("timezoneNote", {
                  timezone: day.timezone,
                  zone: (chunks) => (
                    <span dir="ltr" lang="en">
                      {chunks}
                    </span>
                  ),
                })}
            </p>
            <p>{t("footerNote")}</p>
          </div>
        </section>
      )}

      <div className="max-w-[41rem]">
        <label htmlFor={methodId}>{t("calculationMethod")}</label>
        <select
          id={methodId}
          value={prayerMethod}
          onChange={(e) => setPrayerMethod(Number(e.target.value))}
          className="field mt-2 truncate"
        >
          {PRAYER_METHODS.map((method) => (
            <option key={method.id} value={method.id}>
              {tMethods(method.key)}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
