// The colour and strength of daylight for any height of the sun, worked out
// from what the atmosphere does to sunlight: air scatters it, haze scatters and
// absorbs it, ozone absorbs it. Sixteen wavelengths, turned into linear sRGB at
// the end. Constants are the ones in Bruneton's "Precomputed Atmospheric
// Scattering" (2017); light scattered more than once follows Hillaire (2020).

const NM = Array.from({ length: 16 }, (_, i) => 400 + i * 20);
const BANDS = NM.length;

const GROUND_RADIUS = 6_371_000;
const TOP_RADIUS = 6_431_000;
const AIR_HEIGHT = 8_000;
const HAZE_HEIGHT = 1_200;
const HAZE_AT_550 = 0.075;
const HAZE_ALBEDO = 0.92;
const HAZE_FORWARD = 0.78;
const GROUND_ALBEDO = 0.25;

// W/m2/nm above the atmosphere (Thekaekara), and ozone cross sections in m2.
const SUNLIGHT = [1.43, 1.75, 1.81, 2.07, 2.07, 1.94, 1.83, 1.78, 1.7, 1.72, 1.67, 1.6, 1.54, 1.49, 1.43, 1.37];
const OZONE_M2 = [
  1.527e-27, 5.52e-27, 1.582e-26, 3.669e-26, 7.752e-26, 1.48e-25, 2.139e-25, 3.091e-25, 4.266e-25, 4.398e-25,
  5.019e-25, 3.74e-25, 2.662e-25, 1.852e-25, 1.209e-25, 7.455e-26,
];
const OZONE_PEAK = (300 * 2.687e20) / 15_000;
// The moon gives sunlight back a little redder: B-V is 0.90 on its sunlit side and
// 0.64 for the sun (Thejll and others, 2014).
export const MOONLIGHT = SUNLIGHT.map((e, b) => e * (1 + 0.002 * (NM[b] - 550)));
// Street lamps, half of them sodium and half LED, in linear sRGB.
const LAMPS = [1, 0.66, 0.38];

const airScatter = NM.map((nm) => 1.24062e-6 * (nm / 1000) ** -4);
const hazeExtinction = NM.map((nm) => (HAZE_AT_550 * (nm / 550) ** -1.1) / HAZE_HEIGHT);
const ozoneAbsorb = OZONE_M2.map((area) => area * OZONE_PEAK);

// CIE 1931 colour matching, as fitted by Wyman, Sloan and Shirley (2013).
const lobe = (nm, peak, below, above) => Math.exp(-0.5 * ((nm - peak) * (nm < peak ? below : above)) ** 2);
const CMF = NM.map((nm) => [
  1.056 * lobe(nm, 599.8, 0.0264, 0.0323) + 0.362 * lobe(nm, 442, 0.0624, 0.0374) - 0.065 * lobe(nm, 501.1, 0.049, 0.0382),
  0.821 * lobe(nm, 568.8, 0.0213, 0.0247) + 0.286 * lobe(nm, 530.9, 0.0613, 0.0322),
  1.217 * lobe(nm, 437, 0.0845, 0.0278) + 0.681 * lobe(nm, 459, 0.0385, 0.0725),
]);

export function toLinearRgb(spectrum) {
  let x = 0;
  let y = 0;
  let z = 0;
  for (let b = 0; b < BANDS; b++) {
    x += spectrum[b] * CMF[b][0];
    y += spectrum[b] * CMF[b][1];
    z += spectrum[b] * CMF[b][2];
  }
  const k = 20 * 0.683;
  return [
    k * (3.2406 * x - 1.5372 * y - 0.4986 * z),
    k * (-0.9689 * x + 1.8758 * y + 0.0415 * z),
    k * (0.0557 * x - 0.204 * y + 1.057 * z),
  ];
}

export const luminance = ([r, g, b]) => 0.2126 * r + 0.7152 * g + 0.0722 * b;

const air = (h) => Math.exp(-h / AIR_HEIGHT);
const haze = (h) => Math.exp(-h / HAZE_HEIGHT);
const ozone = (h) => Math.max(0, 1 - Math.abs(h - 25_000) / 15_000);

