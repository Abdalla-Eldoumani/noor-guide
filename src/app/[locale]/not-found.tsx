import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Wall } from "@/components/wall/Wall";

const WAYS = [
  { href: "/", key: "home" },
  { href: "/learn", key: "learn" },
] as const;

// The wall with the lamp off, and the way back.
export default function NotFound() {
  const t = useTranslations("notFound");

  return (
    <div className="first" data-hour="lamp-off">
      <Wall hour="lamp-off" frame="wide" sizes="100vw" uprightSizes="100vw" first />
      <div className="frame">
        <div className="first-words">
          <h1>{t("title")}</h1>
          <p className="mt-4">{t("body")}</p>
          <ul className="mt-6 space-y-2">
            {WAYS.map(({ href, key }) => (
              <li key={key}>
                <Link href={href} className="door">
                  {t(key)}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
