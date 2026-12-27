import { useLocale } from "next-intl";
import { StepBody } from "@/components/learn/StepBody";
import type { Step } from "@/lib/steps";

// Every step written out, so the lesson can be read, searched and printed.
export function StepList({ steps }: { steps: Step[] }) {
  const number = new Intl.NumberFormat(useLocale());

  return (
    <ol className="mt-10 space-y-16">
      {steps.map((step, index) => (
        <li key={step.id} id={step.id} className="scroll-mt-8 space-y-4">
          <h3 className="text-body">
            {number.format(index + 1)}. {step.title}
          </h3>
          <StepBody step={step} />
        </li>
      ))}
    </ol>
  );
}