const toTop = (r, mu) => -r * mu + Math.sqrt(Math.max(0, r * r * (mu * mu - 1) + TOP_RADIUS ** 2));
const toGround = (r, mu) => {
  const disc = r * r * (mu * mu - 1) + GROUND_RADIUS ** 2;
  return mu < 0 && disc >= 0 ? -r * mu - Math.sqrt(disc) : Infinity;
};

// How much air, haze and ozone lie between a point and space. It doesn't depend
// on the wavelength, so one table serves all sixteen.
const H_STEPS = 64;
const MU_STEPS = 256;
const columns = new Float64Array(H_STEPS * MU_STEPS * 3);
const heightAt = (i) => (i / (H_STEPS - 1)) ** 2 * (TOP_RADIUS - GROUND_RADIUS);
const muAt = (j) => {
  const t = (j / (MU_STEPS - 1)) * 2 - 1;
  return Math.sign(t) * t * t;
};
for (let i = 0; i < H_STEPS; i++) {
  const r = GROUND_RADIUS + heightAt(i);
  for (let j = 0; j < MU_STEPS; j++) {
    const mu = muAt(j);
    const length = toTop(r, mu);
    const steps = 96;
    const sum = [0, 0, 0];
    for (let s = 0; s < steps; s++) {
      const a = (s / steps) ** 2 * length;
      const b = ((s + 1) / steps) ** 2 * length;
      const t = (a + b) / 2;
      const h = Math.max(0, Math.sqrt(r * r + t * t + 2 * r * mu * t) - GROUND_RADIUS);
      sum[0] += air(h) * (b - a);
      sum[1] += haze(h) * (b - a);
      sum[2] += ozone(h) * (b - a);
    }
    columns.set(sum, (i * MU_STEPS + j) * 3);
  }
}

function column(r, mu, out) {
  const u = Math.sqrt(Math.max(0, Math.min(1, (r - GROUND_RADIUS) / (TOP_RADIUS - GROUND_RADIUS)))) * (H_STEPS - 1);
  const v = ((Math.sign(mu) * Math.sqrt(Math.abs(mu)) + 1) / 2) * (MU_STEPS - 1);
  const i = Math.min(H_STEPS - 2, Math.floor(u));
  const j = Math.min(MU_STEPS - 2, Math.max(0, Math.floor(v)));
  const fu = u - i;
  const fv = v - j;
  for (let k = 0; k < 3; k++) {
    const at = (a, b) => columns[((i + a) * MU_STEPS + j + b) * 3 + k];
    out[k] = (at(0, 0) * (1 - fv) + at(0, 1) * fv) * (1 - fu) + (at(1, 0) * (1 - fv) + at(1, 1) * fv) * fu;
  }
  return out;
}

const through = (c, b) => Math.exp(-(airScatter[b] * c[0] + hazeExtinction[b] * c[1] + ozoneAbsorb[b] * c[2]));

// The ground hides the sun gradually, over the width of its disc.
function sunVisible(r, mu) {
  const horizon = -Math.sqrt(Math.max(0, 1 - (GROUND_RADIUS / r) ** 2));
  const t = (mu - horizon + 0.0047) / 0.0094;
  return t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
}

const airPhase = (c) => (3 / (16 * Math.PI)) * (1 + c * c);
const hazePhase = (c) => {
  const g = HAZE_FORWARD;
  return ((3 / (8 * Math.PI)) * ((1 - g * g) * (1 + c * c))) / ((2 + g * g) * (1 + g * g - 2 * g * c) ** 1.5);
};

