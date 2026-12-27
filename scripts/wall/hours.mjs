// The nine hours, one for each part of the guide, and the wall with the lamp
// off for the page that isn't there. They're one day in December at 24.7
// degrees north, so the sun stands where it stood.

const LATITUDE = 24.7;
const DECLINATION = -23.2;

const rad = (d) => (d * Math.PI) / 180;

// Height of the sun and the direction to it, for a solar time in hours.
export function sunAt(clock) {
  const turn = rad((clock - 12) * 15);
  const up =
    Math.sin(rad(LATITUDE)) * Math.sin(rad(DECLINATION)) +
    Math.cos(rad(LATITUDE)) * Math.cos(rad(DECLINATION)) * Math.cos(turn);
  const height = Math.asin(up);
  const west = Math.atan2(
    Math.sin(turn),
    Math.cos(turn) * Math.sin(rad(LATITUDE)) - Math.tan(rad(DECLINATION)) * Math.cos(rad(LATITUDE)),
  );
  // The wall faces south. West is on the left when you look at it, so the
  // light swaps sides at midday.
  const vector = [-Math.sin(west) * Math.cos(height), Math.sin(height), Math.cos(west) * Math.cos(height)];
  return { height: (height * 180) / Math.PI, vector };
}

// `level` is how bright the wall in the shade comes out, `adapt` how far the
// white balance follows the light, and `tall` where the upright picture is
// taken: its middle across the wall, and its top edge.
export const HOURS = [
  { id: "before-dawn", clock: 5.93, level: 0.1, adapt: 0.45, colour: 1.05, tall: [3.4, 4.8] },
  { id: "sunrise", clock: 7.0, level: 0.125, adapt: 0.3, colour: 1.35, tall: [3.12, 4.73] },
  { id: "morning", clock: 8.75, level: 0.84, adapt: 0.38, colour: 1.3, tall: [3.5, 4.5] },
  { id: "noon", clock: 13.75, level: 1.02, adapt: 0.4, colour: 1.3, tall: [1.13, 4.33] },
  { id: "afternoon", clock: 14.75, level: 0.86, adapt: 0.34, colour: 1.3, tall: [1.13, 4.45] },
  { id: "late", clock: 16.4, level: 0.52, adapt: 0.16, colour: 1.4, tall: [1.24, 4.64] },
  { id: "last-light", clock: 17.1, level: 0.11, adapt: 0.28, colour: 1.35, tall: [1.53, 4.74] },
  { id: "dusk", clock: 17.75, level: 0.095, adapt: 0.4, colour: 1.15, tall: [1.2, 4.8] },
  { id: "night", lamp: { x: 4.52, y: 3.72, z: 0.62 }, level: 0.045, adapt: 0.42, colour: 1.1, tall: [3.47, 4.8] },
  { id: "lamp-off", clock: 18.35, level: 0.02, adapt: 0.4, colour: 1, tall: [1.2, 4.8] },
];

// Three ways of looking at the wall, in metres. `wide` never moves, so the light
// does. `long` is the upright picture with more bare wall over it: a lesson shows
// seven tenths of it and slides it down as you read, and the light comes with it.
export const WIDE = { x: 0.13, y: 2.02, width: 4.34, height: 2.62 };
export const TALL = { width: 2.2, height: 3.95 };
export const LONG = { width: 2.2, height: 5.15, over: 1.55 };
