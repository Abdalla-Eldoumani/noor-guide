"use client";

import { useLocale, useTranslations } from "next-intl";
import { compassPoint } from "@/lib/qibla";

const CARDINALS = [
  { key: "north", x: 0, y: -112 },
  { key: "east", x: 112, y: 0 },
  { key: "south", x: 0, y: 112 },
  { key: "west", x: -112, y: 0 },
] as const;

// One needle, thick and black, for reading in the sun. It isn't mirrored for a
// page that runs from right to left: east stays on the right.
export function QiblaNeedle({ bearing }: { bearing: number }) {
  const t = useTranslations("qibla");
  const tCompass = useTranslations("compass");
  const locale = useLocale();
  const statement = t("directionStatement", {
    // Nobody can stand to a tenth of a degree.
    bearing: new Intl.NumberFormat(locale).format(Math.round(bearing) % 360),
    direction: tCompass(`towards.${compassPoint(bearing)}`),
  });

  return (
    <figure>
      <svg viewBox="-128 -128 256 256" aria-hidden="true" className="w-full max-w-md">
        <circle r="92" fill="none" stroke="currentColor" strokeWidth="3" />
        <path d="M0 -92v14" stroke="currentColor" strokeWidth="3" />
        {CARDINALS.map(({ key, x, y }) => (
          <text
            key={key}
            x={x}
            y={y}
            textAnchor="middle"
            dominantBaseline="central"
            fontSize="22"
            fontWeight={key === "north" ? 600 : 400}
            fill="currentColor"
          >
            {tCompass(key)}
          </text>
        ))}
        <path d="M0 -90 17 8 0 22 -17 8Z" fill="currentColor" transform={`rotate(${bearing})`} />
      </svg>
      <figcaption className="mt-8 text-head font-semibold">{statement}</figcaption>
    </figure>
  );
}
