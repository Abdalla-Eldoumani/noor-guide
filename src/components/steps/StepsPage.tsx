import { useLocale, useTranslations } from "next-intl";
import { StepScreen } from "@/components/steps/StepScreen";
import { Steps } from "@/components/steps/Steps";
import { getModuleNav, getModuleById } from "@/lib/content";
import { pickLocalized } from "@/lib/content-i18n";
import { hourOfPart } from "@/lib/hours";
import type { Step } from "@/lib/steps";

export function StepsPage({ lesson, steps }: { lesson: string; steps: Step[] }) {
  const t = useTranslations("steps");
  const locale = useLocale();
  const title = pickLocalized(getModuleById(lesson), "title", locale) ?? lesson;

  return (
    <div data-hour={hourOfPart(getModuleNav(lesson, locale).number)}>
      <h1 className="sr-only">{t("title", { title })}</h1>
      <Steps
        lesson={lesson}
        screens={steps.map((step, index) => ({
          title: step.title,
          content: (
            <StepScreen
              step={step}
              lesson={lesson}
              first={index === 0}
              still={index > 0 && step.figure !== undefined && step.figure === steps[index - 1].figure}
            />
          ),
          again: step.again ? steps.findIndex((other) => other.content === step.again) : undefined,
          sitsUp: step.sitsUp,
        }))}
      />
    </div>
  );
}
