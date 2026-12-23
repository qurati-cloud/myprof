// Gives every lesson activity a voice. Order of preference:
// 1) a reviewed recording whose script text matches exactly, 2) the best Arabic
// voice installed on the device (natural/neural voices first).
import { getRate } from './speech.js';
const bundled = './audio-synth-v1/';
const clean = text => String(text || '').replace(/\s+/g, ' ').trim();
let library;
function loadLibrary() {
  library ??= Promise.all([
    fetch('./recording-scripts-ar.csv').then(r => r.ok ? r.text() : ''),
    fetch(bundled + 'files.json').then(r => r.ok ? r.json() : []),
  ]).then(([csv, files]) => {
    const have = new Set(files), map = new Map();
    for (const line of csv.split(/\r?\n/).slice(1)) {
      const m = line.match(/^([a-z][0-9]{3,8})-([mf])\.mp3,[^,]*,("(?:[^"]|"")*"|[^,]*),/);
      if (!m) continue;
      const text = clean(m[3].replace(/^"|"$/g, '').replace(/""/g, '"'));
      const file = m[1] + '-' + m[2] + '.mp3';
      if (have.has(file) && (!map.has(text) || m[2] === 'f')) map.set(text, file);
    }
    return map;
  }).catch(() => new Map());
  return library;
}
const natural = /natural|neural|online|premium|enhanced|wavenet|siri/i;
function arabicVoice() {
  if (!('speechSynthesis' in window)) return null;
  const voices = speechSynthesis.getVoices().filter(v => /^ar\b|^ar-/i.test(v.lang));
  return voices.find(v => natural.test(v.name)) || voices[0] || null;
}
if ('speechSynthesis' in window) speechSynthesis.getVoices();
let playing;
function stop() {
  playing?.pause?.();
  if ('speechSynthesis' in window) speechSynthesis.cancel();
  document.querySelectorAll('.voice-button[data-playing]').forEach(b => delete b.dataset.playing);
}
export async function speak(text, buttonEl) {
  stop();
  const value = clean(text);
  if (!value) return false;
  const file = (await loadLibrary()).get(value);
  if (buttonEl) buttonEl.dataset.playing = 'true';
  const done = () => { if (buttonEl) delete buttonEl.dataset.playing; };
  if (file) {
    playing = new Audio(bundled + file);
    playing.playbackRate = Math.max(.75, getRate() + .25);
    playing.onended = done;
    return playing.play().then(() => true, () => { done(); return false; });
  }
  const voice = arabicVoice();
  if (!voice) { done(); return false; }
  const utterance = new SpeechSynthesisUtterance(value);
  utterance.voice = voice; utterance.lang = voice.lang;
  utterance.rate = Math.max(.6, getRate() + .15);
  utterance.onend = utterance.onerror = done;
  speechSynthesis.speak(utterance);
  return true;
}
const arabic = /[ء-ي]/;
export function attachVoices(steps, label = 'استمع') {
  for (const step of steps) {
    const text = step.dataset.speak;
    if (!text || !arabic.test(text) || step.querySelector('audio, .voice-button')) continue;
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'voice-button';
    b.setAttribute('aria-label', label);
    b.innerHTML = '<span aria-hidden="true">🔊</span> <span></span>';
    b.lastChild.textContent = label;
    b.addEventListener('click', async () => {
      const ok = await speak(text, b);
      if (!ok && !b.nextElementSibling?.classList.contains('voice-missing')) {
        const note = document.createElement('small');
        note.className = 'voice-missing';
        const ios = /iPhone|iPad|Mac/i.test(navigator.userAgent);
        note.textContent = 'لا يوجد صوت عربي على هذا الجهاز بعد. ' + (ios
          ? 'ثبّته مجانًا: الإعدادات ← تسهيلات الاستخدام ← المحتوى المنطوق ← الأصوات ← العربية، ثم أعد فتح الصفحة.'
          : 'ثبّته مجانًا: الإعدادات ← الإدارة العامة أو النظام ← تحويل النص إلى كلام ← محرّك Google ← تثبيت بيانات الصوت ← العربية، ثم أعد فتح الصفحة.');
        b.after(note);
      }
    });
    step.addEventListener('lesson-step-hidden', stop);
    const heading = step.querySelector('h4, .exercise-prompt, legend, p');
    (heading || step.firstChild) ? (heading || step.firstChild).after(b) : step.append(b);
  }
}
