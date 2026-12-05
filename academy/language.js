export const languages={ar:'العربية',en:'English',fr:'Français',tr:'Türkçe',es:'Español',de:'Deutsch',ms:'Bahasa Melayu'};
const messages={ar:['إجابة صحيحة','حاول مرة أخرى','مطلوب اعتماد الإجابات أولًا','لغة المساعدة'],en:['Correct answer','Try again','Answers must be approved first','Support language'],fr:['Bonne réponse','Réessayez','Les réponses doivent être validées','Langue d’aide'],tr:['Doğru cevap','Tekrar deneyin','Yanıtlar önce onaylanmalıdır','Yardım dili'],es:['Respuesta correcta','Inténtalo de nuevo','Las respuestas deben aprobarse primero','Idioma de ayuda'],ms:['Jawapan betul','Cuba lagi','Jawapan perlu disahkan dahulu','Bahasa bantuan'],de:['Richtige Antwort','Versuche es erneut','Antworten müssen zuerst freigegeben werden','Hilfssprache']};
export function language(){try{const l=localStorage.getItem('academy-language');if(l in languages)return l}catch{}const l=navigator.language.split('-')[0];return l in languages?l:'en'}
export function feedback(index,l=language()){return messages.ar[index]+(l==='ar'?'':' — '+messages[l][index])}
export function translationMode(level){return level<=2?'full':level===3?'toggle':level===4?'onDemand':'optional'}
export function translated(value,lang=language()){return typeof value==='object'&&value!==null?value[lang]||'': ''}
export function languagePicker(root,onChange){const label=document.createElement('label'),select=document.createElement('select');label.textContent=messages[language()][3]+' ';for(const [k,v] of Object.entries(languages))select.add(new Option(v,k));select.value=language();select.onchange=()=>{try{localStorage.setItem('academy-language',select.value)}catch{}onChange()};label.append(select);root.append(label)}

const answerMessages = {
  empty:['أدخل إجابة أولًا.','Enter an answer first.','Saisis d’abord une réponse.','Primero escribe una respuesta.','Masukkan jawapan dahulu.','Önce bir yanıt gir.'],
  marks:['بعض الحركات ناقصة. أضفها ثم تحقّق مرة أخرى.','Some vowel marks are missing. Add them and check again.','Il manque des voyelles. Ajoute-les puis vérifie à nouveau.','Faltan algunos signos vocálicos. Añádelos y vuelve a comprobar.','Beberapa tanda vokal belum lengkap. Tambahkannya dan semak semula.','Bazı harekeler eksik. Ekle ve tekrar kontrol et.'],
  review:['تحتاج هذه الإجابة إلى مراجعة المدرّس.','Your teacher needs to review this answer.','Ton enseignant doit examiner cette réponse.','Tu docente debe revisar esta respuesta.','Guru perlu menyemak jawapan ini.','Bu yanıtı öğretmenin incelemeli.'],
};
export function answerFeedback(type, lang = language()) {
  const [arabic, ...translations] = answerMessages[type];
  const index = ['en','fr','es','ms','tr'].indexOf(lang);
  return index < 0 ? arabic : arabic + ' · ' + translations[index];
}
