import { getTranslations, setRequestLocale } from "next-intl/server";
import { Page } from "@/components/layout/Page";
import { absoluteUrl } from "@/lib/site";
import { MasjidFinderClient } from "./MasjidFinderClient";

type Params = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Params) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "masjidFinder" });
  return {
    title: t("title"),
    description: t("subtitle"),
    alternates: { canonical: absoluteUrl(locale, "/tools/masjid-finder") },
  };
}

export default async function MasjidFinderPage({ params }: Params) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "masjidFinder" });
  const tCrumb = await getTranslations({ locale, namespace: "breadcrumb" });

  return (
    <Page
      hour="noon"
      crumbs={[{ label: tCrumb("tools"), href: "/tools" }, { label: tCrumb("masjidFinder") }]}
      title={t("title")}
      intro={t("subtitle")}
    >
      <MasjidFinderClient />
    </Page>
  );
}
