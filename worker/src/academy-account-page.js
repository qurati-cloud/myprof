export const ACCOUNT_HTML = `<!doctype html>
<html lang="ar" dir="rtl">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex">
<title>حساب الأكاديمية | MyProf</title>
<link rel="stylesheet" href="/admin/assets/admin.css">
<script src="/academy/account.js" defer></script>
<main class="shell">
  <section class="panel login">
    <h1 id="account-title">حساب الأكاديمية</h1>
    <p id="account-status" role="status"></p>
    <form id="activate" hidden>
      <label>اختر كلمة مرور من ١٤ حرفًا على الأقل
        <input name="password" type="password" autocomplete="new-password" minlength="14" maxlength="256" required>
      </label>
      <button class="button primary" type="submit">تفعيل الحساب</button>
    </form>
    <nav id="account-options" aria-label="خيارات الحساب" hidden>
      <button id="show-login" class="button outline" type="button" aria-pressed="true">تسجيل الدخول</button>
      <button id="show-register" class="button outline" type="button" aria-pressed="false">حساب جديد</button>
    </nav>
    <p id="register-info" hidden>لفتح حساب حاليًا، افتح رابط التفعيل الذي أرسله إليك مدير الأكاديمية. يمكنك معاينة الدروس المفتوحة مباشرة.</p>
    <form id="email-request" hidden>
      <label>البريد الإلكتروني<input name="email" type="email" autocomplete="email" maxlength="254" required></label>
      <button id="email-submit" class="button primary" type="submit">أرسل رابط التفعيل</button>
    </form>
    <form id="sign-in" hidden>
      <label>البريد الإلكتروني<input name="email" type="email" autocomplete="username" maxlength="254" required></label>
      <label>كلمة المرور<input name="password" type="password" autocomplete="current-password" maxlength="256" required></label>
      <button class="button primary" type="submit">تسجيل الدخول</button>
      <button id="show-reset" class="button ghost" type="button" hidden>نسيت كلمة المرور؟</button>
    </form>
    <p><a id="open-lessons" href="https://myprof.ca/academy/student.html">دروس الأكاديمية</a></p>
    <p><a id="open-meet" href="/academy/meet">MyProf Meet — الحصص المباشرة</a></p>
    <div id="account" hidden>
      <p id="member"></p>
      <section id="trial" aria-labelledby="trial-title">
        <h2 id="trial-title">التجربة المجانية</h2>
        <p id="trial-status" role="status"></p>
        <button class="button primary" type="button" id="start-trial" hidden>ابدأ التجربة المجانية</button>
        <a id="trial-lessons" href="https://myprof.ca/academy/student.html?trial=beginner" hidden>افتح دروس التجربة والقياس</a>
      </section>
      <h2>المنح والاشتراكات السارية</h2>
      <ul id="grants"></ul>
      <p id="no-grants" hidden>لا توجد منح أو اشتراكات سارية.</p>
      <button class="button outline" type="button" id="sign-out">تسجيل الخروج</button>
    </div>
  </section>
</main>
</html>`;

