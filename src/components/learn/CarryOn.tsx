"use client";

import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useProgress } from "@/hooks/useProgress";
import { Finished } from "@/components/learn/Finished";
import type { ModuleSummary } from "@/lib/content";

// Shown once the reader has opened a part: where they are, and the way on.
export function CarryOn({ rows }: { rows: ModuleSummary[] }) {
  const t = useTranslations("learn");
  const { progress } = useProgress();
  if (!progress.startedAt) return null;

  const open = (row: ModuleSummary) => row.lessons.some((id) => !progress.completedLessons.includes(id));
  const next = rows.find((row) => row.id === progress.currentLesson && open(row)) ?? rows.find(open);

  return (
    <div className="mb-12 space-y-5">
      {progress.completedLessons.length > 0 && <Finished rows={rows} />}
      {next && (
        <p>
          <Link href={`/learn/${next.id}`} className="button">
            {t("carryOn", { title: next.title })}
          </Link>
        </p>
      )}
    </div>
  );
}
