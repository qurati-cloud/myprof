export const rates=[['0.65','متوسطة'],['0.45','بطيئة'],['0.30','بطيئة جدًا'],['0.20','الأبطأ']];
export function getRate(){try{const n=Number(localStorage.getItem('academy-speech-rate'));if(rates.some(([v])=>Number(v)===n))return n}catch{}return .65}
export function bindRate(select){select.replaceChildren(...rates.map(([v,t])=>new Option(t,v)));select.value=rates.find(([v])=>Number(v)===getRate())[0];select.addEventListener('change',()=>{try{localStorage.setItem('academy-speech-rate',select.value)}catch{}});return select}
export function rateControl(anchor){const label=document.createElement('label');label.textContent='سرعة الاستماع ';label.append(bindRate(document.createElement('select')));anchor.before(label)}
