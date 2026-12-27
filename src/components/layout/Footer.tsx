import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";

const LINKS = [
  { href: "/learn", key: "learn" },
  { href: "/learn/glossary", key: "glossary" },
  { href: "/tools/prayer-times", key: "prayerTimes" },
  { href: "/tools/qibla", key: "qibla" },
  { href: "/tools/masjid-finder", key: "masjidFinder" },
  { href: "/progress", key: "progress" },
] as const;

export default function Footer() {
  const t = useTranslations("footer");
  const tCrumb = useTranslations("breadcrumb");
  const tLandmarks = useTranslations("landmarks");

  return (
    <footer className="site-foot mt-auto pt-24 text-small text-soft">
      <div className="frame border-t border-line pb-12 pt-6">
        <nav aria-label={tLandmarks("bottomNav")}>
          <ul className="flex flex-wrap gap-x-6 text-ink">
            {LINKS.map(({ href, key }) => (
              <li key={key}>
                <Link href={href} className="inline-block py-2">
                  {tCrumb(key)}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="mt-6 max-w-[41rem] space-y-3">
          <p>{t("sourcesNote")}</p>
          <p>
            {t("copyright", { year: new Date().getFullYear() })}{" "}
            {t.rich("credit", {
              author: (chunks) => (
                <a href="https://abdallaeldoumani.com" lang="en" dir="ltr">
                  {chunks}
                </a>
              ),
              source: (chunks) => <a href="https://github.com/Abdalla-Eldoumani/noor-guide">{chunks}</a>,
            })}
          </p>
        </div>
      </div>
    </footer>
  );
}
