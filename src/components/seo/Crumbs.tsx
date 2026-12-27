import { useLocale, useTranslations } from "next-intl";
import { JsonLd } from "@/components/seo/JsonLd";
import { absoluteUrl } from "@/lib/site";

// Where a page sits, for search engines. A reader has the menu for that.
export function Crumbs({ items }: { items: { label: string; href?: string }[] }) {
  const locale = useLocale();
  const t = useTranslations("breadcrumb");
  const all = [{ label: t("home"), href: "/" }, ...items];

  return (
    <JsonLd
      data={{
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: all.map(({ label, href }, index) => ({
          "@type": "ListItem",
          position: index + 1,
          name: label,
          ...(href ? { item: absoluteUrl(locale, href) } : {}),
        })),
      }}
    />
  );
}
