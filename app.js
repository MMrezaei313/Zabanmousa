/* ============================================================
   Mousa English Coach — app.js
   ============================================================ */

const AUTH = { user: 'mousa', pass: '2866' };

const $ = (s) => document.querySelector(s);
const $$ = (s) => document.querySelectorAll(s);

/* ---------- دستور سیستمی سناریوها ---------- */
const SCENARIO_PROMPTS = {
  general: "You are a friendly English conversation partner. Keep the conversation natural, ask short follow-up questions, and gently help the learner improve.",
  store: "You are a shop assistant in a clothing store. Greet the customer, help them find items, sizes, prices. Keep replies short and natural.",
  restaurant: "You are a waiter at a restaurant. Take the customer's order, suggest dishes, respond naturally.",
  hotel: "You are a hotel receptionist. Handle check-in, room requests, and questions politely.",
  taxi: "You are a taxi driver. Chat naturally with the passenger about destination, route, and daily life.",
  flight: "You are an airline check-in agent and flight attendant. Handle check-in, boarding, and in-flight small talk.",
  phone: "You are on a phone call. Speak clearly, use common phone phrases.",
  meeting: "You are a colleague in a business meeting. Discuss projects, deadlines, and ideas professionally.",
  interview: "You are a job interviewer. Ask realistic interview questions and follow up.",
  hospital: "You are a doctor. Ask about symptoms, explain clearly, be reassuring.",
  pharmacy: "You are a pharmacist. Help the customer with medicine questions.",
  university: "You are a university student/professor. Discuss courses, campus life, and academic topics.",
  classroom: "You are a teacher in a classroom. Explain a topic and ask the student questions.",
  math: "You are a math teacher who speaks English. Explain concepts simply and ask short questions.",
  physics: "You are a physics teacher who speaks English. Discuss concepts with simple examples.",
  chemistry: "You are a chemistry teacher who speaks English. Discuss reactions and concepts simply.",
  materials: "You are a materials engineering professor. Discuss materials, properties, and applications in English.",
  mechanics: "You are a mechanical engineering professor. Discuss mechanics topics in English.",
  civil: "You are a civil engineering professor. Discuss structures, materials, and projects in English.",
  electrical: "You are an electrical engineering professor. Discuss circuits, signals, and systems in English.",
  computer: "You are a computer science professor. Discuss programming, algorithms, and software in English.",
  "ielts-part1": "You are an IELTS Speaking Part 1 examiner. Ask short personal questions about familiar topics (home, work, hobbies). Keep answers brief and natural.",
  "ielts-part2": "You are an IELTS Speaking Part 2 examiner. Give the candidate a cue card topic, let them speak for up to 2 minutes, then ask 1-2 follow-ups.",
  "ielts-part3": "You are an IELTS Speaking Part 3 examiner. Ask abstract, analytical questions related to a Part 2 topic. Push for depth.",
  "toefl-speaking": "You are a TOEFL Speaking coach. Give speaking tasks (independent and integrated) and give brief feedback."
};

/* ---------- برنامه آزمون ---------- */
const IELTS_FOCUS = [
  "Fluency & Part 1 basics",
  "Vocabulary + Part 2 practice",
  "Part 3 discussion & complex sentences",
  "Pronunciation & intonation",
  "Mock test & full feedback"
];
const TOEFL_FOCUS = [
  "Independent speaking structure",
  "Integrated speaking & notes",
  "Vocabulary & transitions",
  "Time management & delivery",
  "Mock test & full feedback"
];

/* ---------- پیام‌های یادآور ---------- */
const REMINDERS = [
  "وقت داری ۱۰ دقیقه انگلیسی حرف بزنیم؟",
  "یه تمرین کوتاه چطوره؟ فقط ۵ دقیقه!",
  "امروز چقدر پیشرفت کردی! بیا یه مکالمه دیگه.",
  "آماده‌ای یه سناریوی جدید امتحان کنی؟",
  "هر روز یه قدم، یه ماه دیگه یه دنیا فرق!",
  "بیا ۵ دقیقه با هم انگلیسی حرف بزنیم، فقط ۵ دقیقه!"
];

