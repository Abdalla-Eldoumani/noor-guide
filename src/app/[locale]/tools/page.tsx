import { getTranslations, setRequestLocale } from "next-intl/server";
import { Page } from "@/components/layout/Page";
import { ToolRows } from "@/components/tools/ToolRows";
import { absoluteUrl } from "@/lib/site";

type Params = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Params) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "tools" });
  return {
    title: t("title"),
    description: t("subtitle"),
    alternates: { canonical: absoluteUrl(locale, "/tools") },
  };
}

export default async function ToolsPage({ params }: Params) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "tools" });
  const tCrumb = await getTranslations({ locale, namespace: "breadcrumb" });

  return (
    <Page
      hour="noon"
      wide
      crumbs={[{ label: tCrumb("tools") }]}
      title={t("title")}
      intro={t("subtitle")}
    >
      <ToolRows />
    </Page>
  );
}
