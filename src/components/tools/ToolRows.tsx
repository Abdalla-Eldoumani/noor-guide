import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";

const TOOLS = [
  { href: "/tools/prayer-times", key: "prayerTimes" },
  { href: "/tools/qibla", key: "qibla" },
  { href: "/tools/masjid-finder", key: "masjidFinder" },
] as const;

export function ToolRows() {
  const t = useTranslations("tools");

  return (
    <ul className="grid gap-x-10 gap-y-8 sm:grid-cols-3">
      {TOOLS.map(({ href, key }) => (
        <li key={key}>
          <Link href={href} className="inline-block py-1 text-head font-semibold">
            {t(`${key}Title`)}
          </Link>
          <p className="mt-1 text-soft">{t(`${key}Body`)}</p>
        </li>
      ))}
    </ul>
  );
}
