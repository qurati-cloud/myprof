import { mountExercise } from './exercises.js?v=20261203';

const finish = {
  adult: {
    passage:'وَصَلَتْ لَيْلَى إِلَى الْمَكْتَبَةِ السَّاعَةَ الثَّالِثَةَ. بَحَثَتْ عَنْ كِتَابٍ عَنِ النَّبَاتَاتِ. وَجَدَتِ الْكِتَابَ عَلَى الرَّفِّ، ثُمَّ قَرَأَتْ صَفْحَةً مِنْهُ.',
    questions:[
      ['مَتَى وَصَلَتْ لَيْلَى؟','السَّاعَةَ الثَّالِثَةَ','السَّاعَةَ الرَّابِعَةَ','السَّاعَةَ السَّادِسَةَ'],
      ['أَيْنَ وَجَدَتْ لَيْلَى الْكِتَابَ؟','عَلَى الرَّفِّ','فِي الْحَقِيبَةِ','تَحْتَ الْمَقْعَدِ'],
      ['مَاذَا فَعَلَتْ بَعْدَ أَنْ وَجَدَتِ الْكِتَابَ؟','قَرَأَتْ صَفْحَةً','كَتَبَتْ رِسَالَةً','رَجَعَتْ إِلَى الْبَيْتِ'],
    ],
    speaking:'احكِ لمعلّمك ماذا فعلت ليلى، ثم صف في جملتين زيارة إلى مكتبة.',
    writing:'ألّف ثلاث جمل عن زيارة إلى مكتبة. اذكر وقت الوصول وما بحثت عنه وما فعلته في النهاية.',
  },
  child: {
    passage:'خَرَجَ مُحَمَّدٌ وَحَبِيبَةُ إِلَى الْحَدِيقَةِ. وَضَعَ مُحَمَّدٌ الْكُرَةَ تَحْتَ الْمَقْعَدِ. رَأَتْ حَبِيبَةُ عُصْفُورًا فَوْقَ غُصْنٍ. ثُمَّ طَارَ الْعُصْفُورُ.',
    questions:[
      ['أَيْنَ ذَهَبَ مُحَمَّدٌ وَحَبِيبَةُ؟','إِلَى الْحَدِيقَةِ','إِلَى الْمَدْرَسَةِ','إِلَى الْمَكْتَبَةِ'],
      ['أَيْنَ وَضَعَ مُحَمَّدٌ الْكُرَةَ؟','تَحْتَ الْمَقْعَدِ','عَلَى الطَّاوِلَةِ','فِي الْحَقِيبَةِ'],
      ['مَاذَا فَعَلَ الْعُصْفُورُ؟','طَارَ','نَامَ','أَكَلَ'],
    ],
    speaking:'اِحْكِ لِمُعَلِّمِكَ فِي جُمْلَتَيْنِ مَاذَا فَعَلَ مُحَمَّدٌ وَمَاذَا رَأَتْ حَبِيبَةُ.',
    writing:'أَلِّفْ جُمْلَتَيْنِ عَنْ شَيْئَيْنِ تَرَاهُمَا فِي الْحَدِيقَةِ.',
  },
};

function append(root,tag,text) {
  const element = document.createElement(tag);
  element.textContent = text;
  root.append(element);
  return element;
}

export function mountReadingFinish(root,track,bilingual,language) {
  const activity = finish[track];
  root.replaceChildren();
  append(root,'p',bilingual('اقرأ النص على مهل ثم أجب.'));
  append(root,'p',activity.passage).lang = 'ar';
  const results = new Map();
  for (const [index,[prompt,answer,...other]] of activity.questions.entries()) {
    const options = [...other];
    options.splice((index+1)%3,0,answer);
    const exercise = append(root,'div','');
    mountExercise(exercise,{type:'quiz',prompt:bilingual(prompt),items:options,answers:[answer]},correct=>{
      results.set(index,correct);
      if (results.size === activity.questions.length) {
        score.textContent = bilingual('نتيجة فهم المقروء في هذا التدريب') + ' · ' +
          [...results.values()].filter(Boolean).length + ' / ' + activity.questions.length;
      }
    },language);
  }
  const score = append(root,'p','');
  score.setAttribute('role','status');
  append(root,'h4',bilingual('التعبير الشفهي'));
  append(root,'p',bilingual(activity.speaking));
  append(root,'h4',bilingual('التعبير الكتابي'));
  const label = append(root,'label',bilingual(activity.writing));
  const answer = append(label,'textarea','');
  answer.rows = 4;
  answer.lang = 'ar';
  answer.dir = 'rtl';
  answer.maxLength = 4000;
  const draftKey = 'academy-reading-writing-v1:' + track;
  try { answer.value = localStorage.getItem(draftKey) || ''; } catch {}
  const save = append(root,'button',bilingual('احفظ مسودة التعبير'));
  save.type = 'button';
  const draftStatus = append(root,'p','');
  draftStatus.setAttribute('role','status');
  save.onclick = () => {
    try {
      if (answer.value.trim()) localStorage.setItem(draftKey,answer.value);
      else localStorage.removeItem(draftKey);
      draftStatus.textContent = bilingual('حُفظت المسودة في هذا المتصفح.');
    } catch {
      draftStatus.textContent = bilingual('تعذّر حفظ المسودة في هذا المتصفح.');
    }
  };
  answer.oninput = () => { draftStatus.textContent = ''; };
  append(root,'p',bilingual('اعرض إجابتك على معلّمك لمراجعة التعبير.'));
}
