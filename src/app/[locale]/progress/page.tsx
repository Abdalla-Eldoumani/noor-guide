import { getTranslations, setRequestLocale } from "next-intl/server";
import { getModuleSummaries } from "@/lib/content";
import { Page } from "@/components/layout/Page";
import { absoluteUrl } from "@/lib/site";
import { ProgressClient } from "./ProgressClient";

type Params = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Params) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "progress" });
  return {
    title: t("title"),
    description: t("subtitle"),
    alternates: { canonical: absoluteUrl(locale, "/progress") },
  };
}

export default async function ProgressPage({ params }: Params) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "progress" });
  const tCrumb = await getTranslations({ locale, namespace: "breadcrumb" });

  return (
    <Page hour="morning" wide crumbs={[{ label: tCrumb("progress") }]} title={t("title")} intro={t("subtitle")}>
      <ProgressClient rows={getModuleSummaries(locale)} />
    </Page>
  );
}
