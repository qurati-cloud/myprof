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

function makeForm(questions, title, includeDiacritics, visualSkill, onSave) {
  const form = el('form','');
  const formId = ++formSequence;
  const status = el('p','');
  status.setAttribute('role','status');
  form.append(el('h4',title));
  questions.forEach(({answer,choices,passage,prompt:questionPrompt},index) => {
    const group = el('fieldset','');
    const prompt = el('legend',visualSkill ? 'النموذج المطلوب: ' : includeDiacritics ? 'الحرف بحركته: ' : 'الحرف المطلوب: ');
    const model = el('span',includeDiacritics ? answer : answer.replace(/[\u064B-\u0652]/gu,''));
    model.className = 'assessment-letter';
    if (passage && questionPrompt) {
      prompt.textContent = questionPrompt;
      const text = el('p', passage);
      text.id = 'reading-passage-' + formId + '-' + index;
      group.setAttribute('aria-describedby', text.id);
      group.append(prompt, text);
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
  const save = el('button','احفظ النتيجة');
  save.type = 'submit';
  form.append(save,status);
  form.addEventListener('submit',event => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    const selected = new FormData(form);
    const correct = questions.filter((item,index) => item.answer === selected.get('card-' + index)).length;
    onSave(correct);
  });
  return form;
}

export function mountUnitAssessment(root, unit) {
  const includeDiacritics = unit.includeDiacritics === true;
  const comprehension = unit.kind === 'comprehension';
  const skill = comprehension ? 'فهم المقروء' : unit.visualSkill || (includeDiacritics ? 'تمييز الحركات القصيرة بصريًا' : 'تمييز الحروف بصريًا');
  const key = unit.id + ':' + unit.revision;
  const total = unit.baseline.length;
  const hasParallelForm = total > 0 && total === unit.exit.length;
  if (!hasParallelForm) return;
  const scaleId = key + (comprehension ? ':comprehension' : ':visual');
  const labelResult = score => digits.format(score) + ' من ' + digits.format(total);
  const memoryScore = value => ({skill,scaleId,score:value / total,reviewed:true});
  let statusMessage = '';

  function remember(stage, correct) {
    scores = {...scores,[key]:{...scores[key],[stage]:correct}};
    try {
      localStorage.setItem(storageKey,JSON.stringify(scores));
      statusMessage = 'حُفظت النتيجة في هذا المتصفح.';
    } catch {
      statusMessage = 'النتيجة متاحة حتى إغلاق الصفحة.';
    }
    draw();
  }

  function draw() {
    const {baseline,exit} = scores[key] || {};
    const hasBaseline = validScore(baseline,total);
    const hasExit = validScore(exit,total) && hasBaseline;
    root.replaceChildren(el('h3','قياس تقدّم الوحدة'),
      el('p',comprehension
        ? 'اقرأ كل نص قصير ثم اختر إجابة السؤال عنه. يراجع المدرّس التعبير والنطق والكتابة بصورة منفصلة.'
        : unit.visualSkill
        ? 'اختر البطاقة المطابقة للنموذج المعروض. يراجع المدرّس النطق والكتابة بصورة منفصلة.'
        : includeDiacritics
        ? 'اختر البطاقة المطابقة للحرف وحركته. يراجع المدرّس النطق والكتابة بصورة منفصلة.'
        : 'اختر البطاقة المطابقة للحرف المعروض. يراجع المدرّس النطق والكتابة بصورة منفصلة.'));
    if (!hasBaseline) {
      root.append(makeForm(unit.baseline,'القياس القبلي',includeDiacritics,unit.visualSkill,correct => remember('baseline',correct)));
    } else {
      root.append(el('p','القياس القبلي: ' + labelResult(baseline)));
      if (!hasExit) {
        const followup = el('details','');
        followup.append(el('summary','افتح القياس الختامي بعد دراسة الوحدة'),
          makeForm(unit.exit,'القياس الختامي',includeDiacritics,unit.visualSkill,correct => remember('exit',correct)));
        root.append(followup);
      } else {
        root.append(el('p','القياس الختامي: ' + labelResult(exit)));
        const [report] = compareTrial([memoryScore(baseline)],[memoryScore(exit)]);
        if (report) {
          const change = report.changePercentagePoints;
          const magnitude = digits.format(Math.abs(change));
          const text = change === 0 ? 'بقيت النتيجة كما هي.' :
            change > 0 ? 'زادت النتيجة ' + magnitude + ' نقطة مئوية.' :
              'انخفضت النتيجة ' + magnitude + ' نقطة مئوية.';
          root.append(el('p',text));
        }
      }
    }
    const status = el('p',statusMessage);
    status.setAttribute('role','status');
    root.append(status);
  }

  draw();
}
