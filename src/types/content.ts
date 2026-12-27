// Types for the content JSON. Locale siblings (`_ar`, `_fr`) are read by
// `pickLocalized`, so only the fields the code names directly are listed.

// Where an English rendering came from: a published Qur'an edition fetched
// from an API, the English shown on sunnah.com for a hadith, or the project's
// own translation.
export type Provenance = "fetched" | "sunnah" | "project";

// A page of a scholar's book. `ref` is volume/page, or the page alone for a work
// in one volume. `url` is that page on shamela.ws. The names are the English
// ones; `localizedSources` gives the reader's.
export interface WorkSource {
  scholar: string;
  work: string;
  ref: string;
  url: string;
}

export interface QuranReference {
  reference: string;
  arabic: string;
  transliteration?: string;
  translation: string;
  translation_provenance?: Provenance;
}

export interface HadithSource {
  type: "hadith";
  reference: string;
  text_en?: string;
  text_ar?: string;
  grade: "sahih" | "hasan sahih" | "hasan" | "n/a";
  // Required outside al-Bukhari and Muslim: who gave the grade.
  graded_by?: string;
  translation_provenance?: Provenance;
}

export interface QuranSource {
  type: "quran";
  reference: string;
  grade?: string;
}

export interface ContentSource {
  type: "quran" | "hadith" | "scholarly_consensus";
  reference: string;
  text_en?: string;
  text_ar?: string;
  grade?: "sahih" | "hasan sahih" | "hasan" | "n/a";
  graded_by?: string;
  translation_provenance?: Provenance;
}

// Aqeedah (Six Pillars of Iman)
export interface AqeedahPillar {
  id: string;
  order: number;
  title_en: string;
  title_ar: string;
  description_en: string;
  description_ar?: string;
  key_points: string[];
  key_points_ar?: string[];
  quran_references: QuranReference[];
  hadith_reference?: {
    text_en: string;
    text_ar?: string;
    reference: string;
    grade: string;
    translation_provenance?: Provenance;
  };
  sources?: WorkSource[];
  verified: boolean;
}

export interface AqeedahData {
  module_id: string;
  title_en: string;
  title_ar: string;
  introduction: {
    content_en: string;
    content_ar?: string;
    source: HadithSource & { text_en: string };
  };
  pillars: AqeedahPillar[];
}

// Five Pillars of Islam
export interface IslamPillar {
  id: string;
  order: number;
  title_en: string;
  title_ar: string;
  description_en: string;
  description_ar?: string;
  content?: {
    arabic: string;
    transliteration: string;
    translation: string;
    translation_ar?: string;
    translation_provenance?: Provenance;
  };
  link_to_module?: string;
  notes?: string;
  notes_ar?: string;
  quran_reference?: QuranReference;
  source?: ContentSource;
  sources?: WorkSource[];
  verified: boolean;
}

export interface PillarsData {
  module_id: string;
  title_en: string;
  title_ar: string;
  introduction: {
    content_en: string;
    content_ar?: string;
    source: HadithSource & { text_en: string };
  };
  pillars: IslamPillar[];
}

// Wudu Steps
export interface WuduStep {
  id: string;
  order: number;
  title_en: string;
  title_ar: string;
  instruction_en: string;
  instruction_ar?: string;
  repetitions?: number;
  notes?: string;
  notes_ar?: string;
  content?: {
    arabic: string;
    transliteration: string;
    translation: string;
    translation_ar?: string;
    translation_provenance?: Provenance;
  };
  source?: ContentSource;
  verified: boolean;
}

// One ruling. `sources` are the pages it was compared with, and
// `compared_with_books` is the date that was done. No scholar has signed any of
// them off, and the lessons say so.
export interface RulingItem {
  id: string;
  description: string;
  description_ar?: string;
  description_fr?: string;
  source?: string;
  note?: string;
  note_ar?: string;
  note_fr?: string;
  sources: WorkSource[];
  verified: boolean;
  compared_with_books: string;
}

export interface WuduBreaker {
  id: string;
  description: string;
  description_ar?: string;
  source?: string;
  notes?: string;
  notes_ar?: string;
  sources?: WorkSource[];
  verified: boolean;
}

export interface WuduData {
  module_id: string;
  title_en: string;
  title_ar: string;
  introduction: {
    content_en: string;
    content_ar?: string;
    source: HadithSource & { text_en: string };
  };
  prerequisites: string[];
  prerequisites_ar?: string[];
  steps: WuduStep[];
  dua_after_wudu: {
    arabic: string;
    transliteration: string;
    translation: string;
    translation_ar?: string;
    translation_provenance?: Provenance;
    source: ContentSource;
    verified: boolean;
  };
  what_breaks_wudu: WuduBreaker[];
  obligations: RulingItem[];
  obligations_heading: string;
  obligations_heading_ar?: string;
  obligations_heading_fr?: string;
  sunan: RulingItem[];
  sunan_heading: string;
  sunan_heading_ar?: string;
  sunan_heading_fr?: string;
  madhab_note: string;
  madhab_note_ar?: string;
  madhab_note_fr?: string;
}

// Salah Steps
export interface Recitation {
  arabic: string;
  transliteration: string;
  translation: string;
  translation_ar?: string;
  translation_provenance?: Provenance;
}

export interface SalahStep {
  id: string;
  order: number;
  title_en: string;
  title_ar: string;
  position: string;
  instruction_en: string;
  instruction_ar?: string;
  recitation?: Recitation;
  recitation_rising?: Recitation;
  recitation_standing?: Recitation;
  after_fatiha?: string;
  after_fatiha_ar?: string;
  before_next_rakah?: string;
  before_next_rakah_ar?: string;
  notes?: string;
  notes_ar?: string;
  source?: ContentSource;
  // For the takbir on getting up from it, which another hadith gives.
  takbir_source?: ContentSource;
  sources?: WorkSource[];
  verified: boolean;
}