// Walks along a ray and adds up the sunlight scattered into it. `extra` gives
// the light that has already bounced between air, haze and ground.
function march(r0, mu, sunMu, cosToSun, steps, phases, extra) {
  const ground = toGround(r0, mu);
  const length = Math.min(ground, toTop(r0, mu));
  const light = new Float64Array(BANDS);
  const reach = new Float64Array(BANDS);
  const passed = [0, 0, 0];
  const c = [0, 0, 0];
  for (let s = 0; s < steps; s++) {
    const a = (s / steps) ** 2 * length;
    const b = ((s + 1) / steps) ** 2 * length;
    const t = (a + b) / 2;
    const step = b - a;
    const r = Math.sqrt(r0 * r0 + t * t + 2 * r0 * mu * t);
    const h = Math.max(0, r - GROUND_RADIUS);
    const da = air(h);
    const dh = haze(h);
    const dz = ozone(h);
    const localSun = Math.max(-1, Math.min(1, (r0 * sunMu + t * cosToSun) / r));
    const seen = sunVisible(r, localSun);
    column(r, localSun, c);
    const bounced = extra ? extra(h, localSun) : null;
    for (let w = 0; w < BANDS; w++) {
      const mid =
        airScatter[w] * (passed[0] + (da * step) / 2) +
        hazeExtinction[w] * (passed[1] + (dh * step) / 2) +
        ozoneAbsorb[w] * (passed[2] + (dz * step) / 2);
      const view = Math.exp(-mid);
      const sa = airScatter[w] * da;
      const sh = hazeExtinction[w] * HAZE_ALBEDO * dh;
      const direct = seen ? seen * through(c, w) : 0;
      const single = phases ? sa * phases[0] + sh * phases[1] : (sa + sh) / (4 * Math.PI);
      light[w] += view * step * (single * direct + (bounced ? (sa + sh) * bounced[w] : 0));
      reach[w] += view * step * (sa + sh);
    }
    passed[0] += da * step;
    passed[1] += dh * step;
    passed[2] += dz * step;
  }
  if (ground < Infinity) {
    const localSun = (r0 * sunMu + ground * cosToSun) / GROUND_RADIUS;
    column(GROUND_RADIUS, localSun, c);
    for (let w = 0; w < BANDS; w++) {
      const seen = sunVisible(GROUND_RADIUS + 1, localSun) * Math.max(0, localSun);
      light[w] += (GROUND_ALBEDO / Math.PI) * seen * through(c, w) * through2(passed, w);
    }
  }
  return { light, reach };
}
const through2 = (c, w) => through(c, w);

// Light that has been scattered twice or more, for a height and a sun.
const MS_H = 16;
const MS_MU = 40;
const bouncedTable = Array.from({ length: MS_H * MS_MU }, () => null);
const DIRECTIONS = Array.from({ length: 64 }, (_, i) => {
  const y = 1 - (2 * (i + 0.5)) / 64;
  const phi = i * Math.PI * (3 - Math.sqrt(5));
  return [Math.sqrt(1 - y * y) * Math.cos(phi), y];
});
for (let i = 0; i < MS_H; i++) {
  const r = GROUND_RADIUS + 10 + (i / (MS_H - 1)) ** 2 * 55_000;
  for (let j = 0; j < MS_MU; j++) {
    const sunMu = -0.35 + (j / (MS_MU - 1)) * 1.35;
    const sunSin = Math.sqrt(1 - Math.min(1, sunMu * sunMu));
    const second = new Float64Array(BANDS);
    const again = new Float64Array(BANDS);
    for (const [x, y] of DIRECTIONS) {
      const { light, reach } = march(r, y, sunMu, x * sunSin + y * sunMu, 20, null, null);
      for (let w = 0; w < BANDS; w++) {
        second[w] += light[w] / 64;
        again[w] += reach[w] / 64;
      }
    }
    bouncedTable[i * MS_MU + j] = second.map((v, w) => v / (1 - Math.min(0.95, again[w])));
  }
}
const scratch = new Float64Array(BANDS);
function bounced(h, sunMu) {
  const u = Math.sqrt(Math.min(1, h / 55_000)) * (MS_H - 1);
  const v = Math.max(0, Math.min(1, (sunMu + 0.35) / 1.35)) * (MS_MU - 1);
  const i = Math.min(MS_H - 2, Math.floor(u));
  const j = Math.min(MS_MU - 2, Math.floor(v));
  const fu = u - i;
  const fv = v - j;
  const at = (a, b) => bouncedTable[(i + a) * MS_MU + j + b];
  for (let w = 0; w < BANDS; w++) {
    scratch[w] =
      (at(0, 0)[w] * (1 - fv) + at(0, 1)[w] * fv) * (1 - fu) + (at(1, 0)[w] * (1 - fv) + at(1, 1)[w] * fv) * fu;
  }
  return scratch;
}

