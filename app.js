// App wiring: screens, TTS, quiz flow, progress. Pure logic lives in logic.js.

// ---------- TTS ----------
let voices = [];
function loadVoices() { voices = speechSynthesis.getVoices(); }
loadVoices();
// iOS Safari: getVoices() is often empty until voiceschanged fires.
speechSynthesis.onvoiceschanged = loadVoices;

function getGender() { return localStorage.getItem('voiceGender') || 'female'; }

function speak(text) {
  if (!('speechSynthesis' in window)) return;
  speechSynthesis.cancel();
  if (!voices.length) loadVoices();
  const u = new SpeechSynthesisUtterance(text);
  const v = pickVoice(voices, getGender());
  if (v) { u.voice = v; u.lang = v.lang; } else { u.lang = 'en-IN'; } // never silent
  u.rate = 0.8; // slow for learners
  speechSynthesis.speak(u);
}

// Teacher voice: Telugu TTS with per-kid pitch/rate so the boys sound distinct;
// the avatar pulses while talking. Returns false when no Telugu voice is installed
// so callers can fall back to the English praise.
const TEACHER_VOICE = { arjun: { pitch: 1.25, rate: 1.0 }, siddhu: { pitch: 1.05, rate: 0.95 } };
function teacherSpeak(text, teacher, imgId) {
  if (!('speechSynthesis' in window)) return false;
  if (!voices.length) loadVoices();
  const v = pickTeluguVoice(voices);
  if (!v) return false;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(speechText(text));
  u.voice = v; u.lang = v.lang;
  u.pitch = TEACHER_VOICE[teacher].pitch;
  u.rate = TEACHER_VOICE[teacher].rate;
  const img = document.getElementById(imgId);
  u.onstart = () => img.classList.add('talking');
  u.onend = u.onerror = () => img.classList.remove('talking');
  speechSynthesis.speak(u);
  return true;
}

// ---------- Speech recognition (she speaks, app corrects) ----------
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;

function listen() {
  if (!SR) return;
  speechSynthesis.cancel(); // don't listen while talking
  const btn = document.getElementById('mic-btn');
  const fb = document.getElementById('feedback');
  const target = cur.lesson.phrases[cur.idx].en;
  const rec = new SR();
  rec.lang = 'en-IN';
  rec.maxAlternatives = 3;
  btn.classList.add('listening');
  btn.textContent = '👂 వింటున్నాను...';
  fb.innerHTML = '';
  const done = () => { btn.classList.remove('listening'); btn.textContent = '🎤 మీరు చెప్పండి'; };

  rec.onresult = e => {
    done();
    // best score across the recognizer's alternatives — be generous
    const alts = Array.from(e.results[0]).map(a => a.transcript);
    const best = alts.map(a => ({ heard: a, ...scoreSpeech(target, a) }))
                     .sort((a, b) => b.score - a.score)[0];
    const kid = TEACHERS[cur.lesson.teacher].name;
    if (best.score >= 0.8) {
      fb.innerHTML = `<div class="good">⭐ చాలా బాగా చెప్పారు! ${kid} హ్యాపీ! 🎉</div>`;
      if (!teacherSpeak('చాలా బాగా చెప్పారు!', cur.lesson.teacher, 'teacher-img')) speak('Excellent!');
    } else if (best.score >= 0.4) {
      fb.innerHTML = `<div class="retry">👍 మంచి ప్రయత్నం! ఈ పదాలు మళ్ళీ: <b>${best.missed.join(', ')}</b></div>
        <div class="heard">మీరు అన్నది: “${best.heard}”</div>`;
      setTimeout(() => speak(target), 600); // say the correct phrase aloud so she hears the fix, not just reads it
    } else {
      fb.innerHTML = `<div class="retry">మరోసారి విని, ప్రయత్నించండి 💪</div>
        <div class="heard">మీరు అన్నది: “${best.heard || '...'}”</div>`;
      setTimeout(() => speak(target), 600); // replay the model pronunciation
    }
  };
  rec.onerror = e => {
    done();
    fb.innerHTML = e.error === 'not-allowed'
      ? '<div class="retry">మైక్ అనుమతి ఇవ్వండి (సెట్టింగ్స్‌లో)</div>'
      : '<div class="retry">వినపడలేదు, మళ్ళీ ప్రయత్నించండి</div>';
  };
  rec.onend = done;
  rec.start();
}

// ---------- Screens ----------
function show(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  document.getElementById(id).classList.add('active');
  window.scrollTo(0, 0);
}

// ---------- Progress ----------
function getProgress() { return JSON.parse(localStorage.getItem('progress') || '{}'); }
function saveScore(lessonId, score, total) {
  const p = getProgress();
  if (!p[lessonId] || score > p[lessonId].score) p[lessonId] = { score, total };
  localStorage.setItem('progress', JSON.stringify(p));
}