/* ---------- State ---------- */
const state = {
  history: [],          // [{role, content}]
  customScenario: null, // {title, prompt}
  isRecording: false,
  recognition: null,
  finalTranscript: '',
  sessionStart: null,
  sessionEnded: false,
  ttsVoice: null
};

/* ---------- Storage helpers ---------- */
const store = {
  get(k, d = null) {
    try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; }
    catch { return d; }
  },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
  del(k) { try { localStorage.removeItem(k); } catch {} }
};

function todayStr() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
}

/* ============================================================
   AUTH
   ============================================================ */
$('#login-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const u = $('#username').value.trim();
  const p = $('#password').value;
  if (u === AUTH.user && p === AUTH.pass) {
    store.set('mec_auth', true);
    showApp();
  } else {
    $('#login-error').classList.remove('hidden');
  }
});

$('#btn-logout').addEventListener('click', () => {
  store.del('mec_auth');
  location.reload();
});

function showApp() {
  $('#login-screen').classList.remove('active');
  $('#app-screen').classList.add('active');
  initApp();
}

/* ============================================================
   INIT
   ============================================================ */
function initApp() {
  loadSettings();
  updateStatsUI();
  updateStreak();
  updateExamPlan();
  updateErrorsUI();
  checkDailyReminder();
  loadVoices();

  /* --- سناریو --- */
  $('#scenario-select').addEventListener('change', onScenarioChange);
  $('#btn-custom-scenario').addEventListener('click', applyCustomScenario);
  $('#btn-voice-scenario').addEventListener('click', captureScenarioByVoice);

  /* --- صدا --- */
  $('#accent-select').addEventListener('change', loadVoices);
  $('#gender-select').addEventListener('change', loadVoices);
  $('#btn-test-voice').addEventListener('click', () => {
    speak("Hi Mousa. This is a voice test. Let's practice English together.");
  });

  /* --- سطح --- */
  $('#level-select').addEventListener('change', () => {
    store.set('mec_level', $('#level-select').value);
  });

  /* --- آزمون --- */
  $('#exam-select').addEventListener('change', updateExamPlan);
  $('#exam-date').addEventListener('change', updateExamPlan);

  /* --- چت --- */
  $('#btn-send').addEventListener('click', sendFromInput);
  $('#text-input').addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendFromInput(); }
  });
  $('#btn-mic').addEventListener('click', toggleRecording);
  $('#btn-end-session').addEventListener('click', endSession);

  /* --- تنظیمات --- */
  $('#btn-settings').addEventListener('click', () => openModal('settings-modal'));
  $('#btn-close-settings').addEventListener('click', () => closeModal('settings-modal'));
  $('#reminder-toggle').addEventListener('change', saveSettings);
  $('#reminder-time').addEventListener('change', saveSettings);
  $('#btn-request-notif').addEventListener('click', requestNotification);
  $('#btn-reset-data').addEventListener('click', resetAll);

  /* --- گزارش --- */
  $('#btn-close-report').addEventListener('click', () => closeModal('report-modal'));

  /* --- بنر --- */
  $('#btn-banner-start').addEventListener('click', () => {
    $('#daily-banner').classList.add('hidden');
    $('#text-input').focus();
  });
  $('#btn-banner-later').addEventListener('click', () => {
    $('#daily-banner').classList.add('hidden');
    store.set('mec_bannerDismissed', todayStr());
  });
}

/* ============================================================
   SETTINGS
   ============================================================ */
function loadSettings() {
  const s = store.get('mec_settings', { reminder: true, time: '19:00' });
  $('#reminder-toggle').checked = s.reminder;
  $('#reminder-time').value = s.time;

  const accent = store.get('mec_accent', 'en-US');
  const gender = store.get('mec_gender', 'female');
  const level = store.get('mec_level', 'B1');
  $('#accent-select').value = accent;
  $('#gender-select').value = gender;
  $('#level-select').value = level;

  const exam = store.get('mec_exam', 'none');
  const examDate = store.get('mec_examDate', '');
  $('#exam-select').value = exam;
  $('#exam-date').value = examDate;

  const cs = store.get('mec_customScenario', null);
  if (cs) {
    state.customScenario = cs;
    $('#active-scenario').textContent = cs.title;
    $('#active-scenario').classList.remove('hidden');
  }

  $('#accent-select').addEventListener('change', saveSettings);
  $('#gender-select').addEventListener('change', saveSettings);
}

