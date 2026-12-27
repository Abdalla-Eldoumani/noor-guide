export type FigureName =
  | "standing"
  | "hands-raised"
  | "hands-folded"
  | "bowing"
  | "prostrating"
  | "sitting"
  | "pointing";

// A step that isn't here has no drawing: turning the head at the end of the
// prayer doesn't show from the side, and the schools differ on where the finger
// rests while the salawat is said.
const FIGURES: Record<string, FigureName> = {
  "salah-step-1": "standing",
  "salah-step-2": "hands-raised",
  "salah-step-3": "hands-folded",
  "salah-step-4": "hands-folded",
  "salah-step-5": "hands-folded",
  "salah-step-6": "hands-folded",
  "salah-step-7": "bowing",
  "salah-step-8": "standing",
  "salah-step-9": "prostrating",
  "salah-step-10": "sitting",
  "salah-step-11": "prostrating",
  tashahhud: "pointing",
};

export function figureOf(id: string): FigureName | undefined {
  return FIGURES[id];
}
