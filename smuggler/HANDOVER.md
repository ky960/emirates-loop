# Smuggler: Handover for Claude Code

Last updated: 29 Nov 2026

## 1. What this is

Smuggler is a solo, daily word game, built as a mobile-first web app for one player (the owner's wife). It is a private app, not a public product.

The player is a smuggler with three crates on a truck at night. At a border checkpoint, an officer asks what is in each crate. The word to smuggle (for example CAT) appears on screen, and the player answers in a short everyday phrase that hides the word across the gaps between words, so it is in plain sight but no one notices it. For example, "magi**c at**tic" hides CAT.

A working version exists as one self-contained file, `index.html` (about 60 KB). It is supplied alongside this document and is the reference implementation. This document describes everything it does, so the game can be rebuilt, refactored, tested and deployed.

### Background (for context only)

An earlier idea, Shapeshifter (turn a tiny object into a huge one, one letter edit at a time), was dropped after analysis. Valid chains were too rare, because spelling has nothing to do with size, and sizes caused disputes. Smuggler replaced it. Do not mix the two.

## 2. Core loop

1. **The road (home screen).** It's night and the truck approaches the checkpoint. Progress bars show the three crates.
2. **The checkpoint.** The officer asks "Evening. What's in crate one?" The word's tiles pop in, and a clock starts.
3. **The answer.** The player types 2 to 5 words. Live checks show whether the answer follows the rules. A hint is available for −5.
4. **The inspection.** A flashlight beam sweeps the phrase and the hidden letters light up. The officer replies, and the barrier lifts (WAVED THROUGH) or stays down (SEIZED). A score breakdown and rating follow.
5. Repeat for crates two and three.
6. **The summary.** The night's haul, the total score, the inspector's best hidings, and a countdown to the next shipment at local midnight.

Each calendar day has exactly **3 words**: easy, medium and hard. The words come from the date, so every player gets the same three on a given day. Once all three crates are done, the game waits for tomorrow; there is no practice mode yet.

## 3. Rules

A phrase is valid for target T when all of the following hold:

1. **Words:** 2 to 5 words after tokenizing (see 3.1).
2. **No single word contains T.** "cats rule" is caught for CAT, and so is "lottery" for OTTER.
3. **T crosses at least one gap.** T must appear in the joined letters (spaces removed) at a position that spans two or more words.
4. **At least one end of T is buried.** The match must start inside a word or end inside a word, not exactly on word boundaries at both ends. "cat nap" is too neat for CATNAP.
5. **Every word is an everyday English word:** no names, abbreviations or rare words. The check is described in section 6.
6. **No repeats:** the exact phrase can't already be in the player's vault.

Punctuation is ignored, and a hyphen counts as a space.

### 3.1 Tokenizing

- Lowercase everything.
- Replace `- – — _ /` with spaces.
- Remove apostrophes (`' ’`).
- Replace any other non-letter with a space.
- Split on whitespace and drop empty tokens.

### 3.2 Choosing the occurrence

T may appear more than once. Among the occurrences that cross a gap, use the best one by `gaps*10 + buried*5`.

- **gaps** = (index of the word holding T's last letter) − (index of the word holding T's first letter).
- **buried** = (1 if T starts after the start of its first word) + (1 if T ends before the end of its last word).

If every crossing occurrence has buried = 0, the reason is `unburied`.

### 3.3 Failure reasons and officer lines

Each failure costs one scan. There are 3 scans per crate, and losing all 3 seizes the crate.

| Reason | Officer says | Note shown to the player |
| --- | --- | --- |
| short | Talk to me. One word won't do. | Use at least 2 words. |
| long | That's a speech. Keep it short. | Use at most 5 words. |
| inside | "<word>"? I can see exactly what that is. | T sits inside one word. |
| missing | That's not what the manifest says. Again. | T isn't hidden in your answer. |
| unburied | Too neat. Sounds rehearsed. | One end of T must cut into a word. |
| unknown | "<word>"? Never heard of it. Try again. | Not an everyday word: … |
| repeat | Heard that one before. Again. | Already in your vault. Find a new hiding place. |

**The first valid answer passes the crate.** This was a deliberate change from an earlier "best of three scans" idea, because retrying after the officer has waved you through doesn't fit the story.

## 4. Time

| Level | Clock |
| --- | --- |
| Easy | 60 s |
| Medium | 90 s |
| Hard | 150 s |

- The clock starts when the crate opens. The open time is saved, so reloading the page doesn't reset it.
- Hints don't pause the clock.
- Time is judged at the moment the player submits. While Claude is checking the answer, the clock display freezes, but the check counts against the time already used at submission. If that already exceeds the limit, the crate is seized.
- When the clock reaches 0, the crate is seized.
- The clock turns amber and blinks at 15 seconds or less.
- **Relaxed mode** (a toggle on the home screen, saved): no clock, no time bonus, no time seizures.

## 5. Scoring

### Stealth (structural, used for ratings)

```
stealth = 10 + 10 × gaps + 5 × buried − padding
padding = (total letters in the phrase) − (length of T)
```

### Crate score

```
crate score = max(0, stealth + naturalness + time bonus + hint)
```

- **Naturalness:** +10 if Claude rates the phrase natural (2), +5 if odd but readable (1), 0 otherwise or when it can't be checked.
- **Time bonus:** floor(seconds left ÷ 5). Always 0 in Relaxed mode.
- **Hint:** −5 if the hint was used on that crate.
- A seized crate scores 0.

### Night total

The night total is the sum of the three crate scores, plus 10 if all three crates were cleared.

### Ratings (per cleared crate)

Ratings compare stealth only, without naturalness or time, against the inspector's record:

- **Ghost:** stealth ≥ record.
- **Smooth:** stealth ≥ 0.7 × record.
- **Cleared:** anything else that passed.

### Worked examples

| Phrase | Target | Stealth |
| --- | --- | --- |
| hot terrace | OTTER | 10 + 10 + 10 − 5 = 25 |
| magic attic | CAT | 10 + 10 + 10 − 7 = 23 |
| span the rest | PANTHER | 10 + 20 + 10 − 4 = 36 |
| opera venue | RAVEN | 25 |

## 6. Word checking

### 6.1 Built-in list

The built-in list is a hand-written list of about 3,950 everyday English words: lowercase, 1 to 7 letters, no names, with `a` and `i` as the only single letters.

- It is embedded in the page as `<script id="words" type="text/plain">`.
- A small `REMOVE` set strips a few rare words at load (ken, lea, thy, oft, tic, sup, maw, pus, minster, koalas, sauces, snorer, hookah, ado, cur, ply, sty, hob).
- The list is the weakest part of the build. **Replace it** with a frequency-filtered list, for example SCOWL size 35 to 50 intersected with the top 30–50k words of a frequency list such as wordfreq, with proper nouns removed. Keep the rare-word filter. Check each source's licence.

### 6.2 Words not in the list (Claude-hosted mode)

The page calls Claude through the platform's `sample` capability: one call per submitted answer that passed every local check, with `modelTier: "quick"` and a 15-second timeout.

The prompt asks Claude to:
- judge each unknown word as a real everyday word, or not;
- rate the phrase's naturalness as 0, 1 or 2;
- write a one-line officer reply of at most 12 words that never mentions the target.

The exact prompt is in `askClaude()` in `index.html`. The expected reply is JSON only:

```json
{"words":{"<word>":true},"natural":2,"reply":"Fine-sounding cargo. On you go."}
```

- Any reply that contains the target is discarded, and a stock line is used instead.
- Words Claude approves are added to `state.extra`, which is saved, so they pass locally next time.
- If Claude is unavailable, refuses, or times out, unknown words are accepted, naturalness counts as 0 and is marked "not checked", and the officer uses a stock line.

### 6.3 Standalone mode (any static host)

Without `window.claude`, each unknown word is looked up at `https://api.dictionaryapi.dev/api/v2/entries/en/<word>` with a 6-second timeout. A 404 means the word is rejected; any other response or a network error means it is accepted.

There's no naturalness rating in this mode, so that bonus is always 0. The service also accepts some rare words.

**Improvement to make:** a self-hosted naturalness check, for example a compressed table of common word pairs (bigrams) from a corpus, shipped as a static file, giving +5 per common adjacent pair.

## 7. Inspector's record and daily words

### 7.1 Solver

1. Build two indexes over the dictionary: `byEnd[suffix] → words` and `byStart[prefix] → words`, for every suffix and prefix of every word.
2. **Two-word hidings:** for each split `T = L + R` (both parts non-empty), pair every word ending in L with every word starting with R. Run each candidate through `analyse()` and keep only valid ones in which every word is in the dictionary.
3. **Three-word hidings** (only after all two-word ones): `T = L + M + R`, where M is a whole dictionary word of at least 2 letters.
4. Cap each stage at 3,000 results. Sort by stealth, highest first. Record `twoCount`, the number of two-word hidings.
5. **The record** is the stealth of the best two-word hiding. Three-word results inflate scores with nonsense ("or a vent"), so they're excluded.

Solving all ~100 targets takes about 250 ms in Node.

### 7.2 Daily selection

- **Seed:** the string `"smuggler-" + YYYY-MM-DD`, using the device's local date. From 2026-11-30 the prefix carries a salt (see `pickDay()` in `index.html`), so every day from then on got a fresh draw.
- **Random generator:** an FNV-1a hash of the seed, then xorshift.
- For each level (easy, medium, hard), shuffle that level's pool with Fisher–Yates and take the first target whose `twoCount` reaches the minimum: 12 for easy, 8 for medium, 4 for hard.

### 7.3 Target pools (all tested as solvable with the current list)

- **Easy:** cat ant bee owl emu elk eel ram hen cod ape bat fox pig rat gem map cup hat key
- **Medium:** otter raven seal swan hare toad crab lion mole newt goat deer moth wasp eagle camel horse mouse zebra llama panda shark heron robin finch pearl amber crown clock coin ring lamp vase boat drum kite rose wand bell
- **Hard:** beaver badger ferret rabbit weasel monkey salmon panther ostrich pepper button hammer parcel castle garden ladder needle pillow velvet goblin dragon sailor pickle tomato potato marble locket barrel cannon ribbon napkin mitten anchor feather hornet kitten tailor hunter

Words removed for having too few hidings include: wolf snake whale squid gecko piano parrot falcon turtle walrus pigeon penguin dolphin octopus giraffe compass violin. A bigger dictionary may bring some back. Re-run the solver after any change to the list.

### 7.4 Hint

Once per crate, for −5. It takes the gap used by the best two-word hiding and shows up to 4 words ending in the left part and up to 4 starting with the right part, taken only from valid two-word hidings for that gap. Example: "TRY THE GAP HORN|ET · Ends in …horn: thorn, horn · Starts et…: ethics".

## 8. Screens

| Screen | Contents |
| --- | --- |
| Road | Night scene (stars, moon, hills, dashed road, glowing booth, striped barrier, rumbling truck with three crates); date line; title; three progress bars; main button (Pull up to the barrier / Pull up again / See tonight's haul); How to play; Your vault; Relaxed mode toggle; Reset tonight's progress (two taps within 4 s); status line |
| Checkpoint | Officer scene (lit booth window, officer in peaked cap, swinging flashlight); officer speech bubble typed out letter by letter; crate card with "CRATE n OF 3 · LEVEL", letter tiles popping in one by one, clock; answer field; live checks; hint button and hint box; scans left; Say it button (shows "The officer is listening…" while checking) |
| Inspection | The phrase in the player's amber speech bubble, with hidden letters lit after a white beam sweeps across; officer reply; barrier that lifts on a pass; stamp (WAVED THROUGH in amber, SEIZED in red); score breakdown rows; crate score with rating; record line ("Inspector's record for X: n stealth. Your hiding: m."); progress bars; Drive on / See tonight's haul |
| Summary | Night score; table of target, phrase, rating and score per crate (+10 row if all three cleared); the inspector's best two-word hidings with their scores; countdown to local midnight; Back to the road |
| Dialogs | How to smuggle (rules); Your vault (every phrase, newest first, with target and date) |

Officer questions: "Evening. What's in crate one?", "And crate two?", "Last one. What's in this crate?". If a crate is reopened after a failed scan: "Well? I'm waiting."

Stock pass lines, where {P} is the phrase with a capital first letter: "{P}, eh? Off you go." · "Hm. {P}. Fine, move along." · "{P}? Odd cargo. Go on." · "Right. {P}. Next."

Seized lines: on timeout, "Too slow. Pull over, crate's mine."; when out of scans, "Enough. I'm opening this crate."

## 9. Visual design

- **Mood:** a customs dock at night, wry and a little tense.
- **Colours:** background `#0F1B2D`, deep `#0B1524`, panel `#172741`, line `#2A3D5C`, ink `#EAF0F7`, muted `#9FB0C8`, amber `#FFB020` (dark edge `#A86E00`), crate `#C98A1A`, red `#E5484D`. One dark palette in both light and dark themes.
- **Fonts** (Google Fonts): Syne 700/800 for titles and big numbers, IBM Plex Mono 500–700 for manifests, tiles and speech, Inter 400–700 for body text.
- **Layout:** one phone-width column (max 460 px, centred on desktop); scene on top, the turn below, the main action low on the screen.
- **Motion:** truck rumble, road dashes moving, booth glow, swinging flashlight, typewriter speech, tiles popping in, beam sweep, letters lighting up, stamp slam, barrier lift, shake on failure. All of it is off under `prefers-reduced-motion`.
- **Accessibility:** real buttons, a label on the input, `aria-live` on the officer bubbles, `role="img"` with labels on scenes, 44 px or larger touch targets, visible focus rings.
- **Design mockups:** there are design canvases for "Smuggler Mockup" (game screens, plus the story row of Road, Checkpoint, Answer and Inspect) and an older one for Shapeshifter. They're private to the owner, so ask for screenshots if needed.

## 10. Saved data

There is one state object:

```js
{
  days: {
    "YYYY-MM-DD": {
      crates: [{ target, level, phrase, status: "cleared"|"seized", stealth, nat, tb, hint,
                 score, rating, gaps, buried, padding, reply, checked, left, why }],
      total, done,
      open: { i, start /*ms*/, scans, hint }   // the crate currently open
    }
  },
  vault: [{ phrase, target, date }],
  extra: ["words approved by Claude"],
  relaxed: false
}
```

- It is always saved to `localStorage["smuggler"]`.
- **Claude-hosted mode** also uses the `db` and `user` capabilities: document `data/users/<user id>/state`, written whole after each change, one write at a time.
  - On load: read it with a 10-second timeout notice, merge it, and if this device has more crates done today, keep this device's day.
  - Declared rules: `{"db":{"rules":[{"path":"","read":"interact","write":"admin"},{"path":"data/users/{self}","write":"interact"}]},"user":{},"sample":{}}`.
- **Reset tonight's progress** deletes `days[today]` and removes today's vault entries. Earlier days and `extra` are kept.

## 11. Hosting

### 11.1 On Claude (current)

The game is published as a private artifact, `index.html` with the capabilities above. The owner shares it from its page. The player needs:
- a Claude account, signed in;
- Contributor access, for saving across devices (otherwise progress stays on her device);
- to allow the Claude calls on first use.

On the platform, outside network calls are blocked, which is why `sample` is used rather than a dictionary API.

### 11.2 Standalone (to deploy)

The same file works on any static host: Netlify, GitHub Pages, Cloudflare Pages. With no `window.claude`, the game falls back to the dictionary service and saves only in the browser.

- **Privacy:** these hosts are public to anyone with the link. Use an unguessable address, or Cloudflare Access (free) to restrict the site to her email.
- **Suggested deploy:** a GitHub repository holding `index.html`, with GitHub Pages or Cloudflare Pages connected to it.

## 12. Suggested repository layout (for the refactor)

```
src/
  engine.js     tokenize, analyse, stealth, makeIndex, solve, pickDay, pools (pure, no DOM)
  words.txt     the dictionary (build step embeds it, or fetch it as a static file)
  app.js        screens, timer, storage, Claude/dictionary adapters
  styles.css
  index.html
test/
  engine.test.js
  e2e.spec.js   (Playwright, phone viewport)
scripts/
  build.js      inline everything into dist/index.html (one file for hosts that need it)
  solve-report.js  print solvable targets per level after a dictionary change
```

Keep the engine pure so it runs both in Node and in the browser.

## 13. Test cases (all pass on the current engine)

| Phrase | Target | Expected |
| --- | --- | --- |
| hot terrace | otter | ok, stealth 25 |
| magic attic | cat | ok, stealth 23 |
| Magic-attic! | cat | ok, stealth 23 (punctuation and hyphen) |
| span the rest | panther | ok, stealth 36 |
| opera venue | raven | ok, stealth 25 |
| lottery win | otter | inside |
| cat nap | catnap | unburied |
| hello | cat | short |
| a b c d e f | cat | long |
| the sea lingered | seal | ok, stealth 15, unknown = [lingered] with the current list |

A full simulated night was also checked: an `inside` failure, a Claude-rejected word, a time-out seizure, a hint, a Ghost rating, the summary total and the reset. Repeat that as an end-to-end test in a real browser at a phone size.

## 14. Known gaps and next steps (in priority order)

1. Replace the hand-written word list with a properly sourced everyday list (6.1), then re-run the solver report and update the pools.
2. Build the standalone naturalness check from common word pairs (6.3), so scores match across hosting modes.
3. Test in real browsers: iOS Safari and Android Chrome. The page has only been checked with a stand-in for a browser.
4. Customs mode (designed, not built): the reverse game, where the player finds a hidden word in a given phrase ("The sea lingered on the rocks" hides SEAL). 30 s per phrase, 5 phrases per round, any word in the category counts, +5 for the longest, a hint reveals the first letter for −5. Phrases must be generated and checked by program.
5. A "caught" scene with its own illustration (officer frowning, crate opened), in place of the text-only failure.
6. Optional themed crates ("Hide OTTER in a menu item"), as a bonus she judges herself that doesn't count toward ratings.
7. A practice night (random seed) for after the daily shipment, if she wants more than three words a day.
8. A preview image for the share card (the platform doesn't make one for pages that use saved data).
9. **Time zones:** "today" uses the device's local date, so travelling across midnight can give a different shipment. That's acceptable for one player; just document it.

## 15. Things not to change without asking the owner

- Exactly three words per day: easy, medium, hard.
- The checkpoint story framing, where the answer to the officer is the hiding phrase.
- The rules in section 3, including the minimum of 2 words.
- The first valid answer passing the crate.
- The look and feel in section 9.
