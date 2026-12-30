# Muntakhab Nisab

A star map for studying the Qur'an through Dr. Israr Ahmed's Muntakhab Nisab. Everything grows out of Surah Al-Asr.

The first visit opens with a short preface: what the course is, who put it together and who it is for. Then the surah is read phrase by phrase, and each branch grows out of its own words. Every lesson is one story to read from top to bottom. One Next button walks through the whole course in its original order: it turns the pages of a story, then opens the next lesson. Home and each branch show "Carry on" for coming back later. Under the map, "About this course" opens the preface again, and "Start over" clears the saved progress after asking once. The key words, verses, hadith and scholars are there for a closer look.

**To open it:** https://ansmou.github.io/muntakhab-nisab/

On a computer with the project, `npm run build` makes `dist/index.html`, one file that opens with a double click and works without the internet. Every push to `main` publishes the site by itself.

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
| `story` | The lesson itself, one entry per paragraph. Link a verse with `[words to touch](3:92)`, and list that verse in `quranCrossRefs` too. |
| `pillar` | Which words of Al-Asr light up while that paragraph is read: `iman`, `amal`, `haqq`, `sabr`, or several with spaces between. Leave it out for none. |
| `quranCrossRefs` | Every verse in the lesson, with `why` it is there. If the verse is already in `src/data/verses.json`, its number is enough. If not, add `arabic` and `english`. |
| `opensNext` | The `id` of the lesson that follows in the course, or `""` for the last one. The Next button and the numbers on the stars follow this. |
| `urdu` | Leave `""` until the Urdu version is built |
| `reviewed` | `true` once a scholar has checked it. This removes the "Draft" line. |

The order of lessons in the file is the order of stars on the branch. A new lesson also needs a place in the course: put its `id` in `opensNext` of the lesson before it, and the lesson after it in its own `opensNext`. If you forget, the build tells you.

## Commands

- `npm install`: once, on a new computer
- `npm run dev`: see changes live while editing
- `npm run check`: check the lessons file only
- `npm run build`: check, then make `dist/index.html`
- `npm test`: use the built app in Chrome at phone and desktop size

## Where things are

- `src/data/lessons.json`: all the words, the preface (`preface`) and the opening (`root`, then `opening`)
- `src/data/verses.json`: the text and meaning of every linked verse
- `src/map/`: the stars, the lines and the camera. `timing.js` holds every animation speed.
- `src/panel/`: the open lesson
- `src/ui/Preface.jsx` and `src/ui/Opening.jsx`: the preface and the opening
- `src/ui/HomeFoot.jsx`: the buttons under the map, with "Start over"
- `src/lib/progress.js`: saving, on this device only for now

## Sources

- Arabic: Uthmani text from api.alquran.cloud
- English meanings: Pickthall (public domain), put into plain modern English
- The stories follow Dr. Israr Ahmed, *Mutala-e-Quran-e-Hakeem ka Muntakhab Nisab*, parts 1 and 2 (data.quranacademy.com), retold in new words
- Dr. Israr Ahmed, *Bayan ul Quran*, and Ibn Kathir (abridged): from quran.com
- Maududi, *Towards Understanding the Quran*: islamicstudies.info
- Nouman Ali Khan: bayyinah.com
- Hadith: sunnah.com, retold in brief. Follow the number for the full wording.

Every story and explanation is a draft until a scholar has checked it.
