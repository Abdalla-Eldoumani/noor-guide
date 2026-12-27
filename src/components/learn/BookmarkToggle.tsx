"use client";

import { useTranslations } from "next-intl";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import { STORAGE_KEYS } from "@/lib/storage";

const NONE: string[] = [];

export function BookmarkToggle({ id }: { id: string }) {
  const t = useTranslations("duas");
  const [saved, setSaved] = useLocalStorage<string[]>(STORAGE_KEYS.bookmarks, NONE);
  const on = saved.includes(id);

  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={() => setSaved((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))}
      className="action text-small"
    >
      {on ? t("bookmarkRemove") : t("bookmarkAdd")}
    </button>
  );
}
