"use client";

import { useId, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Words } from "@/components/text/Words";

interface Term {
  id: string;
  term: string;
  termAr: string;
  definition: string;
}

interface Phrase {
  id: string;
  arabic: string;
  transliteration: string;
  translation: string;
  usage: string;
}

// Arabic search text is matched without its vowel marks, so "سلام" finds "سَلَام".
const HARAKAT = /[ً-ٰٟ]/g;
const normalize = (text: string) => text.toLocaleLowerCase().replace(HARAKAT, "");

export function GlossaryClient({ terms, phrases }: { terms: Term[]; phrases: Phrase[] }) {
  const t = useTranslations("glossary");
  const locale = useLocale();
  const searchId = useId();
  const [query, setQuery] = useState("");
  const q = normalize(query.trim());
  const matches = (...fields: string[]) => !q || fields.some((field) => normalize(field).includes(q));

  const shownTerms = terms.filter((term) => matches(term.term, term.termAr, term.definition));
  const shownPhrases = phrases.filter((p) =>
    matches(p.arabic, p.transliteration, p.translation, p.usage),
  );
  const latin = locale !== "ar";

  return (
    <>
      <div className="max-w-[41rem]">
        <label htmlFor={searchId}>{t("searchLabel")}</label>
        <input
          id={searchId}
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="field mt-2"
        />
      </div>

      <section className="mt-14" aria-labelledby="terms-heading">
        <h2 id="terms-heading" className="text-head">
          {t("termsHeading", { count: shownTerms.length })}
        </h2>
        {shownTerms.length === 0 && <p className="mt-5">{t("noTermsMatch")}</p>}
        <dl className="mt-7 space-y-7">
          {shownTerms.map((term) => (
            <div key={term.id} className="gap-x-10 md:grid md:grid-cols-[17rem_1fr]">
              <dt>
                <span className="font-semibold">{term.term}</span>
                {latin && (
                  <>
                    {" "}
                    <span lang="ar" dir="rtl" className="ml-2 text-[1.3em] leading-none text-soft">
                      {term.termAr}
                    </span>
                  </>
                )}
              </dt>
              <dd className="max-w-[41rem]">{term.definition}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="mt-20" aria-labelledby="phrases-heading">
        <h2 id="phrases-heading" className="text-head">
          {t("phrasesHeading", { count: shownPhrases.length })}
        </h2>
        {shownPhrases.length === 0 && <p className="mt-5">{t("noPhrasesMatch")}</p>}
        <ul className="mt-7 grid gap-x-16 gap-y-12 md:grid-cols-2">
          {shownPhrases.map((phrase) => (
            <li key={phrase.id}>
              <Words
                arabic={phrase.arabic}
                sounds={phrase.transliteration}
                means={phrase.translation}
              />
              <p className="mt-2 text-small text-soft">{phrase.usage}</p>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