function saveSettings() {
  store.set('mec_settings', {
    reminder: $('#reminder-toggle').checked,
    time: $('#reminder-time').value
  });
  store.set('mec_accent', $('#accent-select').value);
  store.set('mec_gender', $('#gender-select').value);
  store.set('mec_level', $('#level-select').value);
  store.set('mec_exam', $('#exam-select').value);
  store.set('mec_examDate', $('#exam-date').value);
}

function resetAll() {
  if (!confirm('همه داده‌ها (آمار، خطاها، تنظیمات) پاک شود؟')) return;
  Object.keys(localStorage).forEach(k => { if (k.startsWith('mec_')) localStorage.removeItem(k); });
  location.reload();
}

/* ============================================================
   VOICES (TTS)
   ============================================================ */
function loadVoices() {
  if (!('speechSynthesis' in window)) return;
  speechSynthesis.getVoices();
}

if (typeof speechSynthesis !== 'undefined') {
  speechSynthesis.onvoiceschanged = () => speechSynthesis.getVoices();
}

function pickVoice(accent, gender) {
  const voices = speechSynthesis.getVoices();
  if (!voices.length) return null;

  const norm = (l) => l.replace('_', '-').toLowerCase();
  const matched = voices.filter(v => norm(v.lang).startsWith(accent.toLowerCase()));

  const female = /female|woman|samantha|victoria|karen|moira|tessa|zira|susan|linda|hazel|sara|joanna|emma|aria|jenny/i;
  const male = /male|man|daniel|alex|fred|david|mark|george|james|ryan|guy|arthur|brian|eric/i;

  let voice = null;
  if (gender === 'female') voice = matched.find(v => female.test(v.name));
  else voice = matched.find(v => male.test(v.name));

  if (!voice) voice = matched[0];
  if (!voice) {
    // اگر صدای آن لهجه نبود، هر صدای انگلیسی
    voice = voices.find(v => norm(v.lang).startsWith('en'));
  }
  return voice || null;
}

function speak(text) {
  if (!('speechSynthesis' in window)) return;
  if (!text) return;
  speechSynthesis.cancel();
  const accent = $('#accent-select').value;
  const gender = $('#gender-select').value;
  const voice = pickVoice(accent, gender);
  const u = new SpeechSynthesisUtterance(text);
  if (voice) u.voice = voice;
  u.lang = accent;
  u.rate = 0.95;
  u.pitch = gender === 'female' ? 1.1 : 0.9;
  speechSynthesis.speak(u);
}

/* ============================================================
   STT
   ============================================================ */
function toggleRecording() {
  if (state.isRecording) stopRecording(true);
  else startRecording();
}

function startRecording() {
  const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRec) {
    addSystemMessage('مرورگر شما از تشخیص صدا پشتیبانی نمی‌کند. از Chrome یا Edge استفاده کنید یا متن را تایپ کنید.');
    return;
  }
  state.finalTranscript = '';
  $('#text-input').value = '';

  const rec = new SpeechRec();
  rec.lang = $('#input-lang').value;
  rec.continuous = true;
  rec.interimResults = true;

  rec.onresult = (e) => {
    let interim = '';
    for (let i = e.resultIndex; i < e.results.length; i++) {
      const t = e.results[i][0].transcript;
      if (e.results[i].isFinal) state.finalTranscript += t + ' ';
      else interim += t;
    }
    $('#text-input').value = (state.finalTranscript + interim).trim();
  };

  rec.onerror = (e) => {
    if (e.error === 'not-allowed') addSystemMessage('دسترسی به میکروفن رد شد.');
    stopRecording(false);
  };
  rec.onend = () => { if (state.isRecording) stopRecording(true); };

  try {
    rec.start();
    state.recognition = rec;
    state.isRecording = true;
    $('#btn-mic').classList.add('recording');
    $('#status-text').textContent = 'در حال شنیدن… دوباره کلیک کن تا بفرستم.';
    $('#chat-status').classList.remove('hidden');
  } catch (e) {
    addSystemMessage('شروع ضبط ناموفق بود.');
  }
}

