// "المعلّم AI": typed writing gets instant, rule-based feedback from the Worker.
import { speak } from './voice.js?v=20261223-help';
const endpoint = 'https://myprof-ai-api.quraaty.workers.dev/api/academy/tutor';
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
export function mountTutors(steps, lessonId, helpLanguage) {
  for (const step of steps) {
    if (!['handwriting', 'freeExpression', 'sentenceComposition', 'paragraphComposition'].includes(step.dataset.activityType)) continue;
    if (step.dataset.activityType === 'sentenceComposition' && step.querySelector('button:not(.voice-button)')) continue;
    if (step.querySelector('.ai-tutor')) continue;
    const box = el('div', 'ai-tutor');
    const label = el('label', 'ai-tutor-label', 'اكتب هنا وسيصحّح لك المعلّم AI');
    const area = el('textarea');
    area.rows = 3; area.maxLength = 600; area.dir = 'rtl'; area.lang = 'ar';
    area.placeholder = 'اكتب جملتك بالعربية…';
    label.append(area);
    const go = el('button', 'ai-tutor-go', '✨ صحّح لي');
    go.type = 'button';
    const out = el('div', 'ai-tutor-result'); out.setAttribute('aria-live', 'polite');
    go.addEventListener('click', async () => {
      const text = area.value.trim();
      if (!text) { area.focus(); return; }
      go.disabled = true; out.replaceChildren(el('p', 'ai-tutor-wait', 'Loading… المعلّم AI يراجع النحو والصرف والإملاء'));
      try {
        const r = await fetch(endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ lessonId, blockId: step.dataset.activityId, text, helpLanguage }), signal: AbortSignal.timeout(75000) });
        const data = await r.json().catch(() => ({}));
        if (!r.ok || !data.success) { out.replaceChildren(el('p', 'ai-tutor-error', data.message || 'تعذّر التصحيح الآن.')); return; }
        out.dataset.verdict = data.verdict;
        const head = el('p', 'ai-tutor-verdict', data.verdict === 'correct' ? '✓ أحسنت! كتابتك صحيحة.' : 'هذه كتابتك بعد التصحيح:');
        const fixed = el('p', 'ai-tutor-fixed', data.corrected);
        fixed.lang = 'ar';
        const listen = el('button', 'voice-button', '🔊 استمع');
        listen.type = 'button';
        listen.addEventListener('click', () => speak(data.corrected, listen));
        const notes = el('ul', 'ai-tutor-notes');
        for (const n of data.notes || []) notes.append(el('li', '', n));
        const praise = data.praise ? el('p', 'ai-tutor-praise', data.praise) : '';
        const badge = el('small', 'ai-tutor-badge', 'تصحيح AI · يراجعه المدرّس عند الحاجة');
        out.replaceChildren(head, fixed, listen, notes, praise, badge);
        if (data.verdict === 'correct') step.dispatchEvent(new Event('lesson-step-complete'));
      } catch (error) { out.replaceChildren(el('p', 'ai-tutor-error', error?.name === 'TimeoutError' ? 'تأخّر الرد. حاول مرة أخرى بعد قليل.' : 'لا يوجد اتصال الآن. حاول لاحقًا.')); }
      finally { go.disabled = false; }
    });
    box.append(label, go, out);
    step.append(box);
  }
}
