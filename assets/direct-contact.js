(() => {
  'use strict';
  const keyMap = {sending:'contact_sending',sent:'contact_sent',failed:'contact_failed',missing:'contact_delivery_missing',button:'contact_submit'};
  const messages = (lang) => Object.fromEntries(Object.entries(keyMap).map(([key,name]) => [key,window.myprofTexts?.[lang]?.[name] || window.myprofTexts?.ar?.[name] || name]));
  document.addEventListener('submit', async event => {
    const form = event.target;
    if (!(form instanceof HTMLFormElement)) return;
    const section = form.closest('section');
    if (!section || !['contact','private','institutions'].includes(section.id)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (!form.reportValidity() || form.dataset.sending === 'yes') return;

    const lang = document.documentElement.lang;
    const t = messages(lang);
    const email = 'alaatarabah.edu@gmail.com';
    const button = form.querySelector('button[type="submit"]');
    const notice = form.querySelector('.contact-notice');
    let status = form.querySelector('.direct-form-status');
    if (!status) {
      status = document.createElement('p');
      status.className = 'direct-form-status';
      status.setAttribute('role','status');
      status.setAttribute('aria-live','polite');
      form.appendChild(status);
    }
    if (notice) notice.hidden = true;
    const oldLabel = button ? button.textContent : '';
    if (button) { button.disabled = true; button.textContent = t.sending; }
    status.textContent = t.sending;
    status.classList.remove('is-error');
    form.dataset.sending = 'yes';

    const original = new FormData(form);
    const payload = new FormData();
    const titles = {contact:'MyProf - Contact',private:'MyProf - Private lessons',institutions:'MyProf - Institutions'};
    payload.append('_subject', titles[section.id] + ': ' + String(original.get('contact_subject') || original.get('subject') || 'New request'));
    payload.append('_template','table');
    const senderEmail = original.get('contact_email') || original.get('email');
    if (senderEmail) payload.append('email',String(senderEmail));
    for (const [key,value] of original) {
      if (key === 'contact_email' || key === 'email') continue;
      payload.append(key.replace(/^contact_/, ''),String(value));
    }
    try {
      const response = await fetch('https://formsubmit.co/ajax/' + encodeURIComponent(email), {
        method:'POST',
        body:payload,
        headers:{'Accept':'application/json'}
      });
      const result = await response.json();
      if (!response.ok || !(result.success === true || result.success === 'true')) {
        throw new Error(result.message || 'Submission not accepted');
      }
      form.reset();
      status.textContent = t.sent;
    } catch (error) {
      console.warn('MyProf form submission:', error);
      status.classList.add('is-error');
      status.textContent = t.failed;
    } finally {
      form.dataset.sending = 'no';
      if (button) { button.disabled = false; button.textContent = section.id === 'contact' ? t.button : oldLabel; }
    }
  }, true);
})();
