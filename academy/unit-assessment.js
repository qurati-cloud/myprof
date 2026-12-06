import { compareTrial } from './trial-report.mjs';

const digits = new Intl.NumberFormat('ar', {numberingSystem:'arab'});
const storageKey = 'myprof-unit-assessments-v1';
const el = (tag, value) => Object.assign(document.createElement(tag), {textContent:value});

function loadScores() {
  try {
    const value = JSON.parse(localStorage.getItem(storageKey) || '{}');
    if (value && typeof value === 'object' && !Array.isArray(value)) return value;
  } catch {}
  return {};
}

let scores = loadScores();

function validScore(value, total) {
  return Number.isInteger(value) && value >= 0 && value <= total;
}

let formSequence = 0;

function makeForm(questions, title, includeDiacritics, visualSkill, labelText, onSave, helpLanguage='en') {
  const form = el('form','');
  const formId = ++formSequence;
  const status = el('p','');
  status.setAttribute('role','status');
  form.append(el('h4',title));
  questions.forEach(({answer,choices,passage,passageTranslations,prompt:questionPrompt},index) => {
    const group = el('fieldset','');
    const prompt = el('legend',labelText(visualSkill ? 'النموذج المطلوب' : includeDiacritics ? 'الحرف بحركته' : 'الحرف المطلوب') + ' · ');
    const model = el('span',includeDiacritics ? answer : answer.replace(/[\u064B-\u0652]/gu,''));
    model.className = 'assessment-letter';
    if (passage && questionPrompt) {
      prompt.textContent = labelText(questionPrompt);
      const text = el('p', passage);
      text.id = 'reading-passage-' + formId + '-' + index;
      group.setAttribute('aria-describedby', text.id);
      group.append(prompt, text);
      const translatedPassage = passageTranslations?.[helpLanguage];
      if (translatedPassage) { const translation = el('p',translatedPassage); translation.lang = helpLanguage; translation.dir = 'auto'; translation.className = 'translated-help'; group.append(translation); }
    } else {
      prompt.append(model);
      group.append(prompt);
    }
    for (const choice of choices) {
      const label = el('label','');
      const input = document.createElement('input');
      Object.assign(input,{type:'radio',name:'card-' + index,value:choice,required:true});
      label.append(input,document.createTextNode(choice));
      group.append(label);
    }
    form.append(group);
  });
  const save = el('button',labelText('احفظ النتيجة'));
  save.type = 'submit';
  form.append(save,status);
  form.addEventListener('submit',event => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    const selected = new FormData(form);
    const missed = questions.flatMap((item, index) => item.answer === selected.get('card-' + index) ? [] : [index]);
    onSave({ correct: questions.length - missed.length, missed });
  });
  return form;
}

export function mountUnitAssessment(root, unit, label = text => text, { guidedExit, onBaseline, helpLanguage='en' } = {}) {
  const includeDiacritics = unit.includeDiacritics === true;
  const comprehension = ['comprehension','mixed'].includes(unit.kind);
  const skill = comprehension ? 'فهم المقروء' : unit.visualSkill || (includeDiacritics ? 'تمييز الحركات القصيرة بصريًا' : 'تمييز الحروف بصريًا');
  const key = (guidedExit ? 'trial:' : '') + unit.id + ':' + unit.revision;
  const total = unit.baseline.length;
  const hasParallelForm = total > 0 && total === unit.exit.length;
  if (!hasParallelForm) return;
  const scaleId = key + (comprehension ? ':comprehension' : ':visual');
  const labelResult = score => digits.format(score) + ' / ' + digits.format(total);
  const memoryScore = value => ({skill,scaleId,score:value / total,reviewed:true});
  let statusMessage = '';

  function remember(stage, { correct, missed }) {
    const result = guidedExit ? { [stage]: correct, [stage + 'Missed']: missed } : { [stage]: correct };
    scores = {...scores,[key]:{...scores[key],...result}};
    try {
      localStorage.setItem(storageKey,JSON.stringify(scores));
      statusMessage = 'حُفظت النتيجة في هذا المتصفح.';
    } catch {
      statusMessage = 'النتيجة متاحة حتى إغلاق الصفحة.';
    }
    draw();
  }

  function missedLetters(questions, indexes) {
    return Array.isArray(indexes) ? [...new Set(indexes.map(index => questions[index]?.answer).filter(Boolean))] : [];
  }

  function draw() {
    const {baseline,exit,baselineMissed,exitMissed} = scores[key] || {};
    const focus = missedLetters(unit.baseline, baselineMissed);
    const hasBaseline = validScore(baseline,total);
    const hasExit = validScore(exit,total) && hasBaseline;
    guidedExit?.replaceChildren();
    onBaseline?.(hasBaseline ? { correct:baseline, total, focus } : null);
    const instruction = comprehension ? 'اقرأ كل نص قصير ثم اختر إجابة السؤال عنه.'
      : unit.visualSkill ? 'اختر البطاقة المطابقة للنموذج المعروض.'
      : includeDiacritics ? 'اختر البطاقة المطابقة للحرف وحركته.'
      : 'اختر البطاقة المطابقة للحرف المعروض.';
    const teacherReview = comprehension ? 'يراجع المدرّس التعبير والنطق والكتابة بصورة منفصلة.'
      : 'يراجع المدرّس النطق والكتابة بصورة منفصلة.';
    root.replaceChildren(el('h3',label('قياس تقدّم الوحدة')),
      el('p',label(instruction)),el('p',label(teacherReview)));
    if (!hasBaseline) {
      root.append(makeForm(unit.baseline,label('القياس القبلي'),includeDiacritics,unit.visualSkill,label,correct => remember('baseline',correct),helpLanguage));
    } else {
      root.append(el('p',label('القياس القبلي') + ' · ' + labelResult(baseline)));
      if (!hasExit) {
        const followup = el('details','');
        followup.append(el('summary',label('افتح القياس الختامي بعد دراسة الوحدة')),
          makeForm(unit.exit,label('القياس الختامي'),includeDiacritics,unit.visualSkill,label,correct => remember('exit',correct),helpLanguage));
        (guidedExit || root).append(followup);
      } else {
        root.append(el('p',label('القياس الختامي') + ' · ' + labelResult(exit)));
        const remaining = missedLetters(unit.exit, exitMissed);
        if (guidedExit && remaining.length) {
          root.append(el('p', label('راجع هذه البطاقات بعد القياس الختامي') + ' · ' + remaining.join('، ')));
        }
        const [report] = compareTrial([memoryScore(baseline)],[memoryScore(exit)]);
        if (report) {
          const change = report.changePercentagePoints;
          const magnitude = digits.format(Math.abs(change));
          const text = change === 0 ? label('بقيت النتيجة كما هي.') :
            label(change > 0 ? 'زيادة بالنقاط المئوية' : 'انخفاض بالنقاط المئوية') + ' · ' + magnitude;
          root.append(el('p',text));
        }
      }
    }
    const status = el('p',statusMessage ? label(statusMessage) : '');
    status.setAttribute('role','status');
    root.append(status);
  }

  draw();
}
