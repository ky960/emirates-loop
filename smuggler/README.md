# Smuggler

A daily word game: hide the word in plain sight across the gaps of a short phrase. See [HANDOVER.md](HANDOVER.md) for the full design.

**Play:** https://ky960.github.io/emirates-loop/smuggler/ (once this folder is on `main`).

`index.html` is the whole game in one file, so it also works as a Claude artifact or on any static host.

## Dictionary

Two word lists are embedded in `index.html` (and kept as `words.txt` and `core.txt` for reading):

- **words** (about 28,400): every word the player may type. SCOWL sizes 10–35 that are in wordfreq's top 50,000 English words, plus SCOWL 40–50 in the top 25,000, plus the original hand-written list (`tools/hand_words.txt`), plus common contractions without apostrophes (`dont`, `youre`). Offensive words, proper names and junk two-letter entries are removed.
- **core** (about 10,600): very common words only (the hand list plus SCOWL 10–20 in wordfreq's top 20,000). The solver uses it for the inspector's record, hints and the daily word check, so records come from words like "cot term", not "emo the".

A word that isn't in **words** is checked online: by Claude when the game is hosted on Claude, otherwise by the free dictionary at api.dictionaryapi.dev (404 = rejected; no answer = accepted).

To rebuild after changing the rules in `tools/build_words.py`:

```bash
npm pack wordlist-english && tar xzf wordlist-english-*.tgz   # SCOWL lists in ./package
pip install wordfreq
python3 smuggler/tools/build_words.py package
node smuggler/tools/solve-report.mjs        # check every pool word still has enough hidings
node --test "smuggler/test/*.test.mjs"
```

Credits: SCOWL by Kevin Atkinson (MIT-style licence) via the `wordlist-english` npm package; wordfreq by Robyn Speer (data CC BY-SA 4.0).
