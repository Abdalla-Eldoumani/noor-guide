import { setRequestLocale } from "next-intl/server";
import { StepsPage } from "@/components/steps/StepsPage";
import { stepsMetadata } from "@/lib/module-metadata";
import { prayerSteps } from "@/lib/steps";

type Params = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Params) {
  const { locale } = await params;
  return stepsMetadata("salah", locale);
}

export default async function SalahStepsPage({ params }: Params) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <StepsPage lesson="salah" steps={prayerSteps(locale)} />;
}
