// The nine parts of the guide are one day. Each has its hour, and the pictures
// in public/wall are named after them.
export const HOURS = [
  "before-dawn",
  "sunrise",
  "morning",
  "noon",
  "afternoon",
  "late",
  "last-light",
  "dusk",
  "night",
] as const;

export type Hour = (typeof HOURS)[number];

export const hourOfPart = (number: number): Hour => HOURS[number - 1];
