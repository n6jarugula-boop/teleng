# TelEng v2 — Supernova-inspired polish + 30 phrases/level

**Reference:** https://www.getsupernova.ai/ — borrowed its polish (gradients, soft shadows, progress indicators, motion), not its dark palette.

## Decisions (user-approved)
- Light, high-contrast palette kept — readability for Amma wins every conflict with aesthetics.
- 30 phrases per level (was 20). ~30 min/level; existing learn-5/quiz-5 chunking absorbs the growth, no flow change.
- Quiz stays 1-per-phrase. No mid-lesson resume (YAGNI).

## Changes
1. **lessons.js** — +10 phrases per level, same `{en, say, te}` schema, themed to each level. 200 → 300 total.
2. **index.html (CSS only)** — gradient page background, gradient primary/amber/mic buttons with soft shadows, bordered rounded cards, screen-entrance and correct-answer animations, per-card progress bar styles. Font sizes unchanged.
3. **app.js** — lesson cards render a score-based progress bar under the status line. No other behavior changes.
4. **sw.js** — cache VERSION bumped to v6 so installed PWAs pick up the update.
5. **test_logic.js** — per-level assertion now 30 phrases; added unique-`en`-per-level check (unique-`te` already existed).

## Testing
`node test_logic.js` (quiz generation over all 300 phrases, data sanity, voice picking) + manual checklist on iPhone.
