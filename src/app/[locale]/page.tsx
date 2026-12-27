import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getModuleSummaries } from "@/lib/content";
import { FirstScreen } from "@/components/home/FirstScreen";
import { DayList } from "@/components/learn/DayList";
import { ToolRows } from "@/components/tools/ToolRows";
import { absoluteUrl } from "@/lib/site";

const DOORS = [
  { href: "/learn", key: "shahada" },
  { href: "/learn/aqeedah", key: "exploring" },
] as const;

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return { alternates: { canonical: absoluteUrl(locale, "/") } };
}

// Taking the locale from `params` rather than request state is what lets this
// page prerender.
export default async function HomePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "home" });

  return (
    <div data-measure="wide">
      <FirstScreen>
        <h1>{t("title")}</h1>
        <ul className="mt-5 space-y-3 lg:mt-9 lg:space-y-6" aria-label={t("doorsLabel")}>
          {DOORS.map(({ href, key }) => (
            <li key={key}>
              <Link href={href} className="door">
                {t(`${key}Title`)}
              </Link>
              <p className="text-small leading-normal">{t(`${key}Body`)}</p>
            </li>
          ))}
        </ul>
      </FirstScreen>

      <section aria-labelledby="path-heading" className="frame pt-20 lg:pt-28">
        <div className="max-w-[41rem]">
          <h2 id="path-heading" className="text-title">
            {t("pathHeading")}
          </h2>
          <p className="mt-4">{t("pathIntro")}</p>
        </div>
        <div className="mt-10 lg:mt-14">
          <DayList rows={getModuleSummaries(locale)} />
        </div>
      </section>

      <section aria-labelledby="tools-heading" className="frame pt-20 lg:pt-28">
        <h2 id="tools-heading" className="text-title">
          {t("toolsHeading")}
        </h2>
        <div className="mt-8">
          <ToolRows />
        </div>
      </section>

      <section aria-labelledby="sources-heading" className="frame pt-20 lg:pt-28">
        <h2 id="sources-heading" className="text-title">
          {t("sourcesHeading")}
        </h2>
        <div className="mt-6 max-w-[41rem] space-y-5">
          <p>{t("sourcesReview")}</p>
          <p>{t("sourcesQuran")}</p>
          <p>{t("sourcesHadith")}</p>
        </div>
      </section>
    </div>
  );
}
