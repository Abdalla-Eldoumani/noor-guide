import {
  getSalahData,
  getSalahSteps,
  getWuduData,
  getWuduSteps,
} from "@/lib/content";
import { pickLocalized } from "@/lib/content-i18n";
import { drawnVerses } from "@/lib/mushaf";
import { figureOf, type FigureName } from "@/components/figures/names";
import type { ContentSource, Provenance, SalahSection, WorkSource } from "@/types/content";

export interface StepWords {
  during?: "rising" | "standing";
  arabic: string;
  // Set for the Qur'an, as the mushaf's font spells it.
  drawn?: string;
  sounds: string;
  means: string;
  provenance?: Provenance;
}

export interface Step {
  // Where a link lands on the page.
  id: string;
  // Its name in the content.
  content: string;
  title: string;
  instruction?: string;
  when?: string;
  times?: number;
  figure?: FigureName;
  words: StepWords[];
  // Said straight after the words, before anything else is read.
  after?: string;
  note?: string;
  // Verses and hadith, in the order the step needs them.
  references: string[];
  sources?: WorkSource[];
  // Where a reader can start another rakah, and the step that it starts at.
  again?: string;
  // Whether going on from there instead means getting up too, with a takbir.
  sitsUp?: boolean;
}

interface Said {
  arabic: string;
  transliteration: string;
  translation: string;
  translation_provenance?: Provenance;
}

const FATIHA = { step: "salah-step-5", reference: "Quran 1:1-7" };

function said(words: Said | undefined, locale: string, extra: Partial<StepWords> = {}): StepWords[] {
  if (!words) return [];
  return [
    {
      arabic: words.arabic,
      sounds: words.transliteration,
      means: pickLocalized(words, "translation", locale) ?? words.translation,
      provenance: words.translation_provenance,
      ...extra,
    },
  ];
}

const references = (...sources: (ContentSource | undefined)[]): string[] =>
  sources.flatMap((source) => source?.reference ?? []);

export function wuduSteps(locale: string): Step[] {
  return getWuduSteps().map((step, index) => ({
    id: `step-${index + 1}`,
    content: step.id,
    title: pickLocalized(step, "title", locale) ?? step.title_en,
    instruction: pickLocalized(step, "instruction", locale) ?? step.instruction_en,
    // Three times is in the instruction itself, and saying it twice reads as nine.
    times: step.repetitions === 1 ? 1 : undefined,
    words: said(step.content, locale),
    note: pickLocalized(step, "notes", locale),
    references: references(step.source),
  }));
}

export function wuduDua(locale: string, title: string): Step[] {
  const { dua_after_wudu: dua } = getWuduData();
  if (!dua.verified) return [];
  return [{ id: "dua", content: "dua", title, words: said(dua, locale), references: references(dua.source) }];
}

export function rakahSteps(locale: string): Step[] {
  return getSalahSteps().map((step, index) => ({
    id: `step-${index + 1}`,
    content: step.id,
    title: pickLocalized(step, "title", locale) ?? step.title_en,
    instruction: pickLocalized(step, "instruction", locale) ?? step.instruction_en,
    figure: figureOf(step.id),
    words: [
      ...said(
        step.recitation,
        locale,
        step.id === FATIHA.step ? { drawn: drawnVerses(FATIHA.reference) } : undefined
      ),
      ...said(step.recitation_rising, locale, { during: "rising" }),
      ...said(step.recitation_standing, locale, { during: "standing" }),
    ],
    after: pickLocalized(step, "after_fatiha", locale) ?? pickLocalized(step, "before_next_rakah", locale),
    note: pickLocalized(step, "notes", locale),
    references: references(step.source, step.takbir_source),
    sources: step.sources,
  }));
}

// What's said sitting: the tashahhud, the salawat and the tasleem.
export function sittingSteps(locale: string): Step[] {
  const data = getSalahData();
  const sections: [string, SalahSection][] = [
    ["tashahhud", data.tashahhud],
    ["salawat", data.salawat_ibrahimiyyah],
    ["tasleem", data.tasleem],
  ];
  return sections
    .filter(([, section]) => section.verified)
    .map(([id, section]) => ({
      id,
      content: id,
      title: pickLocalized(section, "title", locale) ?? section.title_en,
      instruction: pickLocalized(section, "instruction", locale),
      when: pickLocalized(section, "when", locale),
      figure: figureOf(id),
      words: said(section.recitation, locale),
      after: pickLocalized(section, "before_next_rakah", locale),
      note: pickLocalized(section, "finger_note", locale),
      references: references(section.source, section.takbir_source),
      sources: section.sources,
    }));
}

// The lesson says that the intention, the opening takbir and the opening
// supplication are for the first rakah only, so the next one starts after them.
// It can start after the second prostration, or after the tashahhud.
export function prayerSteps(locale: string): Step[] {
  const choice: Record<string, Partial<Step>> = {
    "salah-step-11": { again: FATIHA.step, sitsUp: true },
    tashahhud: { again: FATIHA.step },
  };
  return [...rakahSteps(locale), ...sittingSteps(locale)].map((step) => ({ ...step, ...choice[step.content] }));
}