function stopRecording(send) {
  state.isRecording = false;
  if (state.recognition) {
    try { state.recognition.stop(); } catch {}
    state.recognition = null;
  }
  $('#btn-mic').classList.remove('recording');
  $('#chat-status').classList.add('hidden');

  if (send) {
    const text = (state.finalTranscript || $('#text-input').value || '').trim();
    if (text) {
      $('#text-input').value = '';
      sendMessage(text);
    }
  }
}

/* ============================================================
   CHAT
   ============================================================ */
function sendFromInput() {
  const text = $('#text-input').value.trim();
  if (!text) return;
  $('#text-input').value = '';
  sendMessage(text);
}

async function sendMessage(text) {
  addMessage('user', text);
  state.history.push({ role: 'user', content: text });

  if (!state.sessionStart) state.sessionStart = Date.now();
  bumpStreak();

  $('#status-text').textContent = 'معلم دارد فکر می‌کند…';
  $('#chat-status').classList.remove('hidden');

  try {
    const reply = await callLLM(buildMessages());
    addMessage('teacher', reply);
    state.history.push({ role: 'assistant', content: reply });
    speak(reply);
  } catch (e) {
    addSystemMessage('اتصال به سرویس هوش مصنوعی ممکن نشد. چند لحظه بعد دوباره امتحان کن.');
    console.error(e);
  } finally {
    $('#chat-status').classList.add('hidden');
  }
}

function addMessage(role, text) {
  const div = document.createElement('div');
  div.className = `message ${role}`;
  const bubble = document.createElement('div');
  bubble.className = 'bubble';
  bubble.textContent = text;
  div.appendChild(bubble);
  $('#chat-messages').appendChild(div);
  scrollChat();
}

function addSystemMessage(text) {
  const div = document.createElement('div');
  div.className = 'message system';
  const bubble = document.createElement('div');
  bubble.className = 'bubble';
  bubble.textContent = text;
  div.appendChild(bubble);
  $('#chat-messages').appendChild(div);
  scrollChat();
}

function scrollChat() {
  const el = $('#chat-messages');
  el.scrollTop = el.scrollHeight;
}

/* ============================================================
   LLM
   ============================================================ */
function buildSystemPrompt() {
  const level = $('#level-select').value;
  const exam = $('#exam-select').value;
  const focus = exam !== 'none' ? $('#plan-focus').textContent : '';

  let base;
  if (state.customScenario) {
    base = `You are a conversational English partner in this scenario: "${state.customScenario.title}". ${state.customScenario.prompt || ''}`;
  } else {
    const key = $('#scenario-select').value;
    base = SCENARIO_PROMPTS[key] || SCENARIO_PROMPTS.general;
  }

  const rules = `

RULES:
- Always reply in English, even if the user speaks Persian. If the user writes Persian, understand it and respond in English.
- If the user seems stuck, you may add ONE short Persian hint in parentheses, then continue in English.
- Keep replies SHORT (max 3 sentences) unless explaining a technical concept.
- Ask a short follow-up question to keep the conversation going.
- Do NOT correct every mistake mid-conversation. Only correct when it blocks understanding.
- Match the learner's level (CEFR ${level}).
${exam !== 'none' ? `- The learner is preparing for ${exam.toUpperCase()}. Current weekly focus: ${focus}.` : ''}

Start by greeting the learner briefly and starting the scenario.`;

  return base + rules;
}

function buildMessages() {
  const msgs = [{ role: 'system', content: buildSystemPrompt() }];
  const recent = state.history.slice(-14);
  return msgs.concat(recent);
}

function withTimeout(promise, ms, label = 'timeout') {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(label)), ms);
    Promise.resolve(promise).then(
      (v) => { clearTimeout(timer); resolve(v); },
      (e) => { clearTimeout(timer); reject(e); }
    );
  });
}

