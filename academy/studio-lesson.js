import { mountExercise } from './exercises.js';

function text(tag, content) {
  const node = document.createElement(tag);
  node.textContent = content;
  return node;
}

// [[word]] marks a highlighted part of a rule line.
function marked(tag, line, className) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  String(line).split(/(\[\[.*?\]\])/).forEach(part => {
    if (!part) return;
    if (part.startsWith('[[')) node.append(text('mark', part.slice(2, -2)));
    else node.append(document.createTextNode(part));
  });
  return node;
}

function say(word, button) {
  import('./voice.js').then(voice => voice.speak(word, button)).catch(() => {});
}

// Book-style blocks: vocabulary cards, rule boards, paragraphs with a title, dialogues.
function richBlock(root, block, label) {
  if (Array.isArray(block.cards)) {
    root.append(text('h4', block.title || label || 'كلمات'));
    const grid = document.createElement('div');
    grid.className = 'vocab-grid';
    for (const card of block.cards) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'vocab-card';
      b.setAttribute('aria-label', card.word + ' — ' + (card.en || ''));
      if (card.root) {
        // Older learners: root, then the word, then its meaning (مختار الصحاح order).
        const meaning = text('small', card.meaning || '');
        meaning.className = 'vocab-meaning';
        b.append(text('span', card.root), text('strong', card.word), meaning, text('small', card.en || ''));
        b.firstChild.className = 'vocab-root';
      } else {
        b.append(text('span', card.emoji || ''), text('strong', card.word), text('small', [card.en, card.fr].filter(Boolean).join(' · ')));
        b.firstChild.className = 'vocab-emoji';
      }
      b.onclick = () => say(card.word, b);
      grid.append(b);
    }
    root.append(grid);
    return true;
  }
  if (Array.isArray(block.lines)) {
    const box = document.createElement('div');
    box.className = 'rule-board';
    box.append(text('h4', block.title || label || ''));
    const list = document.createElement('ul');
    for (const line of block.lines) list.append(marked('li', line));
    box.append(list);
    root.append(box);
    return true;
  }
  if (Array.isArray(block.paragraphs)) {
    const box = document.createElement('article');
    box.className = 'reading-card';
    if (block.emoji) box.append(text('div', block.emoji)), box.lastChild.className = 'reading-emoji';
    box.append(text('h4', block.title || label || ''));
    for (const para of block.paragraphs) box.append(text('p', para));
    root.append(box);
    return true;
  }
  if (Array.isArray(block.turns)) {
    root.append(text('h4', block.title || label || ''));
    const chat = document.createElement('div');
    chat.className = 'chat';
    const speakers = [...new Set(block.turns.map(turn => turn.who))];
    for (const turn of block.turns) {
      const row = document.createElement('div');
      row.className = 'chat-row ' + (speakers.indexOf(turn.who) % 2 ? 'other' : 'self');
      row.append(text('span', turn.who), text('p', turn.say));
      row.firstChild.className = 'chat-who';
      chat.append(row);
    }
    root.append(chat);
    return true;
  }
  if (block.type === 'handwriting' && block.model) {
    root.append(text('h4', label || 'نشاط'), text('p', block.content || ''));
    drawingPad(root);
    const model = document.createElement('details');
    model.append(text('summary', 'نَمُوذَجٌ لِلْمُقَارَنَةِ بَعْدَ الْكِتَابَةِ'), text('p', block.model));
    root.append(model);
    return true;
  }
  return false;
}

function drawingPad(root) {
  const canvas = document.createElement('canvas');
  canvas.width = 900;
  canvas.height = 260;
  canvas.className = 'lesson-writing-pad';
  canvas.setAttribute('aria-label', 'مساحة الكتابة بالقلم أو بالإصبع');
  const context = canvas.getContext('2d');
  if (!context) return;
  context.strokeStyle = '#183e35';
  context.fillStyle = '#183e35';
  context.lineWidth = 5;
  context.lineCap = 'round';
  let active = null;

  function point(event) {
    const bounds = canvas.getBoundingClientRect();
    return [
      (event.clientX - bounds.left) * canvas.width / bounds.width,
      (event.clientY - bounds.top) * canvas.height / bounds.height
    ];
  }

  canvas.addEventListener('pointerdown', event => {
    if (active !== null || (event.pointerType === 'mouse' && event.button !== 0)) return;
    active = event.pointerId;
    canvas.setPointerCapture(active);
    const [x, y] = point(event);
    context.beginPath();
    context.arc(x, y, 2.5, 0, 2 * Math.PI);
    context.fill();
    context.beginPath();
    context.moveTo(x, y);
  });
  canvas.addEventListener('pointermove', event => {
    if (active !== event.pointerId) return;
    const [x, y] = point(event);
    context.lineTo(x, y);
    context.stroke();
    context.beginPath();
    context.moveTo(x, y);
  });
  for (const name of ['pointerup','pointercancel','lostpointercapture']) {
    canvas.addEventListener(name, event => {
      if (event.pointerId === active) active = null;
    });
  }
  const clear = text('button', 'مسح الكتابة');
  clear.type = 'button';
  clear.addEventListener('click', () => context.clearRect(0, 0, canvas.width, canvas.height));
  root.append(canvas, clear);
}

