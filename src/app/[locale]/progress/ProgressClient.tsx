"use client";

import { useState } from "react";
import { useFormatter, useNow, useTranslations } from "next-intl";
import { useProgress } from "@/hooks/useProgress";
import { currentStreak } from "@/lib/progress";
import { DayList } from "@/components/learn/DayList";
import { Finished } from "@/components/learn/Finished";
import type { ModuleSummary } from "@/lib/content";

export function ProgressClient({ rows }: { rows: ModuleSummary[] }) {
  const t = useTranslations("progress");
  const format = useFormatter();
  const { progress, reset } = useProgress();
  const streak = currentStreak(progress, useNow());
  const [asking, setAsking] = useState(false);

  // Without its own zone the date would be read in the zone the site was built in.
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const since =
    progress.startedAt && format.dateTime(new Date(progress.startedAt), { dateStyle: "long", timeZone });

  return (
    <>
      <div className="max-w-[41rem] space-y-2">
        <Finished rows={rows} />
        {since && (
          <p>
            {t("since", { date: since })} {streak > 1 && t("streak", { count: streak })}
          </p>
        )}
      </div>

      <section className="mt-12" aria-labelledby="parts-heading">
        <h2 id="parts-heading" className="sr-only">
          {t("moduleProgressHeading")}
        </h2>
        <DayList rows={rows} lit />
      </section>

      {since && (
        <section className="mt-14 max-w-[41rem]">
          {asking ? (
            <div role="alertdialog" aria-labelledby="reset-question" className="space-y-5">
              <p id="reset-question">{t("resetConfirmBody")}</p>
              <div className="flex flex-wrap items-center gap-x-8 gap-y-3">
                <button
                  type="button"
                  onClick={() => {
                    reset();
                    setAsking(false);
                  }}
                  className="button"
                >
                  {t("resetConfirmYes")}
                </button>
                <button type="button" autoFocus onClick={() => setAsking(false)} className="action">
                  {t("resetCancel")}
                </button>
              </div>
            </div>
          ) : (
            <button type="button" onClick={() => setAsking(true)} className="action">
              {t("resetButton")}
            </button>
          )}
        </section>
      )}
    </>
  );
}