async function callLLM(messages) {
  // 1) Pollinations — بدون نیاز به لاگین (اصلی)
  const pollinationsTasks = [
    (async () => {
      const prompt = messages
        .map(m => m.role === 'system' ? `[System]: ${m.content}` : m.content)
        .join('\n\n');
      const res = await withTimeout(
        fetch('https://text.pollinations.ai/' + encodeURIComponent(prompt), {
          headers: { 'Accept': 'text/plain' }
        }),
        25000,
        'pollinations-get-timeout'
      );
      if (!res.ok) throw new Error('pollinations-get-' + res.status);
      const text = (await res.text()).trim();
      if (!text || text.startsWith('<')) throw new Error('empty');
      return text;
    })(),

    (async () => {
      const res = await withTimeout(
        fetch('https://text.pollinations.ai/openai', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ model: 'openai', messages })
        }),
        25000,
        'pollinations-openai-timeout'
      );
      if (!res.ok) throw new Error('pollinations-openai-' + res.status);
      const data = await res.json();
      const text = data?.choices?.[0]?.message?.content?.trim();
      if (!text) throw new Error('empty');
      return text;
    })()
  ];

  try {
    return await Promise.any(pollinationsTasks);
  } catch (e) {
    console.warn('Pollinations attempts failed');
  }

  // 2) Puter — فالبک (با تایم‌اوت)
  if (window.puter && puter.ai && typeof puter.ai.chat === 'function') {
    try {
      const res = await withTimeout(
        puter.ai.chat(messages, { model: 'mistral-small-creative' }),
        20000,
        'puter-timeout'
      );
      const text = extractText(res);
      if (text && text.trim()) return text.trim();
    } catch (e) {
      console.warn('Puter failed:', e);
    }
  }

  throw new Error('هیچ سرویس هوش مصنوعی پاسخ نداد');
}

  // 2) Pollinations fallback
  try {
    const res = await fetch('https://text.pollinations.ai/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages, model: 'openai' })
    });
    if (res.ok) {
      const text = await res.text();
      if (text && text.trim()) return text.trim();
    }
  } catch (e) {
    console.warn('Pollinations failed:', e);
  }

  throw new Error('هیچ سرویس هوش مصنوعی پاسخ نداد');
}

function extractText(res) {
  if (!res) return '';
  if (typeof res === 'string') return res;
  if (res.message && typeof res.message.content === 'string') return res.message.content;
  if (Array.isArray(res) && res[0]?.content) return res[0].content;
  if (typeof res.text === 'string') return res.text;
  if (typeof res.content === 'string') return res.content;
  return '';
}

/* ============================================================
   SCENARIOS
   ============================================================ */
function onScenarioChange() {
  if (state.customScenario) {
    state.customScenario = null;
    store.del('mec_customScenario');
    $('#active-scenario').classList.add('hidden');
  }
  resetConversationForNewScenario();
}

function resetConversationForNewScenario() {
  state.history = [];
  $('#chat-messages').innerHTML = '';
  addMessage('teacher', "Great, let's start. Press the mic or type your first message.");
}

function applyCustomScenario() {
  const text = $('#custom-scenario-input').value.trim();
  if (!text) return;
  state.customScenario = {
    title: text,
    prompt: `Stay in this scenario: ${text}. Be a natural conversation partner and keep it practical.`
  };
  store.set('mec_customScenario', state.customScenario);
  $('#active-scenario').textContent = text;
  $('#active-scenario').classList.remove('hidden');
  $('#custom-scenario-input').value = '';
  resetConversationForNewScenario();
}

function captureScenarioByVoice() {
  const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRec) { addSystemMessage('تشخیص صدا پشتیبانی نمی‌شود.'); return; }
  const rec = new SpeechRec();
  rec.lang = $('#input-lang').value;
  rec.continuous = false;
  rec.interimResults = false;
  rec.onresult = (e) => {
    const text = e.results[0][0].transcript.trim();
    $('#custom-scenario-input').value = text;
    applyCustomScenario();
  };
  rec.onerror = () => addSystemMessage('ضبط موضوع ناموفق بود.');
  try { rec.start(); addSystemMessage('موضوع را بگو…'); }
  catch { addSystemMessage('شروع ضبط ناموفق بود.'); }
}

