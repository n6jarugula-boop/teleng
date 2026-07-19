// Run: node test_logic.js
const assert = require('assert');
const { voiceGender, pickVoice, makeQuiz } = require('./logic.js');
const { LESSONS, TEACHERS } = require('./lessons.js');

// --- voiceGender: classifies the actual iOS voice names ---
assert.equal(voiceGender('Samantha'), 'female');
assert.equal(voiceGender('Veena (Enhanced)'), 'female');
assert.equal(voiceGender('Daniel'), 'male');
assert.equal(voiceGender('Rishi'), 'male');
assert.equal(voiceGender('Mystery Voice 3000'), null);

// --- pickVoice: honors preference, prefers en-IN, never silent ---
const iosVoices = [
  { name: 'Samantha', lang: 'en-US', localService: true },
  { name: 'Daniel', lang: 'en-GB', localService: true },
  { name: 'Veena', lang: 'en-IN', localService: true },
  { name: 'Rishi', lang: 'en-IN', localService: true },
  { name: 'Kyoko', lang: 'ja-JP', localService: true },
];
assert.equal(pickVoice(iosVoices, 'female').name, 'Veena'); // female + en-IN wins
assert.equal(pickVoice(iosVoices, 'male').name, 'Rishi');
// no voice of preferred gender → still returns an English voice (app must never go silent)
assert.equal(pickVoice([{ name: 'Samantha', lang: 'en-US' }], 'male').name, 'Samantha');
// no English voices at all → null (app falls back to bare utterance with lang=en-IN)
assert.equal(pickVoice([{ name: 'Kyoko', lang: 'ja-JP' }], 'female'), null);

// --- pickTeluguVoice: prefers local Telugu voice, null when none installed ---
const { pickTeluguVoice, speechText } = require('./logic.js');
assert.equal(pickTeluguVoice([...iosVoices, { name: 'Geeta', lang: 'te-IN', localService: true }]).name, 'Geeta');
assert.equal(pickTeluguVoice(iosVoices), null); // no Telugu voice → callers fall back to English praise
assert.equal(pickTeluguVoice([]), null);
assert.equal(pickTeluguVoice([
  { name: 'RemoteTe', lang: 'te-IN' },
  { name: 'Geeta', lang: 'te-IN', localService: true },
]).name, 'Geeta'); // local (offline) wins

// --- speechText: strips HTML + emoji, keeps Telugu and punctuation ---
assert.equal(speechText('<b>అర్జున్</b>: నాతో చెప్పండి! 😊'), 'అర్జున్ : నాతో చెప్పండి!');
assert.equal(speechText('సూపర్! అర్జున్ గర్వపడుతున్నాడు! ⭐'), 'సూపర్! అర్జున్ గర్వపడుతున్నాడు!');

// --- makeQuiz: 3 unique options, contains the answer ---
for (const lesson of LESSONS) {
  for (let i = 0; i < lesson.phrases.length; i++) {
    const q = makeQuiz(lesson.phrases, i);
    assert.equal(q.answer, lesson.phrases[i].te);
    assert.equal(q.options.length, 3);
    assert.ok(q.options.includes(q.answer), 'answer must be an option');
    assert.equal(new Set(q.options).size, 3, 'options must be unique');
  }
}

// --- lesson data sanity: every phrase has all three fields, telugu meanings unique per lesson ---
for (const lesson of LESSONS) {
  assert.equal(lesson.phrases.length, 30, `${lesson.id}: 30 phrases per level`);
  for (const p of lesson.phrases) assert.ok(p.en && p.say && p.te, `${lesson.id}: incomplete phrase`);
  assert.equal(new Set(lesson.phrases.map(p => p.en)).size, lesson.phrases.length,
    `${lesson.id}: duplicate en phrases`);
  assert.equal(new Set(lesson.phrases.map(p => p.te)).size, lesson.phrases.length,
    `${lesson.id}: duplicate te meanings break quiz scoring`);
}

// --- scoreSpeech: word-level pronunciation scoring ---
const { scoreSpeech } = require('./logic.js');
assert.equal(scoreSpeech('How are you?', 'how are you').score, 1);           // case/punctuation ignored
assert.equal(scoreSpeech('Good morning', 'good').score, 0.5);
assert.deepEqual(scoreSpeech('Good morning', 'good').missed, ['morning']);   // tells her what to retry
assert.equal(scoreSpeech('Hello', '').score, 0);                              // silence → 0, no crash
assert.equal(scoreSpeech("I don't like this color", "i dont like this color").score >= 0.8, true); // apostrophe tolerance

// --- levels: exactly 1..10 in ascending order ---
assert.deepEqual(LESSONS.map(l => l.level), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);

// --- teachers: every lesson has a valid teacher whose image file exists ---
const fs = require('fs');
for (const lesson of LESSONS) {
  const t = TEACHERS[lesson.teacher];
  assert.ok(t, `${lesson.id}: unknown teacher "${lesson.teacher}"`);
  assert.ok(fs.existsSync(require('path').join(__dirname, t.img)), `${lesson.id}: missing ${t.img}`);
}

console.log('all tests passed');
