"use client";

import { useTranslations } from "next-intl";
import { useProgress } from "@/hooks/useProgress";
import type { ModuleSummary } from "@/lib/content";

// How many parts are finished, said in a sentence.
export function Finished({ rows }: { rows: ModuleSummary[] }) {
  const t = useTranslations("path");
  const { progress } = useProgress();
  const done = rows.filter((row) => row.lessons.every((id) => progress.completedLessons.includes(id))).length;

  if (done === 0) return <p>{t("noneFinished")}</p>;
  if (done === rows.length) return <p>{t("allFinished")}</p>;
  return <p>{t("finished", { done, total: rows.length })}</p>;
}
