import { recordingRows, matchRecordings } from './recordings.mjs';

const arabicNumber = new Intl.NumberFormat('ar');
const element = (tag, text) => Object.assign(document.createElement(tag), {textContent:text});

function assessmentForm(label, assessment) {
  const form = element('form', '');
  form.append(element('h4', label), element('p', assessment.instruction));
  assessment.items.forEach((item, index) => {
    const field = element('fieldset', '');
    field.append(element('legend', 'البطاقة ' + arabicNumber.format(index + 1)));
    for (const choice of item.choices) {
      const option = element('label', '');
      const radio = document.createElement('input');
      Object.assign(radio, {type:'radio', name:'item-' + index, value:choice, required:true});
      option.append(radio, document.createTextNode(choice));
      field.append(option);
    }
    form.append(field);
  });
  const button = element('button', 'عرض النتيجة');
  button.type = 'submit';
  const result = element('p', '');
  result.setAttribute('role', 'status');
  form.append(button, result);
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    const selected = new FormData(form);
    const correct = assessment.items.filter((item, index) => selected.get('item-' + index) === item.answer).length;
    result.textContent = 'تمييز البطاقات: ' + arabicNumber.format(correct) + ' من ' + arabicNumber.format(assessment.items.length);
  });
  return form;
}

export function renderUnitAssessment(root, unit) {
  const assessment = unit.assessment;
  if (!assessment) {
    root.replaceChildren();
    root.hidden = true;
    return;
  }
  for (const stage of [assessment.baseline, assessment.exit]) {
    if (typeof stage?.instruction !== 'string' || !Array.isArray(stage.items) || !stage.items.length ||
        stage.items.some(item => !Array.isArray(item?.choices) ||
          !item.choices.every(choice => typeof choice === 'string') || !item.choices.includes(item.answer))) {
      throw Error('تعذر قراءة بطاقات التقييم في الملف.');
    }
  }
  const note = element('p', 'يسجل المدرّس القراءة الشفهية والكتابة على حدة.');
  const reviews = Array.isArray(assessment.reviewDays)
    ? element('p', 'المراجعة بعد ' + assessment.reviewDays.map(day => arabicNumber.format(day)).join('، ') + ' أيام.')
    : element('p', '');
  root.replaceChildren(element('h3', unit.title || 'تقييم الوحدة'),
    assessmentForm('القياس القبلي', assessment.baseline),
    assessmentForm('القياس الختامي', assessment.exit), note, reviews);
  root.hidden = false;
}

export function mountRecordingReview(root) {
  const manifest = root.querySelector('[data-manifest]');
  const audio = root.querySelector('[data-recordings]');
  const output = root.querySelector('[data-recording-status]');
  const list = root.querySelector('ul');
  const exportButton = root.querySelector('button');
  let entries = [];
  let matched = new Map();
  let revision = 0;
  function update() {
    const files = [...audio.files];
    const result = matchRecordings(entries, files);
    matched = new Map(result.matched.map(row => [row.filename, row.file]));
    const filenames = (...groups) => groups.flat().map(item => typeof item === 'string' ? item : item.filename);
    output.textContent = 'مطابق: ' + arabicNumber.format(result.matched.length) +
      '، ناقص: ' + arabicNumber.format(result.missing.length) +
      '، مكرر: ' + arabicNumber.format(result.duplicates.length) +
      '، غير معروف: ' + arabicNumber.format(result.unknown.length);
    list.replaceChildren(...filenames(result.missing, result.duplicates, result.unknown).map(name => element('li', name)));
  }
  manifest.addEventListener('change', async () => {
    const selection = ++revision;
    const files = [...manifest.files];
    entries = [];
    matched.clear();
    output.textContent = '';
    audio.value = '';
    exportButton.disabled = audio.disabled = true;
    list.replaceChildren();
    if (!files.length) return;
    try {
      const data = await Promise.all(files.map(async file => JSON.parse(await file.text())));
      if (selection !== revision) return;
      if (data.some(manifest => !Array.isArray(manifest?.entries) || !manifest.entries.length)) {
        throw Error('أحد ملفات التسجيلات فارغ أو غير صالح.');
      }
      const cues = data.flatMap(manifest => manifest.entries);
      recordingRows(cues);
      entries = cues;
      exportButton.disabled = audio.disabled = false;
      update();
    } catch (error) {
      if (selection === revision) output.textContent = error.message;
    }
  });
  audio.addEventListener('change', update);
  exportButton.addEventListener('click', () => {
    const byId = new Map(entries.map(entry => [entry.id, entry]));
    const csvCell = value => {
      let text = String(value ?? '');
      if (/^[=+@-]/.test(text.trimStart())) text = "'" + text;
      return '"' + text.replaceAll('"', '""') + '"';
    };
    const rows = [['اسم الملف','الصوت','النص المضبوط','الاستعمال'],
      ...recordingRows(entries).map(row => [row.filename, row.voice === 'm' ? 'رجل' : 'امرأة', row.text,
        byId.get(row.id).usage || row.category])];
    const url = URL.createObjectURL(new Blob(['\uFEFF', rows.map(row => row.map(csvCell).join(',')).join('\r\n')],
      {type:'text/csv;charset=utf-8'}));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'myprof-recordings.csv';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
  return filename => matched.get(filename);
}