export const ACCOUNT_JS = `
const select = id => document.getElementById(id);
const status = select('account-status');
const login = select('sign-in');
const activate = select('activate');
const account = select('account');
const startTrial = select('start-trial');
const fragment = location.hash.slice(1);
const emailToken = /^email-[A-Za-z0-9_-]{43}$/.test(fragment) ? fragment.slice(6) : '';
const token = /^[A-Za-z0-9_-]{43}$/.test(fragment) ? fragment : emailToken;
let mailEnabled = false;
let requestPath = 'register';
const emailRequest = select('email-request');
const params = new URLSearchParams(location.search);
const track = params.get('track');
const help = params.get('help');
for (const id of ['open-lessons', 'trial-lessons']) {
  const link = select(id);
  const url = new URL(link.href);
  if (['adult','child'].includes(track)) url.searchParams.set('track', track);
  if (['ar','en','fr','es','ms','tr'].includes(help)) url.searchParams.set('help', help);
  link.href = url.href;
}

function showSignedOut(mode = 'login') {
  const registering = mode === 'register';
  const signingIn = mode === 'login';
  requestPath = mode === 'reset' ? 'request-reset' : 'register';
  status.textContent = '';
  account.hidden = true;
  select('account-options').hidden = false;
  login.hidden = !signingIn;
  emailRequest.hidden = signingIn || !mailEnabled;
  select('register-info').hidden = !registering || mailEnabled;
  select('show-reset').hidden = !mailEnabled;
  select('email-submit').textContent = mode === 'reset' ? 'أرسل رابط الاستعادة' : 'أرسل رابط التفعيل';
  select('show-login').setAttribute('aria-pressed', String(signingIn));
  select('show-register').setAttribute('aria-pressed', String(registering));
}
select('show-login').addEventListener('click', () => showSignedOut());
select('show-register').addEventListener('click', () => showSignedOut('register'));
select('show-reset').addEventListener('click', () => showSignedOut('reset'));
emailRequest.addEventListener('submit', async event => {
  event.preventDefault();
  const submit = select('email-submit');
  submit.disabled = true;
  status.textContent = '';
  try {
    await api(requestPath, Object.fromEntries(new FormData(emailRequest)));
    status.textContent = 'إذا كان البريد مؤهلًا، سيصلك رابط خلال دقائق. تحقّق من مجلد البريد غير المرغوب فيه أيضًا.';
  } catch (error) {
    status.textContent = error.message;
  } finally {
    submit.disabled = false;
  }
});

if (token) history.replaceState(null, '', location.pathname);
const roles = {owner:'مالك',admin:'مدير الأكاديمية',editor:'محرر',student:'طالب',teacher:'مدرّس',parent:'ولي أمر'};
const languages = {'*':'كل اللغات',ar:'العربية',en:'الإنجليزية',fr:'الفرنسية',es:'الإسبانية',ms:'الملايو',tr:'التركية'};
const errors = {
  invalid_activation:'تحقق من رابط الدعوة واختر كلمة مرور من ١٤ حرفًا على الأقل.',
  invitation_unavailable:'رابط الدعوة منتهي أو استُخدم من قبل. تواصل مع المدير إذا احتجت دعوة جديدة.',
  invalid_login:'البريد الإلكتروني أو كلمة المرور غير صحيحة.',
  try_later:'محاولات دخول كثيرة. أعد المحاولة بعد دقائق.',
  invalid_email:'أدخل بريدًا إلكترونيًا صالحًا.',
  email_unavailable:'إرسال البريد غير متاح حاليًا. حاول لاحقًا.',
  trial_not_published:'ستتاح التجربة المجانية بعد اعتماد دروسها.',
  trial_already_used:'التجربة غير متاحة لهذا الحساب أو سبق تفعيلها.'
};
async function api(path, data) {
  const response = await fetch('/api/academy/' + path, data === undefined ? {} : {
    method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(data)
  });
  const body = await response.json();
  if (!response.ok) {
    const error = Error(errors[body.error] || 'تعذر إكمال الطلب.');
    error.status = response.status;
    throw error;
  }
  return body;
}
async function showAccount() {
  try {
    const {member, grants, trial} = await api('me');
    select('member').textContent = member.id + ' · ' + roles[member.role];
    const rows = grants.map(grant => {
      const row = document.createElement('li');
      row.textContent = [languages[grant.language], grant.course, grant.level && 'المستوى ' + grant.level,
        grant.ends_at ? new Date(grant.ends_at).toLocaleString('ar') : 'دائمة'].filter(Boolean).join(' · ');
      return row;
    });
    select('grants').replaceChildren(...rows);
    select('no-grants').hidden = rows.length > 0;
    startTrial.hidden = trial.state !== 'eligible';
    select('trial-lessons').hidden = !['active', 'ended'].includes(trial.state);
    select('trial-lessons').textContent = trial.state === 'ended' ? 'راجع الدروس المفتوحة ونتائجك' : 'افتح دروس التجربة والقياس';
    const expiry = trial.endsAt ? new Date(trial.endsAt).toLocaleString('ar') : '';
    const messages = {
      eligible:'مدة التجربة ' + new Intl.NumberFormat('ar').format(trial.days) + ' أيام من وقت بدء التجربة، دون بطاقة مصرفية.',
      active:'التجربة سارية حتى ' + expiry,
      ended:'انتهت التجربة المجانية لهذا الحساب.',
      unavailable:'التجربة المجانية غير متاحة حاليًا.'
    };
    select('trial-status').textContent = messages[trial.state];
    login.hidden = true;
    emailRequest.hidden = true;
    select('register-info').hidden = true;
    select('account-options').hidden = true;
    account.hidden = false;
    if (fragment === 'trial') select('trial').scrollIntoView({block:'nearest'});
  } catch (error) {
    showSignedOut();
    if (error.status !== 401) status.textContent = error.message;
    else if (fragment === 'trial') status.textContent = 'سجّل الدخول لبدء تجربتك المجانية لمدة ثلاثة أيام دون بطاقة مصرفية.';
  }
}
for (const [form, path] of [[login,'login'],[activate,'activate']]) {
  form.addEventListener('submit', async event => {
    event.preventDefault();
    const button = form.querySelector('button');
    button.disabled = true;
    status.textContent = '';
    try {
      const data = Object.fromEntries(new FormData(form));
      if (path === 'activate') data.token = token;
      await api(path === 'activate' && emailToken ? 'complete-email' : path, data);
      form.reset();
      if (path === 'activate') {
        activate.hidden = true;
        showSignedOut();
        history.replaceState(null, '', location.pathname + location.search);
        status.textContent = emailToken ? 'حُفظت كلمة المرور. يمكنك تسجيل الدخول الآن.' :
          'تم تفعيل الحساب. سجّل الدخول بالبريد الذي أرسل إليه المدير الدعوة.';
      } else {
        await showAccount();
      }
    } catch (error) {
      status.textContent = error.message;
    } finally {
      button.disabled = false;
    }
  });
}
startTrial.addEventListener('click', async () => {
  startTrial.disabled = true;
  status.textContent = '';
  try {
    await api('trial', {});
    await showAccount();
  } catch (error) {
    status.textContent = error.message;
  } finally {
    startTrial.disabled = false;
  }
});
select('sign-out').addEventListener('click', async () => {
  try {
    await api('logout', {});
    showSignedOut();
    status.textContent = '';
  } catch (error) {
    status.textContent = error.message;
  }
});
(async () => {
  try { mailEnabled = (await api('email-status')).enabled === true; } catch {}
  if (token) {
    if (emailToken) activate.querySelector('button').textContent = 'احفظ كلمة المرور';
    activate.hidden = false;
  } else {
    await showAccount();
  }
})();
`;
