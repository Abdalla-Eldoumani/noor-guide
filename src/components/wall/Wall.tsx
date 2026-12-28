import type { Hour } from "@/lib/hours";

export type WallHour = Hour | "lamp-off";
export type Frame = "wide" | "tall" | "long";

const SIZES = {
  wide: { widths: [800, 2400], width: 2400, height: 1449 },
  tall: { widths: [1200], width: 1200, height: 2155 },
  long: { widths: [1200], width: 1200, height: 2809 },
} as const;

// Goes up when a picture is made again under its old name, because browsers keep
// them for a week.
const TAKEN = 2;

const fileOf = (hour: WallHour, frame: Frame, width: number, type: "avif" | "webp") =>
  `/wall/${hour}-${frame}-${width}.${type}?${TAKEN}`;

export const wallSet = (hour: WallHour, frame: Frame, type: "avif" | "webp") =>
  SIZES[frame].widths.map((width) => `${fileOf(hour, frame, width, type)} ${width}w`).join(", ");

interface WallProps {
  hour: WallHour;
  frame: Frame;
  // How wide the picture is drawn, for the browser to choose a file.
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
      <img
        src={fileOf(hour, frame, SIZES[frame].widths[0], "webp")}
        srcSet={wallSet(hour, frame, "webp")}
        sizes={sizes}
        width={SIZES[frame].width}
        height={SIZES[frame].height}
        alt={alt}
        loading={first ? "eager" : "lazy"}
        fetchPriority={first ? "high" : undefined}
        decoding="async"
        style={{ backgroundColor: `var(--wall-${hour})` }}
        className={className}
      />
    </picture>
  );
}