// ---------- Home ----------
function showHome() {
  const p = getProgress();
  document.getElementById('lesson-list').innerHTML = LESSONS.map((l, i) => {
    const done = p[l.id];
    const t = TEACHERS[l.teacher];
    return `<button class="lesson-card" onclick="startLesson(${i})">
      <span class="emoji">${l.emoji}</span>
      <span class="info"><span class="level-badge">లెవెల్ ${l.level}</span><br>
      <span class="title">${l.title}</span><br>
      <span class="dots">${done ? `⭐ ${done.score}/${done.total} ✓` : `${t.name} నేర్పిస్తాడు`}</span>
      <span class="bar"><span class="bar-fill" style="width:${done ? Math.round(done.score / done.total * 100) : 0}%"></span></span></span>
      <img class="avatar card-avatar" src="${t.img}" alt="${t.name}">
    </button>`;
  }).join('');
  show('home');
}

// Rotating encouragement from the teaching grandkid.
const BUBBLES = [
  n => `<b>${n}</b>: నాతో చెప్పండి! 😊`,
  n => `<b>${n}</b>: 🔊 నొక్కి వినండి!`,
  n => `<b>${n}</b>: చాలా బాగా చెబుతున్నారు! ⭐`,
  n => `<b>${n}</b>: మరోసారి చెప్పండి! 💪`,
];
const PRAISES = [n => `${n} చాలా సంతోషంగా ఉన్నాడు! 🎉`, n => `సూపర్! ${n} గర్వపడుతున్నాడు! ⭐`];

// ---------- Lesson (listen & repeat) ----------
// Learn CHUNK phrases, quiz those CHUNK, then the next batch — kinder on memory than 20-then-20.
const CHUNK = 5;
let cur = { lesson: null, idx: 0, score: 0, quiz: null, chunkStart: 0 };

function chunkEnd() { return Math.min(cur.chunkStart + CHUNK, cur.lesson.phrases.length); }

function startLesson(i) {
  cur = { lesson: LESSONS[i], idx: 0, score: 0, quiz: null, chunkStart: 0 };
  showPhrase();
}

function showPhrase() {
  const { lesson, idx } = cur;
  const t = TEACHERS[lesson.teacher];
  const bubble = BUBBLES[idx % BUBBLES.length](t.name);
  document.getElementById('teacher-img').src = t.img;
  document.getElementById('teacher-bubble').innerHTML = bubble;
  teacherSpeak(bubble, lesson.teacher, 'teacher-img');
  document.getElementById('lesson-progress').textContent = `${idx + 1} / ${lesson.phrases.length}`;
  document.getElementById('phrase-en').textContent = lesson.phrases[idx].en;
  document.getElementById('phrase-say').textContent = lesson.phrases[idx].say;
  document.getElementById('phrase-te').textContent = lesson.phrases[idx].te;
  document.getElementById('feedback').innerHTML = '';
  document.getElementById('mic-btn').style.display = SR ? '' : 'none'; // no recognizer → hide, never dead-end
  show('lesson');
}

function speakCurrent() { speak(cur.lesson.phrases[cur.idx].en); }

function nextPhrase() {
  cur.idx++;
  if (cur.idx < chunkEnd()) showPhrase();
  else { cur.idx = cur.chunkStart; showQuiz(); } // batch learned → quiz that batch
}

// ---------- Quiz ----------
function showQuiz() {
  const { lesson, idx } = cur;
  cur.quiz = makeQuiz(lesson.phrases, idx);
  document.getElementById('quiz-progress').textContent = `ప్రశ్న ${idx + 1} / ${lesson.phrases.length}`;
  document.getElementById('quiz-en').textContent = lesson.phrases[idx].en;
  document.getElementById('quiz-options').innerHTML = cur.quiz.options.map(o =>
    `<button class="option" onclick="answer(this)">${o}</button>`).join('');
  show('quiz');
  speakQuiz();
}

function speakQuiz() { speak(cur.lesson.phrases[cur.idx].en); }

function answer(btn) {
  const correct = btn.textContent === cur.quiz.answer;
  document.querySelectorAll('.option').forEach(b => {
    b.disabled = true;
    if (b.textContent === cur.quiz.answer) b.classList.add('correct');
  });
  if (correct) cur.score++;
  else btn.classList.add('wrong'); // show the right answer, never dead-end
  setTimeout(() => {
    cur.idx++;
    if (cur.idx < chunkEnd()) showQuiz();                        // more quizzes in this batch
    else if (chunkEnd() < cur.lesson.phrases.length) {           // next batch to learn
      cur.chunkStart = chunkEnd();
      cur.idx = cur.chunkStart;
      showPhrase();
    } else finishLesson();
  }, 1400);
}

function finishLesson() {
  saveScore(cur.lesson.id, cur.score, cur.lesson.phrases.length);
  const t = TEACHERS[cur.lesson.teacher];
  const praise = PRAISES[Math.floor(Math.random() * PRAISES.length)](t.name);
  document.getElementById('done-img').src = t.img;
  document.getElementById('done-praise').textContent = praise;
  document.getElementById('done-score').textContent =
    `${cur.score} / ${cur.lesson.phrases.length} సరైన జవాబులు`;
  show('done');
  if (!teacherSpeak(praise, cur.lesson.teacher, 'done-img')) speak('Very good! Well done!');
}

// ---------- Settings ----------
function showSettings() { markGender(); show('settings'); }
function setGender(g) { localStorage.setItem('voiceGender', g); markGender(); }
function markGender() {
  const g = getGender();
  document.getElementById('voice-female').classList.toggle('selected', g === 'female');
  document.getElementById('voice-male').classList.toggle('selected', g === 'male');
}

// ---------- Init ----------
showHome();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
