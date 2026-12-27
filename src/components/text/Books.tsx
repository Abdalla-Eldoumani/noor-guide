import { useLocale, useTranslations } from "next-intl";
import { localizedSources } from "@/lib/content";
import type { WorkSource } from "@/types/content";

// The pages of the scholars' books behind a ruling, in small type but always
// there. Pages of one book share a line.
export function Books({ sources }: { sources: WorkSource[] }) {
  const t = useTranslations("sources");
  const comma = useTranslations("common")("comma");
  const books = new Map<string, WorkSource[]>();
  for (const source of localizedSources(sources, useLocale())) {
    const name = `${source.scholar}${comma}${source.work}`;
    books.set(name, [...(books.get(name) ?? []), source]);
  }

  return (
    <ul>
      {Array.from(books, ([name, pages]) => (
        <li key={name}>
          {name}
          {pages.map(({ ref, url }) => {
            const [page, volume] = ref.split("/").reverse();
            const place = volume ? t("volumePage", { volume, page }) : t("page", { page });
            return (
              <span key={url}>
                {comma}
                <a href={url} hrefLang="ar" aria-label={`${name}${comma}${place}`} className="whitespace-nowrap">
                  {place}
                </a>
              </span>
            );
          })}
        </li>
      ))}
    </ul>
  );
}
