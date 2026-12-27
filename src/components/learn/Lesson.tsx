import type { ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Crumbs } from "@/components/seo/Crumbs";
import { Wall } from "@/components/wall/Wall";
import { PartProgress } from "@/components/learn/PartProgress";
import { hourOfPart } from "@/lib/hours";
import type { ModuleNav } from "@/lib/content";

interface LessonProps {
  nav: ModuleNav;
  title: string;
  titleAr: string;
  // These lessons set out acts on which the schools differ in detail; say so
  // before the reader starts.
  schoolsNote?: boolean;
  unreviewed?: boolean;
  // Where the lesson can be gone through one step at a time.
  steps?: string;
  contents?: { id: string; title: string }[];
  children: ReactNode;
}

export function Lesson({ nav, title, titleAr, schoolsNote, unreviewed, steps, contents, children }: LessonProps) {
  const t = useTranslations("lesson");
  const tPath = useTranslations("path");
  const tCommon = useTranslations("common");
  const tCrumb = useTranslations("breadcrumb");
  const locale = useLocale();
  const hour = hourOfPart(nav.number);

  return (
    <article data-hour={hour} data-wall="beside">
      <Crumbs items={[{ label: tCrumb("learn"), href: "/learn" }, { label: title }]} />
      <div className="lesson-wall" data-light={nav.number < 4 || hour === "night" ? "right" : "left"}>
        <Wall hour={hour} frame="tall" beside sizes="100vw" first />
      </div>

      <div className="frame">
        <header className="pt-8 lg:pt-10">
          <h1 className="text-title">{title}</h1>
          {locale !== "ar" && (
            <p lang="ar" dir="rtl" className="mt-2 w-fit text-[2rem] leading-relaxed text-soft">
              {titleAr}
            </p>
          )}
          <p className="mt-3 text-small text-soft">
            {t("partOf", { number: nav.number, total: nav.total })}
            {tCommon("comma")}
            {tPath("minutes", { minutes: nav.minutes })}
          </p>

          {(schoolsNote || unreviewed) && (
            <div className="mt-7 space-y-3 text-small">
              {unreviewed && <p>{t("reviewNote")}</p>}
              {schoolsNote && <p>{t("schoolsNote")}</p>}
            </div>
          )}

          {steps && (
            <p className="mt-8">
              <Link href={steps} className="button">
                {t("openSteps")}
              </Link>
            </p>
          )}

          {contents && (
            <nav aria-labelledby="contents" className="mt-10 scroll-mt-8">
              <h2 id="contents" className="font-semibold">
                {t("contentsLabel")}
              </h2>
              <ol className="mt-2 gap-x-10 text-small sm:columns-2">
                {contents.map((section) => (
                  <li key={section.id} className="break-inside-avoid">
                    <a href={`#${section.id}`} className="inline-block py-1.5">
                      {section.title}
                    </a>
                  </li>
                ))}
              </ol>
            </nav>
          )}
        </header>

        <div className="mt-12 space-y-16 lg:mt-16 lg:space-y-20">{children}</div>

        <div className="mt-20 space-y-12 border-t border-line pt-10">
          <PartProgress moduleId={nav.moduleId} lessonIds={nav.lessonIds} />
          <nav aria-label={t("pagerLabel")}>
            {nav.next && (
              <Link href={nav.next.href} className="group block no-underline">
                <Wall
                  hour={hourOfPart(nav.number + 1)}
                  frame="wide"
                  sizes="(min-width: 64rem) 41rem, 100vw"
                  className="h-40 w-full object-cover object-[50%_38%] sm:h-56"
                />
                <span className="mt-4 block text-small text-soft">{t("nextPart", { number: nav.number + 1 })}</span>
                <span className="block text-head font-semibold underline decoration-2 underline-offset-4">
                  {nav.next.title}
                </span>
              </Link>
            )}
            {nav.prev && (
              <p className="mt-8 text-small">
                <Link href={nav.prev.href} className="inline-block py-2">
                  {t("previousPart", { number: nav.number - 1, title: nav.prev.title })}
                </Link>
              </p>
            )}
          </nav>
        </div>
      </div>
    </article>
  );
}
