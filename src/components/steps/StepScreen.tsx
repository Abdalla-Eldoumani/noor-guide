import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Figure } from "@/components/figures/Figure";
import { Source } from "@/components/text/Source";
import { Words } from "@/components/text/Words";
import { useTranslationCredit } from "@/lib/content-i18n";
import type { Step } from "@/lib/steps";

// Past this many letters an instruction would push the Arabic off a phone, so
// it's set a size smaller.
const LONG = 110;

// What one step has to say from arm's length. The scholars' notes and their
// books stay in the lesson, one tap away. `still` marks a drawing that's the
// same as on the step before: a phone leaves it out to make room for the words.
export function StepScreen({
  step,
  lesson,
  first,
  still,
}: {
  step: Step;
  lesson: string;
  first?: boolean;
  still?: boolean;
}) {
  const t = useTranslations("steps");
  const tSalah = useTranslations("salah");
  const tWudu = useTranslations("wudu");
  const credit = useTranslationCredit();
  const size = (text: string) => (text.length > LONG ? "steps-long" : "text-step");
  const instruction = step.instruction && <p className={size(step.instruction)}>{step.instruction}</p>;

  return (
    <div className="steps-content" data-still={still || undefined}>
      {step.figure && <Figure name={step.figure} />}
      <div className="min-w-0 space-y-6">
        {step.when ? <p className="steps-long">{step.when}</p> : instruction}
        {first && <p className="steps-hint text-small text-soft">{t("hint")}</p>}
        {step.times && <p className="steps-long">{tWudu("repeat", { count: step.times })}</p>}
        {step.words.map((words) => (
          <blockquote key={words.arabic}>
            {words.during && <p>{tSalah(words.during === "rising" ? "whileRising" : "onceStanding")}</p>}
            <Words
              arabic={words.arabic}
              drawn={words.drawn}
              sounds={words.sounds}
              means={words.means}
              credit={credit(words.provenance)}
            />
          </blockquote>
        ))}
        {step.after && <p className="steps-long">{step.after}</p>}
        {/* Where the lesson says when to say something, the rest is about the words. */}
        {step.when && step.instruction && <p>{step.instruction}</p>}
        <div className="fine text-soft">
          {step.references.map((reference) => (
            <Source key={reference} reference={reference} />
          ))}
          <p>
            <Link href={`/learn/${lesson}#${step.id}`} className="inline-block py-2">
              {t("notes")}
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
