"use client";

import { useFormatter, useLocale, useTranslations } from "next-intl";
import { Wall } from "@/components/wall/Wall";
import { minutesUntil, PRAYER_KEYS } from "@/lib/prayer-times";
import type { Hour } from "@/lib/hours";
import type { AlAdhanTimings } from "@/types/api";

// The light at each prayer. Maghrib comes in when the sun has set, so its wall
// has no sun on it any more.
const LIGHT: Record<(typeof PRAYER_KEYS)[number], Hour> = {
  Fajr: "before-dawn",
  Dhuhr: "noon",
  Asr: "late",
  Maghrib: "dusk",
  Isha: "night",
};

interface PrayerDayProps {
  timings: AlAdhanTimings;
  next: string | null;
  now: Date;
  timeZone?: string;
}

// The wall through one day, with the five prayers on it.
export function PrayerDay({ timings, next, now, timeZone }: PrayerDayProps) {
  const t = useTranslations("prayers");
  const tTimes = useTranslations("prayerTimes");
  const format = useFormatter();
  const locale = useLocale();

  // AlAdhan writes "05:23" or, for some zones, "05:23 (EET)": a time of day with
  // no date, so it's formatted in UTC and no zone moves it.
  const clock = (value: string) => {
    const [hour, minute] = value.split(/[: ]/).map(Number);
    return format.dateTime(new Date(Date.UTC(2000, 0, 1, hour, minute)), { timeStyle: "short", timeZone: "UTC" });
  };
  const left = (value: string) => {
    const minutes = minutesUntil(value, now, timeZone);
    const unit = (amount: number, name: "hour" | "minute") =>
      new Intl.NumberFormat(locale, { style: "unit", unit: name, unitDisplay: "long" }).format(amount);
    const parts = [
      minutes >= 60 && unit(Math.floor(minutes / 60), "hour"),
      minutes % 60 > 0 && unit(minutes % 60, "minute"),
    ].filter((part): part is string => Boolean(part));
    return new Intl.ListFormat(locale, { type: "conjunction" }).format(parts);
  };

  const key = PRAYER_KEYS.find((prayer) => prayer === next);

  return (
    <div>
      {key && (
        <p className="mb-7 text-head">
          {tTimes("next", {
            prayer: t(key.toLowerCase()),
            time: clock(timings[key]),
            left: left(timings[key]),
          })}
        </p>
      )}
      <ol className="sm:grid sm:grid-cols-5">
        {PRAYER_KEYS.map((prayer) => (
          <li key={prayer} className="grid grid-cols-[8.75rem_1fr] items-center gap-x-4 sm:block">
            <span className="relative block min-h-22 self-stretch sm:h-72">
              <Wall
                hour={LIGHT[prayer]}
                frame="wide"
                sizes="400px"
                className={`absolute inset-0 size-full object-cover ${
                  prayer === "Fajr" || prayer === "Isha" ? "object-[100%_40%]" : "object-[4%_40%]"
                }`}
              />
            </span>
            <span className={`block py-2 sm:pe-3 sm:pt-4 ${prayer === key ? "font-semibold" : ""}`}>
              <span className="block">
                {t(prayer.toLowerCase())}
                {prayer === key && `, ${tTimes("nextPrayerLabel").toLocaleLowerCase(locale)}`}
              </span>
              <span className="block text-head">{clock(timings[prayer])}</span>
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}
