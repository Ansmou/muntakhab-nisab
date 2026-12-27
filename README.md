# Muntakhab Nisab

A star map for studying the Qur'an through Dr. Israr Ahmed's Muntakhab Nisab. Everything grows out of Surah Al-Asr.

**To open it:** double-click `dist/index.html`. It works without the internet.

## Add a lesson

You only touch one file: `src/data/lessons.json`.

1. Open `LESSON-TEMPLATE.json` and copy all of it.
2. In `src/data/lessons.json`, find the last lesson of the branch you want. Click after its closing `}`, type a comma, and paste.
3. Fill in the words between the quote marks. Copy the Arabic from [quran.com](https://quran.com) or [tanzil.net](https://tanzil.net), so no letter is mistyped.
4. Run `npm run build`. If something is missing, it tells you which lesson and what to fix.
5. Open `dist/index.html`. The new star is on the map.

The star, its line, its number, search, the lesson count and the breadcrumb all appear by themselves.

### What the less obvious fields do

| Field | What to write |
|---|---|
| `id` | A short name in small letters with dashes. Never change it later: your progress is saved under it. |
| `branch` | `iman` (Faith), `amal` (Good deeds), `haqq` (Truth) or `sabr` (Patience) |
| `mapPath` | `Al-Asr > Good deeds > Your title`. This is the breadcrumb. |
| `status` | `open` for a new lesson |
| `opensNext` | The `id` of the lesson that follows, or `""` |
| `urdu` | Leave `""` until the Urdu version is built |
| `reviewed` | `true` once a scholar has checked it. This removes the "Draft" line. |

The order of lessons in the file is the order of stars on the branch. When you add a lesson at the end, also put its `id` in `opensNext` of the lesson before it.

## Commands

- `npm install`: once, on a new computer
- `npm run dev`: see changes live while editing
- `npm run check`: check the lessons file only
- `npm run build`: check, then make `dist/index.html`
- `npm test`: use the built app in Chrome at phone and desktop size

## Where things are

- `src/data/lessons.json`: all the words
- `src/map/`: the stars, the lines and the camera. `timing.js` holds every animation speed.
- `src/panel/`: the open lesson
- `src/lib/progress.js`: saving, on this device only for now

## Sources

- Arabic: Uthmani text from api.alquran.cloud
- English meanings: Pickthall (public domain), put into plain modern English
- Dr. Israr Ahmed, *Bayan ul Quran*, and Ibn Kathir (abridged): from quran.com
- Maududi, *Towards Understanding the Quran*: islamicstudies.info
- Nouman Ali Khan: bayyinah.com
- Hadith: sunnah.com, retold in brief. Follow the number for the full wording.

Every explanation is a draft summary until a scholar has checked it.
