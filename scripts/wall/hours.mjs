// The nine hours, one for each part of the guide, and the wall with the lamp
// off for the page that isn't there. They're one day in December at 24.7
// degrees north, so the sun stands where it stood.
//
// Only the moon is from another night, the full one of June 29, 2026. A full
// moon is opposite the sun: in December it passes almost overhead, behind this
// wall, and never shines on it. In June it goes as low as the winter sun.

const LATITUDE = 24.7;
// How far from the equator they stood, seen from there.
const SUN = -23.2;
const MOON = -27.7;

const rad = (d) => (d * Math.PI) / 180;

// Both for a solar time in hours. A full moon is highest at midnight.
export const sunAt = (clock) => standing(clock - 12, SUN);
export const moonAt = (clock) => standing(clock - 24, MOON);

// Its height and the direction to it, for the hours since it was highest.
function standing(hours, declination) {
  const turn = rad(hours * 15);
  const up =
    Math.sin(rad(LATITUDE)) * Math.sin(rad(declination)) +
    Math.cos(rad(LATITUDE)) * Math.cos(rad(declination)) * Math.cos(turn);
  const height = Math.asin(up);
  const west = Math.atan2(
    Math.sin(turn),
    Math.cos(turn) * Math.sin(rad(LATITUDE)) - Math.tan(rad(declination)) * Math.cos(rad(LATITUDE)),
  );
  // The wall faces south. West is on the left when you look at it, so the
  // light swaps sides at midday.
  const vector = [-Math.sin(west) * Math.cos(height), Math.sin(height), Math.cos(west) * Math.cos(height)];
  return { height: (height * 180) / Math.PI, vector };
}

// `level` is how bright the wall in the shade comes out, `adapt` how far the
// white balance follows the light, and `tall` where the upright picture is
// taken: its middle across the wall, and its top edge.
//
// The moon needs more. `open` is how many minutes the shutter stays open, and
// `town` how many times brighter a town makes the sky than a low moon does.
// `white` is what the camera takes for white: a little warmer than that moon, so
// it comes out cool, the way it looks to an eye in the dark.
export const HOURS = [
  { id: "before-dawn", clock: 5.93, level: 0.1, adapt: 0.45, colour: 1.05, tall: [3.4, 4.8] },
  { id: "sunrise", clock: 7.0, level: 0.112, adapt: 0.3, colour: 1.35, tall: [3.12, 4.73] },
  { id: "morning", clock: 8.75, level: 0.84, adapt: 0.38, colour: 1.3, tall: [3.5, 4.5] },
  { id: "noon", clock: 13.75, level: 1.02, adapt: 0.4, colour: 1.3, tall: [1.13, 4.33] },
  { id: "afternoon", clock: 14.75, level: 0.86, adapt: 0.34, colour: 1.3, tall: [1.13, 4.45] },
  { id: "late", clock: 16.4, level: 0.52, adapt: 0.16, colour: 1.4, tall: [1.24, 4.64] },
  { id: "last-light", clock: 17.1, level: 0.11, adapt: 0.28, colour: 1.35, tall: [1.53, 4.74] },
  { id: "dusk", clock: 17.75, level: 0.095, adapt: 0.4, colour: 1.15, tall: [1.2, 4.8] },
  { id: "night", moon: 20, open: 3, town: 9, white: [1, 0.475, 0.157], level: 0.0255, adapt: 1, colour: 0.75, tall: [3.47, 4.5] },
  { id: "lamp-off", clock: 18.35, level: 0.012, adapt: 0.5, colour: 0.8, tall: [1.2, 4.8] },
];

// Three ways of looking at the wall, in metres. `wide` never moves, so the light
// does. `long` is the upright picture with more bare wall over it: a lesson shows
// seven tenths of it and slides it down as you read, and the light comes with it.
export const WIDE = { x: 0.13, y: 2.02, width: 4.34, height: 2.62 };
export const TALL = { width: 2.2, height: 3.95 };
export const LONG = { width: 2.2, height: 5.15, over: 1.55 };
