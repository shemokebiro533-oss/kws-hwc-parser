# KWS HWC Alert Parser — COM 316 Assignment 2 (Group B, Case B8)

Client-side NLP + Expert System + 3D A-Frame visualization for Kenya Wildlife Service
Human–Wildlife Conflict alert triage.

## Run

    npx serve .
    # open http://localhost:3000

(JSON is fetched, so a local HTTP server is required — do not open file:// directly.)

## Structure

- `index.html` — A-Frame scene + UI overlay
- `js/NLPEngine.js` — tokenizer, stemmer, POS, NER, negation, TF-IDF/Jaccard
- `js/InferenceEngine.js` — forward chaining, MYCIN CF, fuzzy threat, conflict resolution
- `js/DuplicateClusterer.js` — Jaccard duplicate clustering
- `js/components/` — A-Frame bridge components (xai-hud, wildlife-spawner, dispatch-animator)
- `data/kb.json` — 30 IF–THEN rules with Certainty Factors
- `js/main.js` — bootstrap + scene furniture + input wiring

## Viva checklist

Each member must be able to:
1. Add a new lexicon entry (e.g. `kifaru` = rhino) in `NLPEngine.js` SPECIES.
2. Add a new rule in `kb.json` (e.g. R31 for rhino).
3. Explain CF combination (MYCIN) and conflict resolution.
4. Trace a fired rule from token → NER → rule → 3D marker in the XAI HUD.