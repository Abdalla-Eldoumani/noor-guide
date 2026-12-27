import localFont from "next/font/local";
import { Scheherazade_New } from "next/font/google";

// Proza Libre was redrawn wide and open for small text on screens, which suits
// a phone read from the floor. src/fonts/proza.py says what was added to it. The
// fallback is written in globals.css, because phones don't have Arial.
const proza = localFont({
  src: [
    { path: "../fonts/proza-regular.woff2", weight: "400" },
    { path: "../fonts/proza-semibold.woff2", weight: "600" },
  ],
  variable: "--font-proza",
  display: "swap",
  adjustFontFallback: false,
});

// Transliteration is the only italic, and only some lessons have it.
const prozaItalic = localFont({
  src: "../fonts/proza-italic.woff2",
  style: "italic",
  variable: "--font-proza-italic",
  display: "swap",
  adjustFontFallback: false,
  preload: false,
});

// Not preloaded, or every English page would fetch it too.
const scheherazade = Scheherazade_New({
  subsets: ["arabic"],
  weight: ["400", "600"],
  variable: "--font-scheherazade",
  display: "swap",
  preload: false,
});

// The Qur'an only. Another font would misplace its marks, so the text waits.
const hafs = localFont({
  src: "../fonts/UthmanicHafs1Ver18.woff2",
  variable: "--font-hafs",
  display: "block",
  adjustFontFallback: false,
  preload: false,
});

export const fontVariables = [proza, prozaItalic, scheherazade, hafs].map((font) => font.variable).join(" ");