export interface FivePrayer {
  name_en: string;
  name_ar: string;
  time: string;
  time_ar?: string;
  fardh_rakaat: number;
  sunnah_before: number;
  sunnah_after: number;
}

export interface SalahSection {
  title_en: string;
  title_ar: string;
  when?: string;
  when_ar?: string;
  instruction_en?: string;
  instruction_ar?: string;
  recitation: Recitation;
  before_next_rakah?: string;
  before_next_rakah_ar?: string;
  source: ContentSource;
  takbir_source?: ContentSource;
  finger_note?: string;
  finger_note_ar?: string;
  sources?: WorkSource[];
  verified: boolean;
}

export interface SalahData {
  module_id: string;
  title_en: string;
  title_ar: string;
  introduction: {
    content_en: string;
    content_ar?: string;
    source: HadithSource & { text_en: string };
  };
  prerequisites: string[];
  prerequisites_ar?: string[];
  five_prayers: FivePrayer[];
  steps_of_one_rakah: SalahStep[];
  tashahhud: SalahSection;
  salawat_ibrahimiyyah: SalahSection;
  tasleem: SalahSection;
  shurut: RulingItem[];
  shurut_heading: string;
  shurut_heading_ar?: string;
  shurut_heading_fr?: string;
  arkan: RulingItem[];
  arkan_heading: string;
  arkan_heading_ar?: string;
  arkan_heading_fr?: string;
  wajibat: RulingItem[];
  wajibat_heading: string;
  wajibat_heading_ar?: string;
  wajibat_heading_fr?: string;
  sunan: RulingItem[];
  sunan_heading: string;
  sunan_heading_ar?: string;
  sunan_heading_fr?: string;
  sujud_as_sahw: RulingItem[];
  sujud_as_sahw_heading: string;
  sujud_as_sahw_heading_ar?: string;
  sujud_as_sahw_heading_fr?: string;
  nullifiers: RulingItem[];
  nullifiers_heading: string;
  nullifiers_heading_ar?: string;
  nullifiers_heading_fr?: string;
  madhab_note: string;
  madhab_note_ar?: string;
  madhab_note_fr?: string;
}

// Surahs
export interface Verse {
  verse: number;
  arabic: string;
  transliteration: string;
  translation: string;
  translation_ar?: string;
}

export interface Surah {
  id: string;
  number: number;
  title_en: string;
  title_ar: string;
  priority: string;
  priority_ar?: string;
  verses: Verse[];
  verified: boolean;
}

export interface SurahsData {
  module_id: string;
  title_en: string;
  title_ar: string;
  introduction: {
    content_en: string;
    content_ar?: string;
  };
  surahs: Surah[];
  translation_sources: Record<string, string>;
}

// Duas
export interface Dua {
  id: string;
  arabic: string;
  transliteration: string;
  translation: string;
  translation_ar?: string;
  context?: string;
  context_ar?: string;
  notes?: string;
  notes_ar?: string;
  source: {
    reference: string;
    grade: string;
    graded_by?: string;
  };
  translation_provenance?: Provenance;
  verified: boolean;
}

export interface DuaCategory {
  id: string;
  title_en: string;
  title_ar?: string;
  duas: Dua[];
}

export interface DuasData {
  module_id: string;
  title_en: string;
  title_ar: string;
  introduction: {
    content_en: string;
    content_ar?: string;
  };
  categories: DuaCategory[];
}

// Glossary
export interface GlossaryTerm {
  id: string;
  term_en: string;
  term_ar: string;
  definition: string;
  definition_ar?: string;
  verified: boolean;
}

export interface GlossaryData {
  module_id: string;
  terms: GlossaryTerm[];
}

// Arabic Phrases
export interface ArabicPhrase {
  id: string;
  phrase_ar: string;
  transliteration: string;
  translation: string;
  translation_ar?: string;
  usage: string;
  usage_ar?: string;
  translation_provenance?: Provenance;
  verified: boolean;
}

export interface ArabicPhrasesData {
  module_id: string;
  title_en: string;
  title_ar?: string;
  phrases: ArabicPhrase[];
}

// Learning Path
export interface LearningModule {
  id: string;
  order: number;
  title_en: string;
  title_ar: string;
  description_en: string;
  description_ar?: string;
  icon: string;
  estimatedMinutes: number;
  lessons: string[];
}

export interface LearningPathData {
  version: string;
  description: string;
  modules: LearningModule[];
}

// localStorage schemas
export interface NoorSettings {
  prayerMethod: number;
  // Rounded to two decimals before it is stored or sent anywhere.
  location: { lat: number; lng: number } | null;
}

export interface NoorProgress {
  completedLessons: string[];
  // The module the reader last opened.
  currentLesson: string | null;
  startedAt: string;
  lastActiveAt: string;
  streakDays: number;
}

// A module built from an introduction plus a list of sections. Shared by the
// modules added after the original six, all of which render through
// `SectionedLesson`.
export interface LessonSection {
  id: string;
  heading: string;
  heading_ar?: string;
  heading_fr?: string;
  items: RulingItem[];
}

export interface SectionedModule {
  module_id: string;
  title_en: string;
  title_ar: string;
  title_fr: string;
  introduction: {
    content_en: string;
    content_ar?: string;
    content_fr?: string;
  };
  sections: LessonSection[];
}
