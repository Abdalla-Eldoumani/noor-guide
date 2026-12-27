import type { Hour } from "@/lib/hours";

export type WallHour = Hour | "lamp-off";
export type Frame = "wide" | "tall" | "long";

const SIZES = {
  wide: { widths: [800, 2400], width: 2400, height: 1449 },
  tall: { widths: [1200], width: 1200, height: 2155 },
  long: { widths: [1200], width: 1200, height: 2809 },
} as const;

// The mean of each picture, to stand there until it has come.
const COLOURS: Record<WallHour, string> = {
  "before-dawn": "#5f6171",
  sunrise: "#867360",
  morning: "#c5c2bd",
  noon: "#c7c5c4",
  afternoon: "#c5c1be",
  late: "#bbb1a3",
  "last-light": "#7e6a5d",
  dusk: "#5c626e",
  night: "#5b4830",
  "lamp-off": "#20293b",
};

export const wallSet = (hour: WallHour, frame: Frame, type: "avif" | "webp") =>
  SIZES[frame].widths.map((width) => `/wall/${hour}-${frame}-${width}.${type} ${width}w`).join(", ");

interface WallProps {
  hour: WallHour;
  frame: Frame;
  // How wide the picture is drawn, as for an <img>.
  sizes: string;
  // Swaps to the upright picture on a screen that's taller than it's wide.
  uprightSizes?: string;
  // Swaps to the long picture on a screen with room for it beside the text.
  beside?: boolean;
  alt?: string;
  first?: boolean;
  className?: string;
}

export function Wall({ hour, frame, sizes, uprightSizes, beside, alt = "", first = false, className }: WallProps) {
  const upright = "(max-aspect-ratio: 1/1)";
  const roomy = "(min-width: 64rem)";
  return (
    <picture>
      {uprightSizes && (
        <>
          <source type="image/avif" media={upright} srcSet={wallSet(hour, "tall", "avif")} sizes={uprightSizes} />
          <source type="image/webp" media={upright} srcSet={wallSet(hour, "tall", "webp")} sizes={uprightSizes} />
        </>
      )}
      {beside && (
        <>
          <source type="image/avif" media={roomy} srcSet={wallSet(hour, "long", "avif")} />
          <source type="image/webp" media={roomy} srcSet={wallSet(hour, "long", "webp")} />
        </>
      )}
      <source type="image/avif" srcSet={wallSet(hour, frame, "avif")} sizes={sizes} />
      {/* next/image would encode these again and wipe the plaster off. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={`/wall/${hour}-${frame}-${SIZES[frame].widths[0]}.webp`}
        srcSet={wallSet(hour, frame, "webp")}
        sizes={sizes}
        width={SIZES[frame].width}
        height={SIZES[frame].height}
        alt={alt}
        loading={first ? "eager" : "lazy"}
        fetchPriority={first ? "high" : undefined}
        decoding="async"
        style={{ backgroundColor: COLOURS[hour] }}
        className={className}
      />
    </picture>
  );
}