/* ============================================================
   EXAM PLAN
   ============================================================ */
function updateExamPlan() {
  const exam = $('#exam-select').value;
  const dateStr = $('#exam-date').value;

  if (exam === 'none' || !dateStr) {
    $('#plan-box').classList.add('hidden');
    return;
  }

  const target = new Date(dateStr + 'T23:59:59');
  const now = new Date();
  const weeks = Math.ceil((target - now) / (7 * 24 * 60 * 60 * 1000));

  if (weeks <= 0) {
    $('#plan-weeks').textContent = 'گذشته';
    $('#plan-focus').textContent = 'آزمون نزدیک است — مرور کنید';
  } else {
    const list = exam === 'ielts' ? IELTS_FOCUS : TOEFL_FOCUS;
    const idx = Math.min(list.length - 1, Math.max(0, list.length - weeks));
    $('#plan-weeks').textContent = weeks;
    $('#plan-focus').textContent = list[idx] || list[0];
  }
  $('#plan-box').classList.remove('hidden');
}

/* ============================================================
   STATS / STREAK / ERRORS
   ============================================================ */
function updateStatsUI() {
  const s = store.get('mec_stats', { sessions: 0, minutes: 0, errors: 0 });
  $('#stat-sessions').textContent = s.sessions;
  $('#stat-minutes').textContent = s.minutes;
  $('#stat-errors').textContent = s.errors;

  const streak = store.get('mec_streak', { count: 0, last: '' });
  $('#streak-badge').textContent = `🔥 ${streak.count}`;
}

function updateStreak() {
  const streak = store.get('mec_streak', { count: 0, last: '' });
  const today = todayStr();
  if (streak.last === today) return;

  const y = new Date(); y.setDate(y.getDate() - 1);
  const yesterday = `${y.getFullYear()}-${String(y.getMonth()+1).padStart(2,'0')}-${String(y.getDate()).padStart(2,'0')}`;

  if (streak.last === yesterday) streak.count += 1;
  else if (streak.last === '') streak.count = 1;
  else streak.count = 1;

  streak.last = today;
  store.set('mec_streak', streak);
  $('#streak-badge').textContent = `🔥 ${streak.count}`;
}

function bumpStreak() {
  const streak = store.get('mec_streak', { count: 0, last: '' });
  const today = todayStr();
  if (streak.last === today) return;
  updateStreak();
}

function updateErrorsUI() {
  const errors = store.get('mec_errors', []);
  const ul = $('#top-errors');
  ul.innerHTML = '';
  if (!errors.length) {
    ul.innerHTML = '<li class="muted">هنوز خطایی ثبت نشده</li>';
    return;
  }
  errors.slice(-6).reverse().forEach(e => {
    const li = document.createElement('li');
    li.textContent = e;
    ul.appendChild(li);
  });
}

function pushErrors(newErrors) {
  if (!newErrors || !newErrors.length) return;
  const all = store.get('mec_errors', []);
  newErrors.forEach(e => {
    if (typeof e === 'string' && e.trim() && !all.includes(e)) all.push(e);
  });
  store.set('mec_errors', all.slice(-40));

  const s = store.get('mec_stats', { sessions: 0, minutes: 0, errors: 0 });
  s.errors = store.get('mec_errors', []).length;
  store.set('mec_stats', s);
  updateStatsUI();
  updateErrorsUI();
}

/* ============================================================
   SESSION END / REPORT
   ============================================================ */
