import { mountExercise } from './exercises.js';

function text(tag, content) {
  const node = document.createElement(tag);
  node.textContent = content;
  return node;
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

export function renderLessonBlock(root, block, label) {
  if (block.spec) {
    mountExercise(root, block.spec);
    if (typeof block.hint === 'string' && block.hint.trim()) {
      const hint = document.createElement('details');
      hint.append(text('summary', 'أظهر التلميح'), text('p', block.hint));
      root.append(hint);
    }
    return;
  }
  root.append(text('h4', label || 'نشاط'), text('p', block.content || block.text || ''));
  if (block.type === 'handwriting') drawingPad(root);
}
