"use client";

import { useEffect } from "react";
import { useTranslations } from "next-intl";
import { useProgress } from "@/hooks/useProgress";

// Remembers that the reader opened this part, and lets them say it's finished.
export function PartProgress({ moduleId, lessonIds }: { moduleId: string; lessonIds: string[] }) {
  const t = useTranslations("lesson");
  const { progress, visit, completeLessons } = useProgress();

  useEffect(() => {
    visit(moduleId);
  }, [moduleId, visit]);

  const done = lessonIds.every((id) => progress.completedLessons.includes(id));

  return (
    <div role="status">
      {done ? (
        <p className="flex min-h-12 items-center font-semibold">{t("alreadyComplete")}</p>
      ) : (
        <button type="button" onClick={() => completeLessons(lessonIds)} className="button">
          {t("markComplete")}
        </button>
      )}
    </div>
  );
}