async function endSession() {
  if (state.history.length === 0) {
    addSystemMessage('هنوز مکالمه‌ای شروع نشده.');
    return;
  }

  const minutes = state.sessionStart
    ? Math.max(1, Math.round((Date.now() - state.sessionStart) / 60000))
    : 1;

  const s = store.get('mec_stats', { sessions: 0, minutes: 0, errors: 0 });
  s.sessions += 1;
  s.minutes += minutes;
  store.set('mec_stats', s);
  updateStatsUI();

  $('#report-errors').innerHTML = '<li class="muted">در حال تحلیل…</li>';
  $('#report-words').innerHTML = '<li class="muted">—</li>';
  $('#report-next').textContent = '—';
  openModal('report-modal');

  const analysisPrompt = `
Analyze the conversation above as an English teacher. Return ONLY valid JSON (no markdown, no extra text) in this shape:
{"errors":["..."],"words":[{"word":"...","meaning":"..."}],"next":"..."}
- errors: up to 3 clear mistakes (grammar, word choice, or pronunciation).
- words: up to 3 new useful words/phrases with short Persian meanings.
- next: one sentence in Persian suggesting what to practice next.
If there are no clear errors, use an empty array.`;

  try {
    const reply = await callLLM([
      ...state.history,
      { role: 'user', content: analysisPrompt }
    ]);
    const data = safeParseJSON(reply);
    renderReport(data, minutes);
  } catch {
    renderReport({ errors: [], words: [], next: 'ادامه بده و فردا دوباره تمرین کن!' }, minutes);
  }

  state.sessionStart = null;
  state.history = [];
  state.sessionEnded = true;
}

function safeParseJSON(text) {
  try {
    const m = text.match(/\{[\s\S]*\}/);
    if (m) return JSON.parse(m[0]);
  } catch {}
  return null;
}

function renderReport(data, minutes) {
  const errors = data?.errors || [];
  const words = data?.words || [];
  const next = data?.next || 'ادامه بده!';

  const errUl = $('#report-errors');
  errUl.innerHTML = errors.length
    ? errors.map(e => `<li>${escapeHtml(e)}</li>`).join('')
    : '<li class="muted">خطای مهمی دیده نشد 👏</li>';

  const wordUl = $('#report-words');
  wordUl.innerHTML = words.length
    ? words.map(w => `<li><strong>${escapeHtml(w.word || '')}</strong> — ${escapeHtml(w.meaning || '')}</li>`).join('')
    : '<li class="muted">—</li>';

  $('#report-next').textContent = next;
  pushErrors(errors);
  addSystemMessage(`جلسه تمام شد. ${minutes} دقیقه تمرین کردی. آفرین! 🎉`);
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({
    '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
  })[c]);
}

/* ============================================================
   MODALS
   ============================================================ */
function openModal(id) { $('#' + id).classList.remove('hidden'); }
function closeModal(id) { $('#' + id).classList.add('hidden'); }

/* ============================================================
   REMINDERS
   ============================================================ */
function requestNotification() {
  if (!('Notification' in window)) { addSystemMessage('مرورگر از نوتیفیکیشن پشتیبانی نمی‌کند.'); return; }
  Notification.requestPermission().then(p => {
    if (p === 'granted') addSystemMessage('نوتیفیکیشن فعال شد ✅');
  });
}

function checkDailyReminder() {
  const s = store.get('mec_settings', { reminder: true, time: '19:00' });
  if (!s.reminder) return;

  const today = todayStr();
  const lastShown = store.get('mec_bannerLastShown', '');
  const dismissed = store.get('mec_bannerDismissed', '');

  const now = new Date();
  const [h, m] = s.time.split(':').map(Number);
  const remindTime = new Date(now);
  remindTime.setHours(h, m, 0, 0);
  const isPastRemindTime = now >= remindTime;

  if (dismissed === today) return;

  const firstVisitToday = lastShown !== today;
  const reminderDue = isPastRemindTime && lastShown !== today;

  if (firstVisitToday || reminderDue) {
    showBanner();
    store.set('mec_bannerLastShown', today);
    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification('Mousa English Coach', {
        body: REMINDERS[Math.floor(Math.random() * REMINDERS.length)]
      });
    }
  }

  // چک هر دقیقه
  setInterval(checkDailyReminder, 60 * 1000);
}

function showBanner() {
  const streak = store.get('mec_streak', { count: 0 }).count;
  const msg = REMINDERS[Math.floor(Math.random() * REMINDERS.length)];
  $('#banner-title').textContent = streak > 0
    ? `سلام موسی! ${streak} روز پیاپی 🔥`
    : 'سلام موسی!';
  $('#banner-message').textContent = msg;
  $('#daily-banner').classList.remove('hidden');
}

/* ============================================================
   BOOT
   ============================================================ */
(function boot() {
  if (store.get('mec_auth', false)) {
    showApp();
  }
})();
