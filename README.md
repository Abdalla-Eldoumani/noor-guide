# Noor Guide

Noor (نور) means light. Noor Guide is a set of first lessons in Islam, for new Muslims and for anyone who wants to know what Muslims believe and how they pray. It reads in English, Arabic and French.

![One step of the prayer on a phone, in English and in Arabic: the drawing, what to do, and what to say](docs/salah-en-ar.png)

You can read it at https://noor-guide-dusky.vercel.app

There are nine parts, and each one builds on the one before. They go from belief and the five pillars to wudu, the prayer step by step, six short surahs with audio, daily du'as, and what happens when a Muslim dies. There's also a glossary, and three tools for prayer times, the qibla and finding a mosque.

Wudu and the prayer can also be gone through one step at a time, with the phone beside you. Each step fills the screen, the screen stays on, and a tap on the lower half goes on.

The light on the walls is one day, from before dawn to a lamp at night, and each part has its hour. On the home page it's the hour outside where you are.

You don't need an account. Your progress stays in your browser.

## Checking the Quran text

This compares every verse the site stores with the edition it came from, and exits 1 if anything differs:

```bash
node scripts/fetch-scripture.mjs --check
```

```
8 passages and 6 surahs, 0 fields differ from the published editions, 109 already matched
0 unresolved
```

The text comes from quran.com. The Arabic is in the Uthmani script for the passages the lessons cite and in the simpler imla'i script for the six surahs. What you see is drawn in the font of the Madinah mushaf, from the spelling that quran.com keeps for that font, and a screen reader gets the stored text. The meanings are Saheeh International in English and Muhammad Hamidullah in French. GitHub runs the check every Monday.

The build doesn't go online. It compares the stored text with a hash saved for each passage. It also stops if a citation has no entry in `src/data/hadith-mapping.json`, which records who narrated each hadith, the wording that was confirmed, and who graded it when it isn't from al-Bukhari or Muslim. Every citation on the site is a link, to quran.com for a verse and sunnah.com for a hadith.

## How it works

The lessons are JSON files in `src/data/content/`, with each text in all three languages, and nothing is generated when you open a page. Next.js builds every page ahead of time. The loader in `src/lib/content.ts` runs on the server only, so the browser gets the finished lesson and never the JSON.

The pictures of the wall are made by a script, `scripts/wall/render.mjs`. It works out the daylight for each hour, lets it into a room through two windows, and takes the picture. The prayer positions are drawn from the joints up in `src/components/figures/body.ts`, and a test holds them to what the lesson says.

Prayer times come from the AlAdhan API. The qibla is worked out on your device. Your location is rounded to two decimals, about a kilometre, before it's saved or sent anywhere.

`docs/ARCHITECTURE.md` goes further, and `docs/I18N.md` covers the three languages and how to add a fourth.

## What it doesn't have yet

No scholar has reviewed the rulings. On December 27, 2026 all 115 were compared with books of fiqh: al-Mulakhkhas al-Fiqhi by Salih al-Fawzan, the Kuwaiti encyclopedia of fiqh, and books of the four schools. Each ruling names the volume and page in its `sources`, with a link to the page, and the build stops if one has none. That's a comparison with books, not a scholar's signature, and the five lessons that hold rulings say so at the top.

Every hadith has been opened on sunnah.com under the number the site gives. When a new one is added, `npm run verify:citations` says how many still have to be.

Most of the English and French for the hadith, the du'as and the words of the prayer is the project's own translation. The site marks it that way.

The content follows Sunni Islam. Where the schools of law differ, the lesson says so.

## Running it

You need Node 22.6 or newer.

```bash
git clone https://github.com/Abdalla-Eldoumani/noor-guide.git
cd noor-guide
npm ci
npm run dev
```

Then open http://localhost:3000. Arabic is at `/ar` and French at `/fr`.

Before a pull request, run `npm run lint`, `npm run type-check`, `npm test` and `npm run build`.

There are no keys to set. `NEXT_PUBLIC_SITE_URL` changes the address used in the sitemap and the page metadata if you host it somewhere else.

## License

[MIT](LICENSE)
