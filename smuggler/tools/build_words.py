#!/usr/bin/env python3
"""Build Smuggler's everyday-word dictionary and embed it in smuggler/index.html.

Sources
  * SCOWL (Spell Checker Oriented Word Lists) by Kevin Atkinson, sizes 10-50,
    English + American + British spellings, via the npm package
    `wordlist-english`. Licence: MIT-like (see SCOWL's Copyright file).
  * wordfreq by Robyn Speer, top 50,000 English words. Data licence: CC BY-SA 4.0.

Rules
  * A word must be in SCOWL and common enough in wordfreq:
      SCOWL sizes 10-35 (common)  -> in the top 50,000
      SCOWL sizes 40-50 (rarer)   -> in the top 25,000
  * Lowercase a-z only (SCOWL keeps proper names capitalised, so they drop out).
  * Two-letter words come from a short hand-checked list; single letters are a and i.
  * The hand-written list from the original build is kept as a supplement
    (minus its REMOVE words), so nothing she could type before stops working.
  * Contractions are added without apostrophes, because the game strips them
    ("don't" is read as "dont").
  * Offensive words are blocked so they never show up as hints or records.

Two lists come out:
  * words  (words.txt, <script id="words">): everything she may type.
  * core   (core.txt,  <script id="core">):  very common words only, used by the
    solver for the inspector's record, the hints and the daily word check, so the
    record isn't set by stray words like "emo" or "eta". It is the original
    hand-written list plus SCOWL sizes 10-20 that are in wordfreq's top 20,000.

Usage
  npm pack wordlist-english && tar xzf wordlist-english-*.tgz   # gives ./package
  pip install wordfreq
  python3 smuggler/tools/build_words.py path/to/package
"""
import json, re, sys, pathlib

from wordfreq import top_n_list

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parent
PKG = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else "package")

# Two-letter words for the core list (the original hand list's set).
CORE_TWO = set("am an as at be by do go he if in is it me my no of oh ok on or ox so to up us we".split())

TWO = set("am an as at be by do go he hi if in is it me my no of oh ok on or ox so to up us we "
          "ad ah ax eh ex ha ma pa pi uh um yo ow".split())

CONTRACTIONS = set("""dont cant wont isnt arent wasnt werent didnt doesnt hasnt havent hadnt
couldnt wouldnt shouldnt mustnt neednt aint im ive youre youve youll youd theyre theyve theyll
theyd weve whos whats wheres hows thats theres heres lets shes hes itll thatll wholl""".split())

# Words that are fine in the old hand list but should not be in the game at all.
REMOVE = set("ken lea thy oft tic sup maw pus minster koalas sauces snorer hookah ado cur ply sty hob".split())

# Rare or odd words that slip through both filters. Add to this when she meets one.
RARE = set("""chaparral dimer hoodoo bushings gs cs ks ls ms rs ts es""".split())

# Offensive words: never valid, never used for hints or the inspector's record.
BLOCK = set("""fuck fucks fucked fucker fuckers fucking motherfucker shit shits shitty shitting
bullshit cunt cunts cock cocks dick dicks prick pricks twat twats wank wanker wankers bitch
bitches bitchy bastard bastards whore whores slut sluts piss pissed pissing arse arsehole
asshole assholes nigger niggers nigga faggot faggots fag fags dyke dykes retard retards
retarded spastic spaz tranny chink chinks gook gooks kike kikes spic spics wetback paki
pakis coon coons darkie raghead towelhead honky cracker crackers dago wop wops jap japs
porn porno rape raped rapes rapist rapists ejaculate ejaculation orgasm orgasms clitoris
penis penises vagina vaginas boob boobs tit tits titty dildo dildos semen erection
masturbate masturbation horny hellhole""".split())

def scowl(levels):
    out = set()
    for variant in ("english", "american", "british"):
        for lvl in levels:
            for w in json.loads((PKG / f"{variant}-words-{lvl}.json").read_text()):
                if re.fullmatch(r"[a-z]+", w):
                    out.add(w)
    return out

def main():
    top50 = set(top_n_list("en", 50000))
    top25 = set(top_n_list("en", 25000))
    words = (scowl([10, 20, 35]) & top50) | (scowl([40, 50]) & top25)
    words = {w for w in words if len(w) > 2 or w in TWO or w in ("a", "i")}

    hand = set((ROOT / "tools" / "hand_words.txt").read_text().split())
    words |= {w for w in hand if len(w) > 2 or w in TWO or w in ("a", "i")}
    words |= CONTRACTIONS
    words -= REMOVE | RARE | BLOCK

    top20 = set(top_n_list("en", 20000))
    core = (scowl([10, 20]) & top20) | hand
    core = {w for w in core if len(w) > 2 or w in CORE_TWO or w in ("a", "i")}
    core = (core - REMOVE - RARE - BLOCK) & words

    page = (ROOT / "index.html").read_text()
    for name, ws in (("words", words), ("core", core)):
        ordered = sorted(ws, key=lambda w: (len(w), w))
        (ROOT / f"{name}.txt").write_text("\n".join(ordered) + "\n")
        m = re.search(r'(<script id="%s" type="text/plain">)(.*?)(</script>)' % name, page, re.S)
        if not m:
            sys.exit(f"<script id={name}> block not found in index.html")
        page = page[:m.start(2)] + " ".join(ordered) + page[m.end(2):]
        print(f"{name}: {len(ordered)} words")
    (ROOT / "index.html").write_text(page)

if __name__ == "__main__":
    main()
