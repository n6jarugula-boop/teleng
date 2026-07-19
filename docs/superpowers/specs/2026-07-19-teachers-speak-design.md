# TelEng v3 — Teachers speak (Telugu TTS voices for Arjun & Siddhu)

## Decisions (user-approved)
- Voice source: device TTS only — no recorded clips, no shipped audio assets.
- What they say aloud: their Telugu bubble encouragements (on each lesson phrase) + praise
  (good pronunciation, lesson finish). English lesson phrases keep the male/female
  settings voice, untouched.

## Design
- **logic.js** (pure, tested): `pickTeluguVoice(voices)` — first `te-*` voice, local
  (offline) preferred, null when none; `speechText(s)` — strips HTML tags and emoji from
  bubble strings so TTS reads only Telugu text and punctuation.
- **app.js**: `teacherSpeak(text, teacher, imgId)` — Telugu utterance with per-teacher
  character (arjun pitch 1.25/rate 1.0, siddhu pitch 1.05/rate 0.95); toggles `.talking`
  on the avatar via onstart/onend; returns false when no Telugu voice so callers fall back.
  Call sites: `showPhrase` (bubble), `listen()` success (falls back to English
  "Excellent!"), `finishLesson` (speaks the on-screen praise, falls back to
  "Very good! Well done!").
- **index.html**: `.avatar.talking` pulse animation (scale + teal glow), CSS only.
- **sw.js**: VERSION → v7.

## Fallback rules
No Telugu voice installed → teacherSpeak is a no-op returning false; bubbles stay
text-only; praise falls back to today's English TTS. The app is never worse than v2.
iPhone needs the one-time Telugu voice download: Settings → Accessibility →
Spoken Content → Voices → Telugu (Geeta).

## Testing
Unit: pickTeluguVoice (present/absent/empty/local-preferred), speechText (tags+emoji
stripped, Telugu kept). Manual iPhone: install Geeta, teachers sound distinct, avatar
pulses while speaking, silence-fallback verified with voice removed.
