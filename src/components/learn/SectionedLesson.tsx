import { useLocale } from "next-intl";
import { Lesson } from "@/components/learn/Lesson";
import { RulingList } from "@/components/learn/RulingList";
import { awaitingReview, type ModuleNav } from "@/lib/content";
import { pickLocalized } from "@/lib/content-i18n";
import type { SectionedModule } from "@/types/content";

// Purity beyond wudu, prayer in practice and the funeral lesson are each an
// introduction plus sections of rulings, so they share one renderer.
export function SectionedLesson({ data, nav }: { data: SectionedModule; nav: ModuleNav }) {
  const locale = useLocale();
  const sections = data.sections.map((section) => ({
    id: section.id,
    title: pickLocalized(section, "heading", locale) ?? section.heading,
    items: section.items,
  }));

  return (
    <Lesson
      nav={nav}
      title={pickLocalized(data, "title", locale) ?? data.title_en}
      titleAr={data.title_ar}
      schoolsNote
      unreviewed={awaitingReview(...sections.map((section) => section.items))}
      contents={sections.map(({ id, title }) => ({ id, title }))}
    >
      <p>{pickLocalized(data.introduction, "content", locale)}</p>

      {sections.map(({ id, title, items }) => (
        <RulingList key={id} id={id} heading={title} items={items} ordered={id === "ghusl-how"} />
      ))}
    </Lesson>
  );
}
