// A frosted globe lamp, out of the picture on the right. Something that small
// lights a wall like a point does.

const WARM = [1, 0.47, 0.165];

export function lampAt({ x, y, z }) {
  return {
    // Adds the light arriving at a point, as one vector for each colour.
    reaches(p, out) {
      const d = [x - p[0], y - p[1], z - p[2]];
      const k = 1 / Math.max(0.02, d[0] * d[0] + d[1] * d[1] + d[2] * d[2]) ** 1.5;
      for (let c = 0; c < 3; c++) for (let i = 0; i < 3; i++) out[c * 3 + i] += d[i] * k * WARM[c];
    },
  };
}
