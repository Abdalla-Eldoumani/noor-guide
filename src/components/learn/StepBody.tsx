import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Figure } from "@/components/figures/Figure";
import { Books } from "@/components/text/Books";
import { Source } from "@/components/text/Source";
import { Words } from "@/components/text/Words";
import { useTranslationCredit } from "@/lib/content-i18n";
import { reportsDifference } from "@/lib/differences";
import type { Step } from "@/lib/steps";

// One step written out: what to do, what to say, what the scholars add, and
// where it comes from. What follows the words stands before any note.
export function StepBody({ step, title }: { step: Step; title?: ReactNode }) {
  const t = useTranslations("salah");
  const tWudu = useTranslations("wudu");
  const tLesson = useTranslations("lesson");
  const credit = useTranslationCredit();

  return (
    <div className="step-body">
      {step.figure && <Figure name={step.figure} />}
      <div className="min-w-0 space-y-6">
        {title}
        {step.when && <p>{step.when}</p>}
        {step.instruction && <p>{step.instruction}</p>}
        {step.times && <p>{tWudu("repeat", { count: step.times })}</p>}

        {step.words.map((words) => (
          <blockquote key={words.arabic} className="py-1">
            {words.during && <p className="mb-1">{t(words.during === "rising" ? "whileRising" : "onceStanding")}</p>}
            <Words
              arabic={words.arabic}
              drawn={words.drawn}
              sounds={words.sounds}
              means={words.means}
              credit={credit(words.provenance)}
            />
          </blockquote>
        ))}

        {step.after && <p>{step.after}</p>}

        {step.note &&
          (reportsDifference(step.content) ? (
            <div className="ps-6 text-small">
              <p className="font-semibold">{tLesson("scholarsDiffer")}</p>
              <p>{step.note}</p>
            </div>
          ) : (
            <p className="text-small">{step.note}</p>
          ))}

        <div className="fine text-soft">
          {step.references.map((reference) => (
            <Source key={reference} reference={reference} />
          ))}
          {step.sources && <Books sources={step.sources} />}
        </div>
      </div>
    </div>
  );
}
