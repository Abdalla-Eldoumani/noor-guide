import { getTranslations, setRequestLocale } from "next-intl/server";
import { Page } from "@/components/layout/Page";
import { absoluteUrl } from "@/lib/site";
import { QiblaClient } from "./QiblaClient";

type Params = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Params) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "qibla" });
  return {
    title: t("title"),
    description: t("subtitle"),
    alternates: { canonical: absoluteUrl(locale, "/tools/qibla") },
  };
}

export default async function QiblaPage({ params }: Params) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "qibla" });
  const tCrumb = await getTranslations({ locale, namespace: "breadcrumb" });

  return (
    <Page
      hour="noon"
      crumbs={[{ label: tCrumb("tools"), href: "/tools" }, { label: tCrumb("qibla") }]}
      title={t("title")}
      intro={t("subtitle")}
    >
      <QiblaClient />
    </Page>
  );
}
