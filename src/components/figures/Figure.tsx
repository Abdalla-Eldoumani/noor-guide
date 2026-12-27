import type { CSSProperties } from "react";
import { useTranslations } from "next-intl";
import { FIGURES, type Line } from "./body";
import type { FigureName } from "./names";

const round = (value: number) => Number(value.toFixed(1));
const distance = (a: Line[number], b: Line[number]) => Math.hypot(a[0] - b[0], a[1] - b[1]);

// A smooth path through the points. Each tangent is weighted by the distance to
// the point on either side, or two points close together would make a loop.
export function path(points: Line): string {
  const tangent = (i: number, along: 0 | 1, from: number, to: number) => {
    const chord = (points[to][along] - points[from][along]) / distance(points[from], points[to]);
    if (points[i][2] || i === 0 || i === points.length - 1) return chord;
    const [a, b, c] = [points[i - 1], points[i], points[i + 1]];
    const [ab, bc] = [distance(a, b), distance(b, c)];
    return (b[along] - a[along]) / ab - (c[along] - a[along]) / (ab + bc) + (c[along] - b[along]) / bc;
  };
  return points.slice(1).reduce((d, end, i) => {
    const start = points[i];
    const third = distance(start, end) / 3;
    const near = ([0, 1] as const).map((k) => round(start[k] + tangent(i, k, i, i + 1) * third));
    const far = ([0, 1] as const).map((k) => round(end[k] - tangent(i + 1, k, i, i + 1) * third));
    return `${d}C${near.join(" ")} ${far.join(" ")} ${round(end[0])} ${round(end[1])}`;
  }, `M${round(points[0][0])} ${round(points[0][1])}`);
}

export function Figure({ name }: { name: FigureName }) {
  const t = useTranslations("salah.figures");
  const { box, floor, parts, scale, sides } = FIGURES[name];
  const [left, bottom, right, top] = box;

  return (
    <svg
      role="img"
      aria-label={t(name)}
      viewBox={`${left} ${-top} ${right - left} ${top - bottom}`}
      style={{ "--figure": `${((right - left) * scale) / 16}rem` } as CSSProperties}
      className="figure"
    >
      <g transform="scale(1 -1)">
        {parts.map(({ fill, lines }, index) => (
          <g key={index}>
            {fill && <path d={`${path([...fill, fill[0]])}Z`} className="figure-fill" />}
            <path d={lines.map(path).join("")} />
          </g>
        ))}
        {floor && <path d={`M${floor[0]} 0H${floor[1]}`} />}
      </g>
      {sides &&
        (["right", "left"] as const).map((side) => (
          <text key={side} x={sides[side][0]} y={-sides[side][1]}>
            {t(side)}
          </text>
        ))}
    </svg>
  );
}