// Everything the room needs for one height of the sun, in degrees: the light
// straight from the sun, and the radiance of the sky in any direction. Or of the
// moon, which lights the air in the same way. `town` is in hours.mjs.
export function daylight(sunHeight, source = SUNLIGHT, town = 0) {
  const sunMu = Math.sin((sunHeight * Math.PI) / 180);
  const sunSin = Math.cos((sunHeight * Math.PI) / 180);
  const r = GROUND_RADIUS + 20;
  const c = column(r, sunMu, [0, 0, 0]);
  const seen = sunVisible(r, sunMu);
  const sun = toLinearRgb(source.map((e, w) => e * through(c, w) * seen));

  const UP = 28;
  const ROUND = 24;
  const sky = new Float64Array(UP * ROUND * 3);
  const down = new Float64Array(BANDS);
  for (let i = 0; i < UP; i++) {
    const height = (i / (UP - 1)) ** 2 * (Math.PI / 2);
    for (let j = 0; j < ROUND; j++) {
      const phi = (j / (ROUND - 1)) * Math.PI;
      const cosToSun = Math.sin(height) * sunMu + Math.cos(height) * sunSin * Math.cos(phi);
      const { light } = march(r, Math.max(0.0005, Math.sin(height)), sunMu, cosToSun, 48, [airPhase(cosToSun), hazePhase(cosToSun)], bounced);
      const spectrum = light.map((v, w) => v * source[w]);
      sky.set(toLinearRgb(spectrum), (i * ROUND + j) * 3);
      if (i < UP - 1) {
        const next = ((i + 1) / (UP - 1)) ** 2 * (Math.PI / 2);
        const weight = ((Math.sin(next) ** 2 - Math.sin(height) ** 2) / 2) * ((2 * Math.PI) / ROUND);
        for (let w = 0; w < BANDS; w++) down[w] += spectrum[w] * weight;
      }
    }
  }
  // The street outside: pale ground lit by the sun and the sky.
  const street = toLinearRgb(
    source.map((e, w) => ((0.24 + (0.1 * (NM[w] - 400)) / 300) / Math.PI) * (e * through(c, w) * seen * Math.max(0, sunMu) + down[w])),
  );

  const overhead = luminance(sky.subarray((UP - 1) * ROUND * 3));
  const glow = LAMPS.map((v) => (v * town * overhead) / luminance(LAMPS));

  // `up` is the sine of the height, `cosRound` the cosine of the angle from the
  // sun's bearing. Houses across the street hide the lowest few degrees of sky,
  // unevenly, so the horizon isn't a ruled line.
  function radiance(up, cosRound, out) {
    const over = Math.min(1, Math.max(0, (up - 0.02) / 0.2));
    const open = over * over * (3 - 2 * over);
    if (open === 0) {
      for (let k = 0; k < 3; k++) out[k] = street[k] + glow[k];
      return out;
    }
    const u = Math.sqrt(Math.asin(Math.min(1, up)) / (Math.PI / 2)) * (UP - 1);
    const v = (Math.acos(Math.max(-1, Math.min(1, cosRound))) / Math.PI) * (ROUND - 1);
    const i = Math.min(UP - 2, Math.floor(u));
    const j = Math.min(ROUND - 2, Math.floor(v));
    const fu = u - i;
    const fv = v - j;
    for (let k = 0; k < 3; k++) {
      const at = (a, b) => sky[((i + a) * ROUND + j + b) * 3 + k];
      const above = (at(0, 0) * (1 - fv) + at(0, 1) * fv) * (1 - fu) + (at(1, 0) * (1 - fv) + at(1, 1) * fv) * fu;
      out[k] = street[k] + (above - street[k]) * open + glow[k];
    }
    return out;
  }
  return { sun, street, radiance };
}
