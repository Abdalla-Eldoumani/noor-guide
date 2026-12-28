# Architecture

How Noor Guide is put together, for someone who has cloned the repository and wants a map before reading the code.

## High level

Noor Guide is a static Next.js site with no backend. Every page is prerendered at build time for each of the three locales (57 pages) and hydrates in the browser where a page needs interaction. The App Router lives under `src/app/`; everything user-facing sits in the `[locale]` segment. What must survive a refresh (progress, settings, bookmarks) is kept in the reader's `localStorage`. The only runtime network calls are made from the browser: AlAdhan for prayer times, and AlQuran Cloud plus cdn.islamic.network for recitation audio, the latter only after the reader presses play.

## The data layer

All religious content is JSON in `src/data/content/`, twelve files: `learning-path.json` (the nine modules, their order and their lesson ids), one file per module (`aqeedah`, `pillars`, `wudu-steps`, `salah-steps`, `surahs`, `duas-daily`, `taharah`, `prayer-practice`, `janazah`), `glossary.json` and `arabic-phrases.json`. They are the single source of every Quran passage, hadith, du'a and instruction on the site.

`src/lib/content.ts` is the only reader. It drops any list item without `verified: true`. Every item has it today, so it doesn't mean a scholar has looked. The file is imported by server code only: pages and server components read from it and hand client components the strings they need as props, which keeps the content JSON out of the browser bundles. `getModuleNav` derives each module's number and its previous and next modules from `learning-path.json`, so a new module is linked in by adding it there.

There are 115 rulings. Each one lists in `sources` the pages it was compared with, as the scholar, the work, the volume and page, and the address of that page on shamela.ws. `compared_with_books` is the date of that comparison. No scholar has signed any of them off, so every lesson that holds a ruling prints a line saying so. The names in `sources` are the English ones, and `localizedSources` swaps in the Arabic or French names from `src/data/scholarly-works.json`.

`src/data/hadith-mapping.json` has an entry for every verse and hadith the lessons name: the narrator, the wording confirmed, where it was read, and who graded it when it isn't from al-Bukhari or Muslim. An entry stays `pending` until the hadith has been opened on sunnah.com under its number. `src/data/mushaf.json` has the same verses again in the spelling that the mushaf font is made for; it's only ever drawn (see Type). `src/data/scripture-manifest.json` holds a hash of each cited Quran passage, of each of the six surahs and of that file, all taken from quran.com by `scripts/fetch-scripture.mjs`.

`scripts/verify-citations.mjs` runs before every build. It fails when a citation has no entry, when a hadith from outside al-Bukhari and Muslim has no grader, when a ruling names no page, or when the stored Quran text no longer matches its hash.

## Routes and rendering

Routes are `/`, `/learn`, `/learn/<module>`, `/learn/wudu/steps`, `/learn/salah/steps`, `/learn/glossary`, `/tools`, `/tools/<tool>` and `/progress`, each under `/ar` and `/fr` as well. Pages are server components. `Lesson` lays out a lesson and the page fills it with rulings (`RulingList`), verses (`QuranVerse`), hadith (`HadithBlock`) and steps (`StepList`), all rendered on the server. The few interactive pieces are client components inside it: `PartProgress`, `BookmarkToggle` and `SurahReader`. The glossary search, the progress page and the three tools are client components fed by a server page that sets the title and metadata.

`src/lib/steps.ts` builds the steps of wudu and of the prayer once, for two uses. In the lesson they're all written out, and a link that ends in `#step-5` lands on that step. On the two `/steps` pages `Steps` shows one at a time. It gets the finished screens from the server, keeps the screen on (`useWakeLock`), and remembers the way the reader came for half an hour (`src/lib/trail.ts`), so a phone that locks in the middle of a prayer opens where it was. After the second prostration and after the tashahhud the reader can start another rakah, which begins at al-Fatiha because the lesson says the steps before it are for the first rakah only.

Unmatched URLs under a locale render the localized not-found view from `src/app/[locale]/[...rest]/page.tsx`. `src/proxy.ts` is the next-intl middleware. The Open Graph card in `src/app/[locale]/opengraph-image.tsx` is rendered by Satori, which lays out with flexbox only and cannot shape Arabic, so every multi-child element sets `display: flex` and the Arabic site uses the English card. It also can't read woff2 or avif, which is why there's a woff in `src/fonts` and a JPEG in `src/assets`.

`src/lib/site.ts` holds `SITE_URL` (from `NEXT_PUBLIC_SITE_URL`, defaulting to the live host) and the helpers that build locale-prefixed URLs for metadata, the sitemap, robots.txt and JSON-LD.

## Browser persistence

`src/hooks/useLocalStorage.ts` keeps one store per key behind `useSyncExternalStore`. A write goes to `localStorage` at once (not inside a React state update, so it survives the component unmounting), every component reading the key re-renders, and other tabs pick it up through the `storage` event. Stored values are merged over the defaults, so data from older versions keeps working. If storage is unavailable, values live in memory for the session.

- **`noor-settings`**: the prayer calculation method and the location, rounded to two decimals before it is stored (`useSettings`). Older full-precision values are rounded on first read.
- **`noor-progress`**: completed lesson ids, the module last opened, the start date, the last active time and the day streak (`useProgress`). Opening a module counts as a day of study; `src/lib/progress.ts` buckets days at local midnight.
- **`noor-bookmarks`**: saved du'a ids.
- **`noor-steps`**: for wudu and for the prayer, the steps seen and when.
- **`noor-prayer-times-cache`** and **`noor-quran-audio-<n>`**: response caches.

