import { getTranslations, setRequestLocale } from "next-intl/server";
import { StepsPage } from "@/components/steps/StepsPage";
import { stepsMetadata } from "@/lib/module-metadata";
import { wuduDua, wuduSteps } from "@/lib/steps";

type Params = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Params) {
  const { locale } = await params;
  return stepsMetadata("wudu", locale);
}

// The du'a after wudu is a section of its own in the lesson. Here it's the last
// thing on the screen, because that's when it's said.
export default async function WuduStepsPage({ params }: Params) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "wudu" });
  return <StepsPage lesson="wudu" steps={[...wuduSteps(locale), ...wuduDua(locale, t("duaHeading"))]} />;
}
