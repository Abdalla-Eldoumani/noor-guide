import { useLocale } from "next-intl";
import { pickLocalized } from "@/lib/content-i18n";
import { LessonContent } from "@/components/learn/LessonContent";
import { RulingList } from "@/components/learn/RulingList";
import { awaitingReview, type ModuleNav } from "@/lib/content";
import type { SectionedModule } from "@/types/content";

// Taharah, prayer in practice and janazah are each an introduction plus
// numbered sections, so they share one renderer.
export function SectionedLesson({ data, nav }: { data: SectionedModule; nav: ModuleNav }) {
  const locale = useLocale();
  const sections = data.sections.map((section) => ({
    id: section.id,
    title: pickLocalized<string>(section, "heading", locale) ?? section.heading,
    items: section.items,
  }));

  return (
    <LessonContent
      nav={nav}
      title={pickLocalized<string>(data, "title", locale) ?? data.title_en}
      titleAr={locale === "ar" ? undefined : data.title_ar}
      schoolsNote
      unreviewed={awaitingReview(...sections.map((section) => section.items))}
      contents={sections.map(({ id, title }) => ({ id, title }))}
    >
      <p className="text-body text-ink">
        {pickLocalized<string>(data.introduction, "content", locale) ?? data.introduction.content_en}
      </p>

      {sections.map((section) => (
        <RulingList key={section.id} id={section.id} heading={section.title} items={section.items} />
      ))}
    </LessonContent>
  );
}