## Prayer times, qibla and the mosque finder

`src/lib/prayer-times.ts` asks `api.aladhan.com/v1/timings/<DD-MM-YYYY>` with rounded coordinates and the chosen method, and caches the day per location and method. The date is part of the request's key, so a page left open past midnight loads the new day. If the service cannot be reached, a cached day for the same place is shown and labelled with its date. The next prayer is computed in the location's own time zone, which AlAdhan returns, so typed-in coordinates for another city still mark the right prayer.

`src/lib/qibla.ts` computes the great-circle bearing to the Kaaba on the device; the needle in `QiblaNeedle.tsx` is drawn from that bearing and measures from true north. The mosque finder only builds outbound Google Maps and OpenStreetMap links.

## The wall and the hours

The nine parts are one day. `src/lib/hours.ts` names the hours, `hourOfPart` gives a part its hour, and a page says which one it is with `data-hour`. `src/styles/hours.css` turns that into four colours: the ground, the ink, a softer ink and a hairline, by day and for a reader whose device asks for dark. The last part is night for everybody. `tests/colours.test.ts` measures the contrast of every pair.

On the home page the hour is `now`. `src/lib/hour-now.ts` works out the height of the sun from the clock, the time zone and the saved location if there is one. It runs as an inline script before the first paint, so it can't import anything, and it only asks for the one picture it needs.

The pictures in `public/wall` come from `node scripts/wall/render.mjs`, which takes about two minutes for each hour on a small machine:

- `hours.mjs` says where the sun stands at each hour. They're one day in December at 24.7 degrees north. Only the moon is June's: a full moon in December passes almost overhead, behind this wall, and never shines on it.
- `sky.mjs` works out the light and the sky for that sun or moon, at sixteen wavelengths.
- `room.mjs` lets that light into a room through two windows and bounces it around.
- `plaster.mjs` trowels a wall, stroke by stroke.
- `picture.mjs` lights the wall, and `develop.mjs` turns the light into a photograph.

There are three views. `wide` never moves, so that in the list of the nine parts you see the light cross the wall. `tall` is for phones. `long` stands beside a lesson and slides down as the page scrolls, by CSS alone, so the light shows how far you are. The files keep their names when they're made again, and browsers keep them for a week, so `TAKEN` in `Wall.tsx` goes up when that happens.

## Type

`src/lib/fonts.ts` loads four faces, all served from the site:

- **Proza Libre** for everything in Latin letters. `src/fonts/proza.py` builds it from the originals with three additions: opening quotes, the dotted letters that the translations of the Quran use, and the blessing on the Prophet at a size you can read.
- **Scheherazade New** for Arabic. It keeps every letter on its line and its vowels are large, which helps someone who has just learned the alphabet.
- **The font of the Madinah mushaf**, by the King Fahd Complex, for the Quran and nothing else. Its licence lets it be passed on but not changed, so the whole file is served. It needs its own spelling: `Quran` draws `mushaf.json` and gives a screen reader the stored text.

`src/styles/globals.css` clears Tailwind's own colours, sizes, radii and shadows and leaves a closed set. Arabic gets its face from `[lang="ar"]`, not from `:lang(ar)`, which would also match what's inside a verse and take the mushaf's letters away from it.

## The prayer positions

`src/components/figures/body.ts` draws one person of 170 cm in centimetres. Each pose has its joints, set with the usual shares of body height, and the outline over them. `tests/figures.test.ts` holds both to the lesson: the back level in the bow, seven parts on the ground in prostration and the elbows off it, the right hand over the left. From the side the figure faces right, so that the near arm is the right one. With folded hands it faces the reader, and `right` and `left` stand beside the arms, because a picture that faces you reads like a mirror. No drawing is mirrored on `/ar`. A step without a drawing is one where a drawing wouldn't show what it says.

## Adding a module

1. Add the content JSON under `src/data/content/` with `"verified": true` on every item. A ruling also needs `sources` and the date in `compared_with_books`. A work that isn't in `scholarly-works.json` yet goes there first, and a list of rulings under a new name goes in `RULING_LISTS` in `scripts/verify-citations.mjs`.
2. Add the module to `learning-path.json` with its lesson ids and minutes.
3. Add an accessor to `src/lib/content.ts` and a page under `src/app/[locale]/learn/<id>/`; a module made of an introduction and sections can render through `SectionedLesson`.
4. Give it an hour in `src/lib/hours.ts`, with its colours in `src/styles/hours.css` and its pictures from `scripts/wall`, and add the route to `src/app/sitemap.ts`.
5. If its rulings have notes, `src/lib/differences.ts` says which of them are about something else than a difference between scholars. The lesson puts "Scholars differ here" over all the others.

## Build and verification

- `npm run dev` runs the development server.
- `npm run build` runs `verify:i18n` and `verify:citations`, then prerenders every route in every locale.
- `npm run lint` and `npm run type-check` run ESLint and `tsc --noEmit`.
- `npm test` covers the streak, the next prayer, the qibla, the steps, the hour outside, the colours, the drawings, the drawn verses, the citation links and the build check on the content, on Node's own test runner.
- `node scripts/fetch-scripture.mjs --check` compares the stored Quran text with the published editions and exits 1 on a difference. A weekly workflow runs it.
- `node --experimental-strip-types scripts/list-citations.mjs` prints every citation with the address it links to.
- `ANALYZE=true npm run build` adds a bundle analyzer report.
