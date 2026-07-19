// Pure logic — no DOM, testable in node.

// ponytail: name-list heuristic for voice gender; Web Speech API exposes no gender field.
const FEMALE = ['samantha','victoria','karen','moira','tessa','fiona','veena','zira','susan','hazel','catherine','martha','serena','kathy','female','woman'];
const MALE = ['daniel','alex','fred','aaron','arthur','gordon','david','mark','james','oliver','rishi','ralph','albert','male','man'];

function voiceGender(name) {
  const n = String(name).toLowerCase();
  if (FEMALE.some(w => n.includes(w))) return 'female';
  if (MALE.some(w => n.includes(w))) return 'male';
  return null;
}

// Pick best English voice for preferred gender. Never returns null if any en-* voice
// exists — the app must never go silent because a gendered voice is missing.
function pickVoice(voices, pref) {
  const en = voices.filter(v => v.lang && v.lang.toLowerCase().startsWith('en'));
  if (!en.length) return null;
  const score = v =>
    (voiceGender(v.name) === pref ? 4 : 0) +
    (v.lang.toLowerCase().replace('_', '-') === 'en-in' ? 2 : 0) + // Indian English suits the learner
    (v.localService ? 1 : 0);                                      // local = works offline
  return en.slice().sort((a, b) => score(b) - score(a))[0];
}

// Best Telugu voice for the teacher lines; null when none installed (callers fall back).
function pickTeluguVoice(voices) {
  const te = voices.filter(v => v.lang && v.lang.toLowerCase().startsWith('te'));
  if (!te.length) return null;
  return te.slice().sort((a, b) => (b.localService ? 1 : 0) - (a.localService ? 1 : 0))[0];
}

// Bubble strings carry HTML + emoji; keep only what TTS should read (Telugu, spaces, punctuation).
function speechText(s) {
  return String(s).replace(/<[^>]*>/g, ' ')
    .replace(/[^ఀ-౿\s.,!?:]/g, '')
    .replace(/\s+/g, ' ').trim();
}

// Quiz for phrases[idx]: correct Telugu meaning + 2 wrong ones, shuffled.
function makeQuiz(phrases, idx) {
  const others = phrases.filter((_, i) => i !== idx).map(p => p.te);
  for (let i = others.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [others[i], others[j]] = [others[j], others[i]];
  }
  const options = [phrases[idx].te, ...others.slice(0, 2)];
  for (let i = options.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [options[i], options[j]] = [options[j], options[i]];
  }
  return { answer: phrases[idx].te, options };
}

// Compare what she said to the target phrase, word by word.
// Returns score 0..1 and which target words were missed.
function scoreSpeech(target, heard) {
  const norm = s => String(s).toLowerCase().replace(/[^a-z0-9' ]/g, ' ').split(/\s+/).filter(Boolean);
  const t = norm(target);
  const h = new Set(norm(heard));
  const missed = t.filter(w => !h.has(w));
  return { score: t.length ? (t.length - missed.length) / t.length : 0, missed };
}

if (typeof module !== 'undefined') module.exports = { voiceGender, pickVoice, pickTeluguVoice, speechText, makeQuiz, scoreSpeech };
