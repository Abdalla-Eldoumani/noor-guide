# Noor Guide

Noor (نور) means light. Noor Guide is a small book of first lessons in Islam, set as a website, for new Muslims and for anyone who wants to know what Muslims believe and how they pray. It reads in English, Arabic and French.

![The first step of the prayer lesson in English, beside the same step in Arabic](docs/salah-en-ar.png)

You can read it at https://noor-guide-dusky.vercel.app

There are nine parts, and each one builds on the one before. They go from belief and the five pillars to wudu, the prayer step by step, six short surahs with audio, daily du'as, and what happens when a Muslim dies. There's also a glossary, and three tools for prayer times, the qibla and finding a mosque.

You don't need an account. Your progress stays in your browser.

## Checking the Quran text

This compares every verse the site stores with the edition it came from, and exits 1 if anything differs:

```bash
node scripts/fetch-scripture.mjs --check
```

```
8 passages and 6 surahs, 0 fields differ from the published editions, 108 already matched
0 unresolved
```

The Arabic comes from AlQuran Cloud (Uthmani script, for the passages the lessons cite) and quran.com (the simpler imla'i script, for the six surahs). The meanings are Saheeh International in English and Muhammad Hamidullah in French. GitHub runs the check every Monday.

The build doesn't go online. It compares the stored text with a hash saved for each passage, and it also stops if a citation has no entry in `src/data/hadith-mapping.json`, which records who narrated each hadith, the wording that was confirmed and its grading. Every citation on the site is a link, to quran.com for a verse and sunnah.com for a hadith.

## How it works

The lessons are JSON files in `src/data/content/`, with each text in all three languages, and nothing is generated when you open a page. Next.js builds every page ahead of time. The loader in `src/lib/content.ts` runs on the server only, so the browser gets the finished lesson and never the JSON.

Prayer times come from the AlAdhan API. The qibla is worked out on your device. Your location is rounded to two decimals, about a kilometre, before it's saved or sent anywhere.

`docs/ARCHITECTURE.md` goes further, and `docs/I18N.md` covers the three languages and how to add a fourth.

## What it doesn't have yet

No scholar has reviewed the rulings. The loader drops any list item without `verified: true`, but every item has it today, so it doesn't mean a scholar has looked. 115 rulings carry `needs_scholarly_review: true` and none has been signed off yet. The five lessons that hold them say so at the top, and `npm run verify:citations` prints how many are left.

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
