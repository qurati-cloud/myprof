// Translates only authored UI source, never meeting titles, files, names, chat or board data.
const rows=`
هذا الرابط لصف آخر. اكتب اسمك من جديد للدخول.|This link is for another class. Enter your name again to join.|Ce lien concerne une autre classe. Saisissez à nouveau votre nom pour entrer.
السبورة|Whiteboard|Tableau
المعلم يشرح الآن على السبورة. سيسمح لك بالكتابة عند الحاجة.|The teacher is explaining on the whiteboard. You will be allowed to write when needed.|L’enseignant explique au tableau. Vous pourrez écrire quand ce sera nécessaire.
ارفع يدك|Raise hand|Lever la main
أنزل يدك|Lower hand|Baisser la main
انتظر قليلًا|Please wait|Veuillez patienter
أخبرنا المعلم بوصولك. سيُدخلك إلى الصف بعد لحظات.|The teacher has been told you are here and will let you in shortly.|L’enseignant sait que vous êtes là et vous fera entrer dans un instant.
أبقِ هذه الصفحة مفتوحة.|Keep this page open.|Gardez cette page ouverte.
دليل سريع|Quick guide|Guide rapide
: أسفل الشاشة، اضغط لتشغيلها أو إيقافها.|: at the bottom of the screen; press to turn it on or off.|: en bas de l’écran ; appuyez pour l’activer ou la désactiver.
: بجانبها، اضغط ليسمعك الآخرون.|: next to it; press so others can hear you.|: à côté ; appuyez pour que les autres vous entendent.
: عندما تريد أن تتكلم أو تسأل.|: when you want to speak or ask.|: quand vous voulez parler ou poser une question.
: يفتحها المعلم، وتكتب عليها عندما يسمح لك.|: the teacher opens it; you write when allowed.|: l’enseignant l’ouvre ; vous écrivez quand il vous y autorise.
: الزر الأحمر للخروج.|: the red button to leave.|: le bouton rouge pour quitter.
فهمت|Got it|Compris
الدخول إلى الصف|Join the class|Rejoindre le cours
اكتب اسمك ليعرفك المعلم، ثم اضغط «دخول الصف». لا تحتاج إلى حساب.|Type your name so the teacher knows you, then press “Join class”. No account needed.|Saisissez votre nom pour que l’enseignant vous reconnaisse, puis appuyez sur « Entrer dans le cours ». Aucun compte nécessaire.
اسمك |Your name |Votre nom 
دخول الصف|Join class|Entrer dans le cours
لديك حساب؟ سجّل الدخول|Have an account? Sign in|Vous avez un compte ? Connectez-vous
اكتب اسمك (حرفان على الأقل).|Type your name (at least two letters).|Saisissez votre nom (au moins deux lettres).
محاولات كثيرة. انتظر قليلًا ثم أعد المحاولة.|Too many attempts. Wait a little and try again.|Trop de tentatives. Patientez un peu puis réessayez.
تعذر الدخول. تأكد من الرابط ثم أعد المحاولة.|Could not join. Check the link and try again.|Impossible d’entrer. Vérifiez le lien puis réessayez.
اكتب اسمك ثم اضغط «دخول الصف».|Type your name, then press “Join class”.|Saisissez votre nom puis appuyez sur « Entrer dans le cours ».
 (ضيف)| (guest)| (invité)
📁 ملفات ودروس|📁 Files & lessons|📁 Fichiers et leçons
حفظ وفتح الدروس، PDF، الصور|Save and open lessons, PDF, images|Enregistrer et ouvrir des leçons, PDF, images
إخفاء الفيديو|Hide video|Masquer la vidéo
إظهار الفيديو|Show video|Afficher la vidéo
هذا المتصفح أو الجهاز لا يدعم مشاركة الشاشة. استخدم Chrome أو Edge أو Safari على الكمبيوتر.|This browser or device does not support screen sharing. Use Chrome, Edge or Safari on a computer.|Ce navigateur ou appareil ne prend pas en charge le partage d’écran. Utilisez Chrome, Edge ou Safari sur un ordinateur.
نظام الجهاز يمنع المتصفح من تسجيل الشاشة. على Mac: إعدادات النظام ← الخصوصية والأمن ← تسجيل الشاشة، فعّل Google Chrome، ثم أغلق Chrome بالكامل (Cmd+Q) وافتحه من جديد.|Your system is blocking the browser from recording the screen. On a Mac: System Settings → Privacy & Security → Screen Recording, enable Google Chrome, then quit Chrome completely (Cmd+Q) and reopen it.|Le système empêche le navigateur d’enregistrer l’écran. Sur Mac : Réglages Système → Confidentialité et sécurité → Enregistrement de l’écran, activez Google Chrome, puis quittez complètement Chrome (Cmd+Q) et rouvrez-le.
أُلغيت مشاركة الشاشة. اضغط «مشاركة» واختر ما تريد ثم «مشاركة».|Screen sharing was cancelled. Press “Share”, choose what to share, then “Share”.|Partage d’écran annulé. Appuyez sur « Partager », choisissez quoi partager puis « Partager ».
مسح كل ما رسمته وكتبته أنت على هذه الصفحة؟ لن يُمسح ما أضافه الآخرون.|Clear everything you drew or wrote on this page? Others’ work will not be cleared.|Effacer tout ce que vous avez dessiné ou écrit sur cette page ? Le travail des autres ne sera pas effacé.
مسح رسوماتي|Clear my drawings|Effacer mes dessins
مسح ما رسمته أنت فقط|Clear only what you drew|Effacer uniquement vos dessins
مسح السبورة المشتركة|Clear the shared whiteboard|Effacer le tableau partagé
الخادم غير متاح مؤقتًا؛ تتم إعادة المحاولة تلقائيًا.|The server is temporarily unavailable; retrying automatically.|Le serveur est temporairement indisponible ; nouvelle tentative automatique.
تعذر تشغيل الكاميرا: قد تكون مستخدمة في برنامج أو تبويب آخر (مثل Zoom أو FaceTime أو تبويب ومضة آخر). أغلقه ثم اضغط زر الكاميرا مجددًا.|Could not start the camera: it may be in use by another app or tab (such as Zoom, FaceTime or another Wamdah tab). Close it, then press the camera button again.|Impossible de démarrer la caméra : elle est peut-être utilisée par une autre application ou un autre onglet (Zoom, FaceTime ou un autre onglet Wamdah). Fermez-le puis appuyez de nouveau sur le bouton caméra.
تعذر تشغيل الميكروفون: قد يكون مستخدمًا في برنامج أو تبويب آخر. أغلقه ثم اضغط زر الميكروفون مجددًا.|Could not start the microphone: it may be in use by another app or tab. Close it, then press the microphone button again.|Impossible de démarrer le micro : il est peut-être utilisé par une autre application ou un autre onglet. Fermez-le puis appuyez de nouveau sur le bouton micro.
لم يُسمح باستخدام الكاميرا. اضغط رمز القفل بجانب عنوان الموقع واسمح بالكاميرا. على Mac تأكد أيضًا من: إعدادات النظام ← الخصوصية والأمن ← الكاميرا.|Camera access was not allowed. Click the lock icon next to the site address and allow the camera. On a Mac, also check System Settings → Privacy & Security → Camera.|L’accès à la caméra n’est pas autorisé. Cliquez sur le cadenas près de l’adresse du site et autorisez la caméra. Sur Mac, vérifiez aussi Réglages Système → Confidentialité et sécurité → Caméra.
لم يُسمح باستخدام الميكروفون. اضغط رمز القفل بجانب عنوان الموقع واسمح بالميكروفون. على Mac تأكد أيضًا من: إعدادات النظام ← الخصوصية والأمن ← الميكروفون.|Microphone access was not allowed. Click the lock icon next to the site address and allow the microphone. On a Mac, also check System Settings → Privacy & Security → Microphone.|L’accès au micro n’est pas autorisé. Cliquez sur le cadenas près de l’adresse du site et autorisez le micro. Sur Mac, vérifiez aussi Réglages Système → Confidentialité et sécurité → Micro.
لم يُعثر على كاميرا متصلة بهذا الجهاز.|No camera was found on this device.|Aucune caméra n’a été trouvée sur cet appareil.
لم يُعثر على ميكروفون متصل بهذا الجهاز.|No microphone was found on this device.|Aucun micro n’a été trouvé sur cet appareil.
وصلت إلى الحد الأقصى للدروس المحفوظة (20). احذف درسًا قديمًا أولًا.|You have reached the maximum of 20 saved lessons. Delete an old lesson first.|Vous avez atteint la limite de 20 leçons enregistrées. Supprimez d’abord une ancienne leçon.
مساحة الدروس المحفوظة ممتلئة. احذف درسًا قديمًا أولًا.|Saved lesson storage is full. Delete an old lesson first.|L’espace des leçons enregistrées est plein. Supprimez d’abord une ancienne leçon.
السبورة أكبر من الحد المسموح لحفظ الدرس.|The whiteboard exceeds the size allowed for a saved lesson.|Le tableau dépasse la taille autorisée pour une leçon enregistrée.
لم يعد هذا الدرس موجودًا.|This lesson no longer exists.|Cette leçon n’existe plus.
تعذر قراءة الدرس المحفوظ.|The saved lesson could not be read.|Impossible de lire la leçon enregistrée.
إنهاء هذه الجلسة؟ تبقى السبورة والملفات محفوظة في الغرفة الدائمة، ويبقى رابطها كما هو.|End this session? The whiteboard and files stay in the permanent room, and its link stays the same.|Terminer cette séance ? Le tableau et les fichiers restent dans la salle permanente, et son lien ne change pas.
انتهت الجلسة. الغرفة الدائمة متاحة بالرابط نفسه.|Session ended. The permanent room remains available at the same link.|Séance terminée. La salle permanente reste disponible au même lien.
غرفة دائمة مغلقة|Closed permanent room|Salle permanente fermée
غرفة دائمة: رابط ثابت تعود إليه، وتبقى السبورة محفوظة بين الجلسات|Permanent room: a fixed link to return to, with the whiteboard kept between sessions|Salle permanente : un lien fixe où revenir, avec le tableau conservé entre les séances
غرفة دائمة|Permanent room|Salle permanente
إغلاق الغرفة نهائيًا|Close room permanently|Fermer définitivement la salle
إغلاق الغرفة الدائمة نهائيًا؟ لن يعمل رابطها بعد ذلك، وتُحذف سبورتها خلال يوم. احفظها في دروسك أولًا إن احتجت إليها.|Close the permanent room for good? Its link will stop working and its whiteboard will be deleted within a day. Save it to your lessons first if you need it.|Fermer définitivement la salle permanente ? Son lien ne fonctionnera plus et son tableau sera supprimé sous un jour. Enregistrez-le d’abord dans vos leçons si besoin.
اكتب عنوان الغرفة|Enter the room title|Saisissez le titre de la salle
أُنشئت الغرفة الدائمة. رابطها ثابت، وتبقى سبورتها محفوظة بين الجلسات.|Permanent room created. Its link is fixed and its whiteboard is kept between sessions.|Salle permanente créée. Son lien est fixe et son tableau est conservé entre les séances.
إنشاء الغرفة الدائمة|Create permanent room|Créer la salle permanente
حفظ في دروسي|Save to my lessons|Enregistrer dans mes leçons
دروسي المحفوظة|My saved lessons|Mes leçons enregistrées
دروسي|My lessons|Mes leçons
لا دروس محفوظة بعد.|No saved lessons yet.|Aucune leçon enregistrée.
سيستبدل صفحات السبورة الحالية. هل تتابع؟|will replace the current whiteboard pages. Continue?|remplacera les pages actuelles du tableau. Continuer ?
تم فتح الدرس: |Lesson opened: |Leçon ouverte : 
نهائيًا من دروسك؟|permanently from your lessons?|définitivement de vos leçons ?
تحديث الدرس|Update lesson|Mettre à jour la leçon
بالسبورة الحالية؟ اختر «إلغاء» لحفظها درسًا جديدًا.|with the current whiteboard? Choose “Cancel” to save it as a new lesson.|avec le tableau actuel ? Choisissez « Annuler » pour l’enregistrer comme nouvelle leçon.
اسم الدرس|Lesson name|Nom de la leçon
حُفظ الدرس في حسابك: |Lesson saved to your account: |Leçon enregistrée dans votre compte : 
أدوات العناصر المحددة|Selected item tools|Outils des éléments sélectionnés
تحديد متعدد|Multiple selection|Sélection multiple
تحديد كل العناصر|Select all items|Sélectionner tous les éléments
تكرار المحدد|Duplicate selection|Dupliquer la sélection
نسخ المحدد|Copy selection|Copier la sélection
لصق العناصر المنسوخة|Paste copied items|Coller les éléments copiés
نقل إلى الأمام|Bring to front|Mettre au premier plan
نقل إلى الخلف|Send to back|Mettre à l’arrière-plan
حذف المحدد|Delete selection|Supprimer la sélection
تصغير مساحة السبورة|Zoom out whiteboard|Réduire le tableau
إعادة حجم السبورة|Reset whiteboard zoom|Réinitialiser le zoom du tableau
تكبير مساحة السبورة|Zoom in whiteboard|Agrandir le tableau
العناصر المحددة: |Selected items: |Éléments sélectionnés : 
نُسخت العناصر إلى الحافظة: |Items copied: |Éléments copiés : 
يمكن نسخ 30 عنصرًا على الأكثر في المرة الواحدة.|You can copy at most 30 items at a time.|Vous pouvez copier au plus 30 éléments à la fois.
الشاشة كاملة|Entire screen|Écran entier
نافذة برنامج|Application window|Fenêtre d’application
علامة تبويب في المتصفح|Browser tab|Onglet du navigateur
في Safari وFirefox وعلى الهواتف يعرض المتصفح نافذته الخاصة لاختيار ما تشاركه.|In Safari, Firefox and on phones, the browser shows its own picker for what to share.|Dans Safari, Firefox et sur mobile, le navigateur affiche son propre sélecteur de partage.
تجري مشاركة الشاشة كاملة.|Sharing the entire screen.|Partage de l’écran entier en cours.
تجري مشاركة نافذة برنامج.|Sharing an application window.|Partage d’une fenêtre d’application en cours.
تجري مشاركة علامة تبويب.|Sharing a browser tab.|Partage d’un onglet en cours.
فتح درس محفوظ|Open saved lesson|Ouvrir une leçon enregistrée
مؤشر المدرس|Teacher pointer|Pointeur de l’enseignant
ملف السبورة أكبر من الحد المسموح (3.9 MB).|Whiteboard file exceeds the 3.9 MB limit.|Le fichier du tableau dépasse la limite de 3,9 Mo.
أنه الرسم قبل فتح الدرس|Finish drawing before opening the lesson|Terminez le dessin avant d’ouvrir la leçon
انتظر مزامنة السبورة أولًا.|Wait for the whiteboard to synchronize first.|Attendez la synchronisation du tableau.
ملف السبورة غير صالح.|Invalid whiteboard file.|Fichier de tableau non valide.
فتح الدرس المحفوظ سيستبدل صفحات السبورة الحالية. احفظها أولًا إن احتجت إليها. هل تتابع؟|Opening the saved lesson replaces the current whiteboard pages. Save them first if needed. Continue?|Ouvrir la leçon enregistrée remplace les pages actuelles du tableau. Enregistrez-les d’abord si nécessaire. Continuer ?
تم فتح الدرس المحفوظ.|Saved lesson opened.|Leçon enregistrée ouverte.
تغيرت السبورة؛ أعد المحاولة بعد مزامنتها.|Whiteboard changed; retry after synchronization.|Le tableau a changé ; réessayez après la synchronisation.

الجهاز المختار غير متاح. افتح اختبار الأجهزة واختر جهازًا آخر أو الجهاز الافتراضي.|The selected device is unavailable. Open the device test and select another or the default device.|L’appareil sélectionné est indisponible. Ouvrez le test des appareils et choisissez un autre appareil ou celui par défaut.

كاميرا النظام الافتراضية|Default system camera|Caméra système par défaut
ميكروفون النظام الافتراضي|Default system microphone|Microphone système par défaut
مخرج الصوت|Audio output|Sortie audio
مخرج النظام الافتراضي|Default system output|Sortie système par défaut
تحديث قائمة الأجهزة|Refresh devices|Actualiser les appareils
اختيار مخرج الصوت غير مدعوم هنا؛ استعمل إعدادات النظام.|Audio output selection is unsupported; use system settings.|Sélection de sortie audio non prise en charge ; utilisez les réglages système.
تم اختيار مخرج الصوت.|Audio output selected.|Sortie audio sélectionnée.
تعذر اختيار مخرج الصوت؛ استعمل إعدادات النظام.|Cannot select audio output; use system settings.|Impossible de choisir la sortie audio ; utilisez les réglages système.
جاري التحقق من صورة الكاميرا…|Checking camera image…|Vérification de l’image de la caméra…
توقفت الكاميرا. اخترها وأعد الاختبار.|Camera stopped. Select it and retry.|La caméra s’est arrêtée. Sélectionnez-la et réessayez.
الكاميرا متصلة لكن لا تصل صورة. جرّب كاميرا أخرى أو أغلق البرامج التي تستخدمها.|Camera connected but no image received. Try another camera or close apps using it.|Caméra connectée sans image. Essayez une autre caméra ou fermez les applications qui l’utilisent.
الصورة سوداء أو الإضاءة ضعيفة جدًا. اختر كاميرا أخرى، أو جرّب الكاميرا في تطبيق آخر.|Image is black or very dark. Choose another camera or test it in another app.|Image noire ou très sombre. Choisissez une autre caméra ou testez-la dans une autre application.
الكاميرا تعمل والصورة ظاهرة.|Camera working; image visible.|Caméra fonctionnelle ; image visible.
تعذر التحقق من الصورة؛ افحص المعاينة بنفسك.|Unable to verify image; check the preview yourself.|Impossible de vérifier l’image ; vérifiez l’aperçu.
تم فتح الكاميرا؛ تحقق من الصورة.|Camera opened; check the image.|Caméra ouverte ; vérifiez l’image.

اختبار مسار الاتصال المباشر|Test direct connection path|Tester le chemin de connexion directe
لا يستخدم هذا الفحص الكاميرا أو الميكروفون، ولا يعرض عناوين الشبكة.|This test uses neither camera nor microphone and displays no network addresses.|Ce test n’utilise ni caméra ni micro et n’affiche aucune adresse réseau.
المتصفح لا يدعم WebRTC|WebRTC is not supported by this browser|Ce navigateur ne prend pas en charge WebRTC
نجح تبادل البيانات المحلي عبر WebRTC.|Local WebRTC data exchange succeeded.|Échange local de données WebRTC réussi.
لم ينجح تبادل البيانات المحلي عبر WebRTC.|Local WebRTC data exchange failed.|Échec de l’échange local de données WebRTC.
تعذر اختبار الاتصال المحلي عبر WebRTC.|Unable to test local WebRTC connectivity.|Impossible de tester la connexion WebRTC locale.
نجح اكتشاف مسار STUN. هذا لا يضمن الاتصال بشبكة الطالب.|STUN discovery succeeded. This does not guarantee connection to the student's network.|Découverte STUN réussie. Cela ne garantit pas la connexion au réseau de l’élève.
لم يُكتشف مسار STUN؛ جرّب شبكة أخرى إذا تعذر الاتصال بالطالب.|No STUN path discovered; try another network if connection to the student fails.|Aucun chemin STUN détecté ; essayez un autre réseau si la connexion à l’élève échoue.
تعذر اختبار مسار STUN.|Unable to test STUN discovery.|Impossible de tester la découverte STUN.
انتهت مهلة الاتصال بالخادم؛ ستتم إعادة المحاولة.|Server connection timed out; retrying.|Délai de connexion au serveur dépassé ; nouvelle tentative.

تسجيل عينة صوتية (10 ثوانٍ)|Record an audio sample (10 seconds)|Enregistrer un échantillon audio (10 secondes)
إيقاف العينة|Stop sample|Arrêter l’échantillon
العينة تبقى على جهازك ولا تُرفع إلى الخادم. استخدم سماعات الأذن في وضع التلاوة.|The sample stays on your device. Use headphones in recitation mode.|L’échantillon reste sur votre appareil. Utilisez un casque en mode récitation.
اختر اختبار الميكروفون لتطبيق إعدادات الصوت الخام.|Test your microphone to apply raw audio settings.|Testez le microphone pour appliquer les réglages audio bruts.
استمع إلى العينة المحلية.|Listen to the local sample.|Écoutez l’échantillon local.
تسجيل عينة محلية…|Recording local sample…|Enregistrement local…
تعذر تسجيل العينة.|Unable to record sample.|Impossible d’enregistrer l’échantillon.

تلاوة وقراءة (صوت خام)|Recitation and reading (raw audio)|Récitation et lecture (audio brut)
استخدم سماعات الأذن. تُطلب إيقاف معالجة الميكروفون عند تشغيله.|Use headphones. Microphone processing will be requested off when it starts.|Utilisez un casque. La désactivation des traitements sera demandée à l’activation du micro.
أوقف المتصفح معالجات الميكروفون الثلاث. استخدم سماعات الأذن.|The browser reports all three microphone processing options off. Use headphones.|Le navigateur indique que les trois traitements sont désactivés. Utilisez un casque.
تنبيه: الجهاز أو المتصفح ما زال يطبق بعض معالجة الصوت. استخدم سماعات الأذن وافحص إعدادات الميكروفون.|Warning: some audio processing remains enabled. Use headphones and check microphone settings.|Attention : certains traitements restent actifs. Utilisez un casque et vérifiez le micro.
طُلب إيقاف المعالجة؛ المتصفح لا يؤكد جميع الإعدادات. استخدم سماعات الأذن.|Processing was requested off; not all settings are confirmed by the browser. Use headphones.|Désactivation demandée ; certains réglages ne sont pas confirmés. Utilisez un casque.

أولوية الصوت|Audio priority|Priorité audio
فقد الصوت|Audio packet loss|Perte audio
فقد الفيديو|Video packet loss|Perte vidéo
تذبذب الصوت|Audio jitter|Gigue audio
الرفع المتاح تقديريًا|Estimated upload bandwidth|Débit montant estimé

جاري إعادة الاتصال تلقائيًا…|Reconnecting automatically…|Reconnexion automatique…
تعذر استعادة الاتصال تلقائيًا؛ جرّب إعادة الاتصال أو افحص الشبكة.|Automatic recovery failed; reconnect or check your network.|Échec de la reconnexion automatique ; reconnectez-vous ou vérifiez le réseau.

رفع اليد|Raise hand|Lever la main
خفض يدي|Lower my hand|Baisser ma main
طلب الكلام|Request to speak|Demander la parole
إلغاء طلب الكلام|Cancel speaking request|Annuler la demande de parole
طلب الكلام قيد الانتظار|Speaking request pending|Demande de parole en attente
اليد مرفوعة|Hand raised|Main levée
الإذن بالكلام|Allow speaking|Donner la parole
خفض اليد|Lower hand|Baisser la main
يطلب الكلام|Requests to speak|Demande la parole
يرفع يده|Hand raised|Main levée
تعيين مساعد|Make cohost|Nommer coorganisateur
إلغاء تعيين المساعد|Remove cohost|Retirer le coorganisateur
مساعد المضيف|Cohost|Coorganisateur
تثبيت الصورة|Pin video|Épingler la vidéo
إلغاء التثبيت|Unpin video|Désépingler la vidéo
منع مشاركة الشاشة|Block screen sharing|Bloquer le partage d’écran
السماح بمشاركة الشاشة|Allow screen sharing|Autoriser le partage d’écran
منع مشاركة الشاشة للجميع|Block all screen sharing|Bloquer tout partage d’écran
السماح للجميع بمشاركة الشاشة|Allow all screen sharing|Autoriser tout partage d’écran
مشاركة الشاشة ممنوعة|Screen sharing blocked|Partage d’écran bloqué

كتم الجميع|Mute everyone|Couper tous les micros
السماح للجميع بالميكروفون|Allow all microphones|Autoriser tous les micros
إيقاف فيديو الجميع|Stop all video|Couper toutes les vidéos
السماح للجميع بالفيديو|Allow all video|Autoriser toutes les vidéos
السماح بالميكروفون|Allow microphone|Autoriser le micro
كتم الميكروفون|Mute microphone|Couper le micro
السماح بالفيديو|Allow video|Autoriser la vidéo
إيقاف الفيديو|Stop video|Couper la vidéo
الميكروفون ممنوع|Microphone blocked|Micro bloqué
الفيديو ممنوع|Video blocked|Vidéo bloquée
المضيف لم يسمح بتشغيل هذا الجهاز|The host has blocked this device|L’hôte a bloqué cet appareil

وضع الصوت|Audio mode|Mode audio
تلاوة وقراءة|Recitation and reading|Récitation et lecture
محادثة|Conversation|Conversation

اجتماع فردي|Individual meeting|Réunion individuelle

محاذاة الفقرات|Paragraph alignment|Alignement des paragraphes
محاذاة لليمين|Align right|Aligner à droite
محاذاة لليسار|Align left|Aligner à gauche
توسيط|Center|Centrer
ضبط النص|Justify|Justifier

نص السبورة|Whiteboard text|Texte du tableau
اكتب هنا|Type here|Écrivez ici
تثبيت النص|Apply text|Valider le texte
التحقق من البريد الإلكتروني غير متاح حاليًا. لا يمكن إنشاء حساب جديد أو استعادة كلمة المرور حتى تفعيل خدمة البريد.|Email verification is currently unavailable. New registration and password recovery require email service activation.|La vérification du courriel est actuellement indisponible. L’inscription et la récupération du mot de passe nécessitent l’activation du service de courriel.
تحديد وتحريك|Select and move|Sélectionner et déplacer
فتح السبورة|Open whiteboard|Ouvrir le tableau
إخفاء السبورة|Hide whiteboard|Masquer le tableau
خيارات المشاركة|Sharing options|Options de partage
الشاشة أو نافذة برنامج أو علامة تبويب|Screen, application window or browser tab|Écran, fenêtre d’application ou onglet
إيقاف مشاركة الشاشة|Stop screen sharing|Arrêter le partage d’écran
المشاركة جارية|Sharing in progress|Partage en cours
إعادة إرسال رابط التأكيد|Resend verification link|Renvoyer le lien de confirmation
ينبغي تأكيد البريد أولًا. افتح رسالة التأكيد أو اطلب إرسالها مجددًا.|Verify your email first. Open the confirmation message or request another.|Confirmez votre courriel. Ouvrez le message ou demandez un nouveau lien.
أُرسل رابط التأكيد. افتح بريدك.|Verification link sent. Open your email.|Lien de confirmation envoyé. Ouvrez votre courriel.

حساب جديد|New account|Nouveau compte
إبقائي مسجّل الدخول|Keep me signed in|Rester connecté
تم تأكيد بريدك الإلكتروني. يمكنك الآن تسجيل الدخول.|Your email is verified. You can now sign in.|Votre courriel est confirmé. Vous pouvez maintenant vous connecter.
أرسلنا رابط تأكيد إلى بريدك. افتح الرسالة واضغط الرابط، ثم سجّل الدخول.|We sent a confirmation link. Open the email, select the link, then sign in.|Nous avons envoyé un lien de confirmation. Ouvrez le courriel, cliquez sur le lien, puis connectez-vous.
أدخل كلمة المرور التي اخترتها عند التسجيل|Enter the password you chose when signing up|Saisissez le mot de passe choisi à l’inscription
لتأكيد الحساب على جهاز آخر، أدخل كلمة المرور التي اخترتها.|To confirm on another device, enter the password you chose.|Pour confirmer sur un autre appareil, saisissez le mot de passe choisi.
إرسال البريد غير متاح حاليًا. أعد المحاولة لاحقًا.|Email delivery is currently unavailable. Try again later.|L’envoi de courriels est indisponible. Réessayez plus tard.
الحساب موجود أو غير متاح. سجّل الدخول أو استعد كلمة المرور.|Account already exists or is unavailable. Sign in or reset your password.|Le compte existe ou est indisponible. Connectez-vous ou réinitialisez le mot de passe.
إذا كان البريد مؤهلًا، ستصلك رسالة لاستعادة كلمة المرور.|If eligible, you will receive a password reset email.|Si admissible, vous recevrez un courriel de réinitialisation.
تعذر تأكيد البريد.|Could not verify email.|Impossible de confirmer le courriel.

الاسم الأول|First name|Prénom
اسم العائلة|Last name|Nom de famille
إنشاء حساب جديد|Create a new account|Créer un nouveau compte
أدخل الاسم الأول واسم العائلة.|Enter your first and last name.|Saisissez votre prénom et votre nom.
إبقائي مسجّل الدخول على هذا الجهاز (30 يومًا)|Keep me signed in on this device (30 days)|Rester connecté sur cet appareil (30 jours)
الدخول باستخدام حساب خارجي (قيد الإعداد)|External account sign-in (not yet enabled)|Connexion via un compte externe (pas encore activée)

اختبار الأجهزة|Device check|Test des appareils
اختبار الكاميرا|Test camera|Tester la caméra
اختبار الميكروفون|Test microphone|Tester le microphone
إيقاف الأجهزة|Stop devices|Arrêter les appareils
مستوى صوت الميكروفون|Microphone level|Niveau du microphone
اختبار الاتصال بالخادم|Test server connection|Tester la connexion au serveur
تكبير السبورة|Focus board|Agrandir le tableau
تصغير السبورة|Exit board focus|Réduire le tableau
فحص جودة الاتصال|Check connection quality|Vérifier la qualité de connexion
جودة الكاميرا|Camera quality|Qualité de la caméra
تلقائية|Automatic|Automatique
اقتصادية|Data saver|Économique
عالية|High|Élevée
اتصال عبر الترحيل|Relayed connection|Connexion via relais
اتصال مباشر|Direct connection|Connexion directe
مسار غير محدد|Unknown route|Route inconnue
فقد الحزم|Packet loss|Perte de paquets
لا يوجد اتصال بمشارك بعد|No participant connection yet|Aucune connexion à un participant
إنشاء حساب|Create account|Créer un compte
تأكيد البريد الإلكتروني|Verify email|Confirmer le courriel
حساب المدير يحتاج إلى تأكيد البريد أولًا|The owner account must verify its email first|Le compte propriétaire doit d’abord confirmer son courriel
هذا الحساب لا يملك صلاحية الإدارة|This account has no administration permission|Ce compte ne possède pas les droits d’administration
العودة إلى الاجتماعات|Back to meetings|Retour aux réunions
التسجيل العادي|Regular registration|Inscription ordinaire
على الكومبيوتر استخدم رمز التثبيت في شريط العنوان أو قائمة المتصفح.|On your computer use the install icon in the address bar or browser menu.|Sur votre ordinateur utilisez l’icône d’installation ou le menu du navigateur.
في Chrome افتح القائمة، ثم تثبيت التطبيق أو إضافة إلى الشاشة الرئيسية.|In Chrome open the menu, then Install app or Add to Home Screen.|Dans Chrome ouvrez le menu, puis Installer ou Ajouter à l’écran d’accueil.
على Mac في Safari اختر ملف ثم إضافة إلى Dock، أو استخدم تثبيت التطبيق في Chrome.|On Mac in Safari choose File then Add to Dock, or install in Chrome.|Sur Mac dans Safari choisissez Fichier puis Ajouter au Dock, ou installez dans Chrome.

اجتمع، تواصل، وتعاون|Meet, connect and collaborate|Réunissez-vous, communiquez et collaborez
اجتماعاتك ودروسك عن بُعد، في مساحة واحدة مع ومضة|Your online meetings and lessons in one space|Vos réunions et cours en ligne dans un seul espace
سجّل الدخول للبدء، أو افتح رابط الاجتماع الذي أُرسل إليك|Sign in to start, or open the invitation you received|Connectez-vous ou ouvrez le lien reçu
تسجيل الدخول أو إنشاء حساب|Sign in or create an account|Se connecter ou créer un compte
نسخة تجريبية لاجتماع فردي|Meeting pilot|Version pilote des réunions
الاتصال المباشر قد يتعذر على بعض الشبكات؛ خدمة|Direct connectivity may fail on some networks;|La connexion directe peut échouer sur certains réseaux ;
اختيارية ولم تُفعّل افتراضيًا|is optional and not enabled by default|est facultatif et désactivé par défaut
تثبيت التطبيق|Install app|Installer l’application
تحقق من حسابي|Check my account|Vérifier mon compte
بدء اجتماع|Start meeting|Démarrer une réunion
اجتماع جماعي (تجريبي|Group meeting (pilot|Réunion de groupe (pilote
جدولة اجتماع|Schedule meeting|Planifier une réunion
اجتماعاتي|My meetings|Mes réunions
دخول الاجتماع|Join meeting|Rejoindre la réunion
عنوان الاجتماع|Meeting title|Titre de la réunion
الموعد (توقيت جهازك|Date and time (device time zone|Date et heure (fuseau de votre appareil
نوع الاجتماع|Meeting type|Type de réunion
فردي|Individual|Individuelle
جماعي|Group|De groupe
التكرار|Repeat|Répétition
مرة واحدة|Once|Une fois
يوميًا|Daily|Chaque jour
أسبوعيًا|Weekly|Chaque semaine
عدد الاجتماعات|Number of meetings|Nombre de réunions
إنشاء رابط الموعد|Create invitation|Créer le lien
تنزيل التسجيل المحلي|Download local recording|Télécharger l’enregistrement local
رابط الحصة|Meeting link|Lien de réunion
نسخ الرابط|Copy link|Copier le lien
قبول المشارك|Admit participant|Admettre le participant
رفض|Reject|Refuser
السماح بالكتابة|Allow writing|Autoriser l’écriture
قفل الغرفة|Lock room|Verrouiller la salle
إنهاء الحصة|End meeting|Terminer la réunion
تسجيل الاجتماع محليًا|Local meeting recording|Enregistrement local de la réunion
لا يوجد تسجيل|No recording|Aucun enregistrement
طلب تسجيل|Request recording|Demander l’enregistrement
أوافق على التسجيل|I consent to recording|J’accepte l’enregistrement
بدء التسجيل|Start recording|Démarrer l’enregistrement
رفض أو إيقاف التسجيل|Decline or stop recording|Refuser ou arrêter l’enregistrement
بموافقة جميع المشاركين. يحفظ المضيف الملف على جهازه، بحد أقصى 15 دقيقة في التسجيل الواحد|All participants must consent. The host saves locally, up to 15 minutes per recording|Accord de tous requis. L’hôte enregistre sur son appareil, 15 minutes maximum par enregistrement
المشاركون وغرفة الانتظار|Participants and waiting room|Participants et salle d’attente
السبورة المشتركة|Shared whiteboard|Tableau blanc partagé
السابق|Previous|Précédent
صفحة جديدة|New page|Nouvelle page
التالي|Next|Suivant
حفظ ملف السبورة|Save board file|Enregistrer le tableau
تصدير|Export|Exporter
اللون|Color|Couleur
السماكة|Thickness|Épaisseur
إضافة نص|Add text|Ajouter du texte
النص|Text|Texte
اكتب ثم المس السبورة|Type, then tap the board|Saisissez le texte puis touchez le tableau
عربي|Arabic|Arabe
حجم النص|Text size|Taille du texte
تراجع|Undo|Annuler
مسح|Clear|Effacer
حفظ صورة|Save image|Enregistrer l’image
صورة للشرح|Image to annotate|Image à annoter
فتح|Open|Ouvrir
صفحة|Page|Page
إضافة صفحة للسبورة|Add page to board|Ajouter la page au tableau
إزالة الصورة|Remove image|Supprimer l’image
المشاركون|Participants|Participants
أنا|Me|Moi
المشارك الآخر|Other participant|Autre participant
الكاميرا|Camera|Caméra
الميكروفون|Microphone|Microphone
مشاركة الشاشة|Share screen|Partager l’écran
إعادة الاتصال|Reconnect|Reconnecter
تشغيل صوت المشارك|Play participant audio|Activer le son du participant
مغادرة|Leave|Quitter
المحادثة|Chat|Discussion
رسالة|Message|Message
إرسال|Send|Envoyer
ملفات الاجتماع|Meeting files|Fichiers de réunion
حتى 4 ملفات، 512|Up to 4 files, 512|4 fichiers maximum, 512
لكل ملف. تُحذف عند انتهاء صلاحية الغرفة. لا تفتح ملفات غير موثوقة|per file. Deleted when the room expires. Open only trusted files|par fichier. Supprimés à expiration de la salle. Ouvrez uniquement les fichiers fiables
اختر ملفًا|Choose a file|Choisir un fichier
سجّل الدخول أو أنشئ حسابًا مجانيًا من حسابي، ثم اضغط تحقق|Sign in or create a free account, then check your account|Connectez-vous ou créez un compte gratuit, puis vérifiez votre compte
إنشاء الحصة لأعضاء ومضة فقط|Only Wamdah hosts can create meetings|Seuls les hôtes Wamdah peuvent créer des réunions
الحصة غير متاحة أو انتهت صلاحيتها|Meeting unavailable or expired|Réunion indisponible ou expirée
لم يُسمح بالدخول|Admission denied|Accès refusé
الكتابة غير مسموحة|Writing is not allowed|Écriture non autorisée
خادم الاجتماعات غير مفعّل|Meeting server is not enabled|Serveur de réunions désactivé
بلغت السبورة الحد الحالي؛ احفظها قبل مسحها|Board limit reached; save before clearing|Limite du tableau atteinte ; enregistrez avant d’effacer
لم يحن موعد الاجتماع بعد. يمكنك الدخول قبل الموعد بـ15 دقيقة|Meeting not open yet. You may join 15 minutes early|La réunion ouvrira 15 minutes avant le début prévu
اختر موعدًا خلال الثلاثين يومًا المقبلة|Choose a date within the next 30 days|Choisissez une date dans les 30 prochains jours
تعذر الاتصال بالخادم|Could not connect to server|Connexion au serveur impossible
تعذر إكمال العملية|Could not complete the operation|Opération impossible
عودة إلى القلم|Return to pen|Revenir au stylet
اكتب النص أولًا|Enter text first|Saisissez le texte d’abord
اختر صورة أصغر من 10|Choose an image under 10|Choisissez une image de moins de 10
صيغة الصورة غير مدعومة|Unsupported image format|Format d’image non pris en charge
مشاركة الصورة مع المشارك؟ تأكد من حقك في مشاركتها|Share this image? Confirm your right to share it|Partager cette image ? Vérifiez votre droit de la partager
تعذر ضغط الصورة ضمن حد النسخة التجريبية|Image exceeds the pilot size limit|L’image dépasse la limite du pilote
اختر|Choose|Choisir
أصغر من 20|under 20|de moins de 20
سيبقى الملف الأصلي على جهازك؛ تُشارك الصفحة التي تختارها فقط. هل تريد المتابعة؟|The original file stays on your device; only the selected page is shared. Continue?|Le fichier original reste sur votre appareil ; seule la page choisie est partagée. Continuer ?
اختر صفحة|Choose a page|Choisissez une page
لإضافتها إلى السبورة|to add to the board|à ajouter au tableau
الحد الحالي 8 صفحات للسبورة|Board limit is currently 8 pages|Limite actuelle : 8 pages
رقم الصفحة غير صحيح|Invalid page number|Numéro de page invalide
تعذر ضغط الصفحة|Could not compress page|Compression de la page impossible
أضيفت صفحة|Added page|Page ajoutée
إلى السبورة المشتركة|to the shared board|au tableau partagé
مسح السبورة المشتركة؟|Clear shared board?|Effacer le tableau partagé ?
أنه الرسم قبل تغيير الصفحة|Finish drawing before changing page|Terminez le dessin avant de changer de page
المضيف|Host|Hôte
مشارك|Participant|Participant
المشارك|Participant|Participant
احفظ التسجيل قبل إغلاق الصفحة|Save the recording before closing the page|Enregistrez avant de fermer la page
التسجيل جارٍ لدى المضيف — يمكنك طلب إيقافه|Host is recording — you may stop it|L’hôte enregistre — vous pouvez arrêter
طلب تسجيل — موافقات|Recording request — approvals|Demande d’enregistrement — accords
انتهت الموافقة على التسجيل|Recording consent ended|Accord d’enregistrement terminé
احفظ التسجيل السابق أولًا؛ التسجيل الجديد سيحل محله في رابط التنزيل. متابعة؟|Save the previous recording first; the new download will replace its link. Continue?|Enregistrez le précédent fichier ; le nouveau lien le remplacera. Continuer ?
طلب تسجيل الصوت والصورة والسبورة على جهازك بعد موافقة الجميع؟|Request local audio, video and board recording with unanimous consent?|Demander un enregistrement local du son, de la vidéo et du tableau avec accord unanime ?
هل توافق على حفظ المضيف صوتك وصورتك والسبورة على جهازه؟|Do you consent to the host saving your audio, video and board locally?|Acceptez-vous que l’hôte conserve localement votre son, vidéo et tableau ?
تم إيقاف التسجيل|Recording stopped|Enregistrement arrêté
غير مكتمل|Incomplete|Incomplet
تنزيل|Download|Télécharger
حذف|Delete|Supprimer
حذف الملف من الاجتماع؟|Remove file from meeting?|Supprimer le fichier de la réunion ?
تغير الاجتماع|Meeting changed|Réunion modifiée
حجم الملف غير صحيح|Invalid file size|Taille de fichier invalide
الملف غير مكتمل|File incomplete|Fichier incomplet
اختر ملفًا حتى 512|Choose a file up to 512|Choisissez un fichier de 512
مشاركة هذا الملف مع المقبولين في الاجتماع؟|Share this file with admitted participants?|Partager ce fichier avec les participants admis ?
رفع|Uploading|Téléversement
تمت المشاركة|Shared|Partagé
يمكنه الكتابة|Can write|Peut écrire
منع الكتابة|Disable writing|Interdire l’écriture
إزالة|Remove|Retirer
إزالة المشارك؟|Remove participant?|Retirer le participant ?
ينتظر الدخول|Waiting to join|Attend l’admission
قبول|Admit|Admettre
اجتماع جماعي|Group meeting|Réunion de groupe
مشاركين|participants|participants
فُتح الاجتماع من نافذة أخرى|Meeting opened in another tab|Réunion ouverte dans un autre onglet
فتح الغرفة|Unlock room|Déverrouiller la salle
جاري تجهيز الاتصال|Preparing connection|Préparation de la connexion
جاري الاتصال|Connecting|Connexion
متصل بالصوت والصورة بحسب الأجهزة المفعلة|Connected with enabled media devices|Connecté avec les appareils activés
انقطع الاتصال مؤقتًا|Connection interrupted|Connexion interrompue
تعذر الاتصال المباشر؛ قد تحتاج الشبكة إلى|Direct connection failed; your network may need|Connexion directe impossible ; votre réseau peut nécessiter
انتهى الاتصال|Connection ended|Connexion terminée
انتظر قبول الدخول|Wait for admission|Attendez l’admission
إيقاف|Stop|Arrêter
تشغيل|Start|Activer
جاري إعادة الاتصال|Reconnecting|Reconnexion
انتهت الحصة|Meeting ended|Réunion terminée
أنت في غرفة الانتظار؛ انتظر قبول المدرس|You are in the waiting room; wait for admission|Vous êtes en salle d’attente ; attendez l’admission
المشارك الآخر مقبول. فعّل أجهزتك عند الاستعداد|Participant admitted. Enable devices when ready|Participant admis. Activez vos appareils lorsque vous êtes prêt
الحصة مفتوحة؛ أرسل الرابط إلى المشارك|Meeting open; share the link|Réunion ouverte ; partagez le lien
فُتحت الحصة من نافذة أخرى. أعد الدخول هنا عند الحاجة|Meeting opened in another tab. Rejoin here if needed|Réunion ouverte ailleurs. Rejoignez ici si nécessaire
تعذر معالجة إشارة الاتصال|Could not process connection signal|Signal de connexion non traité
تعذر التحقق من استمرار الموافقة|Could not verify continued consent|Impossible de vérifier le maintien du consentement
انتهى الاجتماع|Meeting ended|Réunion terminée
اضغط دخول الحصة|Select Join meeting|Sélectionnez Rejoindre la réunion
يمكنك إنشاء حصة|You can create a meeting|Vous pouvez créer une réunion
افتح رابط الحصة الذي أرسله المدرس|Open the invitation from your host|Ouvrez le lien envoyé par votre hôte
لا اجتماعات محفوظة بعد|No saved meetings yet|Aucune réunion enregistrée
منتهٍ|Ended|Terminée
مجدول|Scheduled|Planifiée
متاح|Available|Disponible
فتح الرابط|Open link|Ouvrir le lien
نُسخ رابط الاجتماع|Meeting link copied|Lien de réunion copié
إلغاء أو إنهاء|Cancel or end|Annuler ou terminer
غادر الاجتماع الحالي أولًا|Leave the current meeting first|Quittez la réunion en cours
إلغاء هذا الاجتماع أو إنهاؤه؟|Cancel or end this meeting?|Annuler ou terminer cette réunion ?
من|From|Du
إلى|to|au
رابط مستقل لكل موعد|Separate link for each occurrence|Lien distinct pour chaque occurrence
اختر مواعيد خلال 30 يومًا|Choose dates within 30 days|Choisissez des dates dans les 30 jours
تم إنشاء الموعد. انسخ الرابط وأرسله للمشاركين|Meeting scheduled. Copy and share the link|Réunion planifiée. Copiez et partagez le lien
تم إنشاء الرابط، لكن تعذر حفظه في قائمة اجتماعاتك. انسخه الآن|Link created but not saved in your meetings. Copy it now|Lien créé mais non enregistré. Copiez-le maintenant
رابط الاجتماع|Meeting link|Lien de réunion
تعذر حفظه في السجل؛ انسخ الرابط|Not saved in history; copy the link|Non enregistré dans l’historique ; copiez le lien
تعذر الإنشاء — أعد المحاولة|Creation failed — retry|Création impossible — réessayez
تم إنشاء كل المواعيد المتكررة|All recurring meetings created|Toutes les réunions récurrentes sont créées
أُنشئ بعض المواعيد؛ أعد المحاولة بنفس البيانات دون تكرار المواعيد الناجحة|Some meetings created; retry with the same details without duplicates|Certaines réunions créées ; réessayez avec les mêmes données sans doublons
أنهِ الحصة الحالية أولًا|End the current meeting first|Terminez la réunion en cours
رابط الاجتماع غير صالح|Invalid meeting link|Lien de réunion invalide
تغير رابط الاجتماع. اضغط دخول الاجتماع للمتابعة|Meeting link changed. Select Join meeting|Lien modifié. Sélectionnez Rejoindre la réunion
نُسخ رابط الحصة|Meeting link copied|Lien de réunion copié
إنهاء الحصة؟ احفظ السبورة أولًا|End meeting? Save your board first|Terminer la réunion ? Enregistrez le tableau d’abord
غادرت الحصة|You left the meeting|Vous avez quitté la réunion
حساب مستقل عن|Separate account from|Compte indépendant de
البريد الإلكتروني|Email|Courriel
كلمة المرور (12 حرفًا على الأقل|Password (at least 12 characters|Mot de passe (12 caractères minimum
إظهار كلمة المرور|Show password|Afficher le mot de passe
رمز الدعوة (للتسجيل التجريبي فقط|Invitation code (pilot registration only|Code d’invitation (pilote uniquement
تسجيل الدخول|Sign in|Se connecter
إنشاء حساب تجريبي|Create pilot account|Créer un compte pilote
إنشاء حساب بالبريد|Create account by email|Créer un compte par courriel
نسيت كلمة المرور|Forgot password|Mot de passe oublié
تعيين كلمة المرور وتأكيد الحساب|Set password and confirm account|Définir le mot de passe et confirmer le compte
ملفي الشخصي|My profile|Mon profil
الاسم الظاهر|Display name|Nom affiché
حفظ الاسم|Save name|Enregistrer le nom
تغيير كلمة المرور|Change password|Changer le mot de passe
كلمة المرور الحالية|Current password|Mot de passe actuel
كلمة المرور الجديدة|New password|Nouveau mot de passe
تسجيل الخروج|Sign out|Se déconnecter
العودة إلى|Return to|Retour à
دخول المدير|Admin access|Accès administrateur
أدخل بريدك الذي استلم الرابط واختر كلمة مرور جديدة|Enter the email that received the link and choose a new password|Saisissez le courriel destinataire et choisissez un nouveau mot de passe
التسجيل التجريبي يحتاج إلى رمز دعوة|Pilot registration requires an invitation code|Le pilote nécessite un code d’invitation
البريد أو كلمة المرور غير صحيحة|Incorrect email or password|Courriel ou mot de passe incorrect
اختر كلمة مرور من 12 حرفًا على الأقل|Choose a password with at least 12 characters|Choisissez un mot de passe de 12 caractères minimum
محاولات كثيرة. أعد المحاولة لاحقًا|Too many attempts. Try again later|Trop de tentatives. Réessayez plus tard
الحساب غير متاح للتسجيل|Account unavailable for registration|Compte indisponible pour inscription
أدخل بريدًا إلكترونيًا صحيحًا|Enter a valid email|Saisissez un courriel valide
إرسال البريد الإلكتروني غير مفعّل أو غير متاح|Email delivery is unavailable|Envoi de courriels indisponible
الرابط غير صالح أو انتهت صلاحيته|Link invalid or expired|Lien invalide ou expiré
جاري التحميل|Loading|Chargement
تعذر إكمال الطلب|Could not complete request|Impossible de traiter la demande
إذا كان البريد مؤهلًا، ستصلك رسالة خلال دقائق. افتح الرابط الوارد فيها|If eligible, you will receive an email. Open the link inside|Si admissible, vous recevrez un courriel. Ouvrez le lien
تم تعيين كلمة المرور. سجّل الدخول الآن|Password set. Sign in now|Mot de passe défini. Connectez-vous
تم تسجيل الخروج|Signed out|Déconnecté
تم الدخول|Signed in|Connecté
تعذر الاتصال|Connection failed|Connexion impossible
البريد مؤكد|Email verified|Courriel confirmé
البريد غير مؤكد|Email unverified|Courriel non confirmé
مضيف|Host|Hôte
تم حفظ الاسم|Name saved|Nom enregistré
تعذر حفظ الاسم|Could not save name|Impossible d’enregistrer le nom
تم تغيير كلمة المرور وإلغاء جميع الجلسات. سجّل الدخول مجددًا|Password changed and all sessions revoked. Sign in again|Mot de passe changé et sessions révoquées. Reconnectez-vous
تعذر التغيير؛ تحقق من كلمة المرور الحالية والجديدة|Could not change password; check both passwords|Modification impossible ; vérifiez les deux mots de passe
إنشاء الحساب واستعادة كلمة المرور عبر البريد الإلكتروني|Email registration and password recovery|Inscription et récupération par courriel
إرسال رسائل تأكيد البريد غير مفعّل حاليًا|Email verification delivery is not enabled|Envoi de confirmation par courriel désactivé
لوحة إدارة|Administration dashboard|Tableau de bord administratif
مفتاح الإدارة|Admin key|Clé administrateur
حالة الخدمات|Service status|État des services
قفل الإدارة|Lock dashboard|Verrouiller le tableau de bord
المستخدمون|Users|Utilisateurs
يظهر الحساب بعد تسجيله أو دخوله منذ إضافة الدليل. البحث بالبريد يصل أيضًا إلى الحسابات القديمة|Accounts appear after registration or sign-in since the directory was added. Email lookup also finds older accounts|Les comptes apparaissent après inscription ou connexion depuis la création du répertoire. La recherche trouve aussi les anciens comptes
بحث بالبريد|Search by email|Rechercher par courriel
بحث|Search|Rechercher
تحديث القائمة|Refresh list|Actualiser la liste
البريد|Email|Courriel
آخر دخول أو تسجيل|Last sign-in or registration|Dernière connexion ou inscription
الإدارة|Administration|Administration
إدارة|Manage|Gérer
المزيد|More|Plus
الصلاحية|Permission|Autorisation
مشارك فقط|Participant only|Participant uniquement
حفظ الصلاحية|Save permission|Enregistrer l’autorisation
تعليق الحساب|Suspend account|Suspendre le compte
مفتاح الإدارة غير مفعّل على الخادم|Admin key is not configured|Clé administrateur non configurée
مفتاح غير صحيح|Incorrect key|Clé incorrecte
محاولات كثيرة؛ أعد المحاولة لاحقًا|Too many attempts; try later|Trop de tentatives ; réessayez plus tard
الحساب غير موجود|Account not found|Compte introuvable
معلّق|Suspended|Suspendu
نشط|Active|Actif
إعادة تفعيل الحساب|Reactivate account|Réactiver le compte
غير مهيأ|Not configured|Non configuré
مهيأ|Configured|Configuré
التسجيل التجريبي|Pilot registration|Inscription pilote
تم الدخول إلى الإدارة|Admin access granted|Accès administrateur accordé
تم قفل الإدارة|Dashboard locked|Tableau de bord verrouillé
تم حفظ الصلاحية|Permission saved|Autorisation enregistrée
إعادة تفعيل الحساب؟|Reactivate this account?|Réactiver ce compte ?
تعليق الحساب وإلغاء جلساته الحالية؟|Suspend account and revoke its sessions?|Suspendre le compte et révoquer ses sessions ?
تم تحديث الحساب|Account updated|Compte mis à jour
متصل|Connected|Connecté
اتصالات المشاركين|Participant connections|Connexions des participants
بانتظار المشاركين|Waiting for participants|En attente des participants
تعذر معالجة الاتصال|Could not process connection|Impossible de traiter la connexion
هذا المتصفح لا يدعم التسجيل المحلي|This browser does not support local recording|Ce navigateur ne prend pas en charge l’enregistrement local
التسجيل جارٍ بالفعل|Recording already active|Enregistrement déjà en cours
بلغ التسجيل حد الحجم|Recording size limit reached|Limite de taille atteinte
تعذر استمرار التسجيل|Recording could not continue|Enregistrement interrompu
بلغ التسجيل حد 15 دقيقة|15-minute recording limit reached|Limite de 15 minutes atteinte
اجتماعات ودروس عن بُعد|Online meetings and lessons|Réunions et cours en ligne
الاتصال بالإنترنت مطلوب للاجتماعات. أعد المحاولة بعد الاتصال|Internet is required for meetings. Retry when connected|Internet est nécessaire. Réessayez une fois connecté
إعادة المحاولة|Retry|Réessayer
افتح المشاركة، ثم إضافة إلى الشاشة الرئيسية|Open Share, then Add to Home Screen|Ouvrez Partager, puis Ajouter à l’écran d’accueil
من قائمة المتصفح اختر تثبيت التطبيق أو إضافة إلى الشاشة الرئيسية|In your browser menu choose Install or Add to Home Screen|Dans le menu du navigateur, choisissez Installer ou Ajouter à l’écran d’accueil
حسابي|My account|Mon compte
حساب|Account|Compte
تجربة الحصة|Meeting pilot|Réunion pilote
ومضة|Wamdah|Wamdah
`.trim().split('\n').map(line=>line.split('|'));
const dict=new Map(rows.map(([ar,en,fr])=>[ar,{en,fr}]));
const escape=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const phrases=[...dict.keys()].sort((a,b)=>b.length-a.length).map(escape).join('|');
const matcher=new RegExp('(?<![\\p{Script=Arabic}\\p{M}])(?:'+phrases+')(?![\\p{Script=Arabic}\\p{M}])','gu');
export function languageFor(request){const m=request.headers.get('cookie')?.match(/(?:^|;\s*)wamdah_meet_lang=(ar|en|fr)(?:;|$)/);return m?.[1]||'ar'}
export function translate(source,lang){if(lang==='ar')return source;return source.replace(matcher,m=>dict.get(m)?.[lang]||m).replaceAll("toLocaleString('ar')","toLocaleString('"+lang+"')")}
const languageControls='<nav aria-label="Language" id="meetLanguage" style="display:flex;gap:8px;flex-wrap:wrap;margin:10px 0"><button type="button" data-meet-lang="ar">العربية</button><button type="button" data-meet-lang="en">English</button><button type="button" data-meet-lang="fr">Français</button></nav>';
export function localizedHtml(html,lang){const out=translate(html,lang).replace('lang="ar" dir="rtl"','lang="'+lang+'" dir="'+(lang==='ar'?'rtl':'ltr')+'"');const withControls=out.replace(/(<body[^>]*>|<h1>)/,m=>m.startsWith('<body')?m+languageControls:languageControls+m);const script='<script src="/meet/language.js" defer></script>';return withControls.includes('</body>')?withControls.replace('</body>',script+'</body>'):withControls.replace('</html>',script+'</html>')}
export const languageJs=`document.querySelectorAll('[data-meet-lang]').forEach(b=>{b.disabled=b.dataset.meetLang===document.documentElement.lang;b.onclick=()=>{const room=document.getElementById('room'),record=document.getElementById('recordDownload');if(room&&!room.hidden){alert(({ar:'غادر الاجتماع واحفظ التسجيل قبل تغيير اللغة.',en:'Leave the meeting and save any recording before changing language.',fr:'Quittez la réunion et sauvegardez tout enregistrement avant de changer la langue.'})[document.documentElement.lang]);return}if(record&&!record.hidden&&!confirm(({ar:'هل حفظت التسجيل؟ تغيير اللغة يغلق رابط التنزيل.',en:'Have you saved the recording? Changing language removes its download link.',fr:'Avez-vous sauvegardé l’enregistrement ? Le changement de langue supprime son lien.'})[document.documentElement.lang]))return;document.cookie='wamdah_meet_lang='+b.dataset.meetLang+'; Path=/meet; Secure; SameSite=Lax; Max-Age=31536000';location.reload()}})`;
