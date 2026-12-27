"use client";

import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useProgress } from "@/hooks/useProgress";
import { Wall } from "@/components/wall/Wall";
import { hourOfPart } from "@/lib/hours";
import type { ModuleSummary } from "@/lib/content";

// The nine parts as one day. The pictures touch, so looking down the list you
// see the light cross the wall. It falls on the right before noon and on the
// left after, and a narrow screen crops the side without it. With `lit`, a part
// the reader hasn't finished shows the wall in the dark.
export function DayList({ rows, lit = false }: { rows: ModuleSummary[]; lit?: boolean }) {
  const t = useTranslations("path");
  const locale = useLocale();
  const { progress } = useProgress();

  return (
    <ol>
      {rows.map((row) => {
        const done = row.lessons.every((id) => progress.completedLessons.includes(id));
        const here = !done && progress.currentLesson === row.id;
        return (
          <li key={row.id}>
            <Link
              href={`/learn/${row.id}`}
              className="group grid grid-cols-[8.75rem_1fr] items-center gap-x-4 no-underline sm:grid-cols-[13rem_1fr] sm:gap-x-8 lg:grid-cols-[22rem_1fr_auto] lg:gap-x-12"
            >
              <span className="relative min-h-22 self-stretch sm:min-h-32 lg:min-h-44">
                <Wall
                  hour={lit && !done ? "lamp-off" : hourOfPart(row.number)}
                  frame="wide"
                  sizes="(min-width: 64rem) 22rem, (min-width: 40rem) 13rem, 8.75rem"
                  className={`absolute inset-0 size-full object-cover ${row.number < 4 ? "object-[100%_38%]" : "object-[0%_38%]"}`}
                />
              </span>
              <span className="py-2">
                <span className="block font-semibold leading-snug underline decoration-transparent decoration-2 underline-offset-4 group-hover:decoration-current sm:text-head">
                  {row.title}
                </span>
                <span className="mt-1 block text-small text-soft">
                  {done ? t("statusDone") : here ? t("statusCurrent") : t("minutes", { minutes: row.minutes })}
                </span>
              </span>
              {locale !== "ar" && (
                <span lang="ar" dir="rtl" className="hidden text-[1.75rem] text-soft lg:block">
                  {row.titleAr}
                </span>
              )}
            </Link>
          </li>
        );
      })}
    </ol>
  );
}