function recordingPlayer(root, id, recordingFile, previewUrls) {
  const sources = [['m','صوت الرجل'],['f','صوت المرأة']]
    .map(([voice, label]) => ({label, file:recordingFile(id + '-' + voice + '.mp3')}))
    .filter(source => source.file);
  if (!sources.length) {
    const link = text('a', 'اختر ملفات التسجيلات لمعاينة هذا المقطع');
    link.href = '#recording-review';
    root.append(link);
    return;
  }
  let url;
  mountRecordingPlayer(root,sources,source => {
    if (url) {
      URL.revokeObjectURL(url);
      previewUrls.delete(url);
    }
    url = URL.createObjectURL(source.file);
    previewUrls.add(url);
    return url;
  });
}

export function mountRecordingPlayer(root, sources, sourceUrl = source => source.url, label) {
  const controls = document.createElement('div');
  controls.className = 'lesson-audio-controls';
  const voice = document.createElement('select');
  sources.forEach((source, index) => voice.add(new Option(source.label, String(index))));
  const translate = label || (value => value);
  const voiceLabel = text('label', translate('الصوت'));
  voiceLabel.append(voice);

  const speed = document.createElement('select');
  for (const [label, rate] of [['متوسطة',1],['بطيئة',0.85],['بطيئة جدًا',0.7],['الأبطأ',0.55]]) {
    speed.add(new Option(translate(label), String(rate)));
  }
  const speedLabel = text('label', translate('سرعة الاستماع'));
  speedLabel.append(speed);
  const player = document.createElement('audio');
  player.controls = true;
  player.preload = 'none';
  const status = text('p', '');
  status.setAttribute('role', 'status');
  let fallbackUrl = '';
  function selectVoice() {
    const source = sources[Number(voice.value)];
    fallbackUrl = source.fallbackUrl;
    player.src = sourceUrl(source);
    player.playbackRate = Number(speed.value);
    status.textContent = '';
  }
  voice.addEventListener('change', selectVoice);
  speed.addEventListener('change', () => { player.playbackRate = Number(speed.value); });
  player.addEventListener('error', () => {
    if (fallbackUrl) {
      player.src = fallbackUrl;
      fallbackUrl = '';
      player.playbackRate = Number(speed.value);
      status.textContent = 'التسجيل المرفوع غير متاح مؤقتًا. اضغط تشغيل للاستماع إلى الصوت المولّد.';
      return;
    }
    status.textContent = 'تعذر تشغيل الملف. تحقق من أنه تسجيل MP3 صالح.';
  });
  if (label) {
    const command = text('button', '');
    command.className = 'lesson-listen';
    command.type = 'button';
    function updateCommand() {
      command.textContent = player.paused || player.ended ? '▶ ' + translate('استمع') : '⏸ ' + translate('أوقف الاستماع مؤقتًا');
    }
    for (const event of ['play','pause','ended','emptied','error']) {
      player.addEventListener(event, updateCommand);
    }
    command.addEventListener('click', async () => {
      if (!player.paused && !player.ended) {
        player.pause();
        return;
      }
      try { await player.play(); } catch (error) {
        if (error.name !== 'AbortError' && !status.textContent) {
          status.textContent = translate('تعذّر تشغيل التسجيل.');
        }
      }
      updateCommand();
    });
    const settings = document.createElement('details');
    settings.className = 'lesson-audio-options';
    settings.append(text('summary', translate('خيارات الاستماع')), voiceLabel, speedLabel, player);
    controls.append(command, settings, status);
    updateCommand();
  } else {
    controls.append(voiceLabel, speedLabel, player, status);
  }
  root.append(controls);
  selectVoice();
  return player;
}

export function renderLessonBlock(root, block, label, recordingFile, previewUrls) {
  if (block.spec) {
    mountExercise(root, block.spec);
    if (typeof block.hint === 'string' && block.hint.trim()) {
      const hint = document.createElement('details');
      hint.append(text('summary', 'أظهر التلميح'), text('p', block.hint));
      root.append(hint);
    }
    return;
  }
  if (richBlock(root, block, label)) return;
  root.append(text('h4', label || 'نشاط'), text('p', block.content || block.text || ''));
  if (block.type === 'handwriting') drawingPad(root);
  if (block.type === 'audio' && typeof block.audioId === 'string') {
    recordingPlayer(root, block.audioId, recordingFile, previewUrls);
  }
}
