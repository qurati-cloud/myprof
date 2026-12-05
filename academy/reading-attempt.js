export function mountReadingAttempt(root, target, signal, label) {
  const button = document.createElement('button');
  button.type = 'button';
  const review = document.createElement('audio');
  review.controls = true;
  review.hidden = true;
  review.addEventListener('ended', () => root.dispatchEvent(new Event('lesson-step-complete')));
  const status = document.createElement('p');
  status.setAttribute('role', 'status');
  let recorder;
  let stream;
  let url;
  let timer;
  const startLabel = label('سجّل قراءتك');
  button.textContent = startLabel;
  target.dataset.attempt = 'unread';

  function release() {
    clearTimeout(timer);
    stream?.getTracks().forEach(track => track.stop());
    stream = undefined;
  }

  function stop() {
    if (recorder?.state === 'recording') recorder.stop();
    release();
  }

  let leftActivity = false;
  root.addEventListener('lesson-step-hidden', () => {
    leftActivity = true;
    stop();
  });

  signal.addEventListener('abort', () => {
    stop();
    if (url) URL.revokeObjectURL(url);
  }, { once: true });

  button.addEventListener('click', async () => {
    if (recorder?.state === 'recording') {
      button.disabled = true;
      stop();
      return;
    }
    button.disabled = true;
    leftActivity = false;
    try {
      if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) {
        status.textContent = label('التسجيل غير متاح في هذا المتصفح.');
        button.disabled = false;
        return;
      }
      const input = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (signal.aborted || leftActivity) {
        input.getTracks().forEach(track => track.stop());
        button.disabled = false;
        return;
      }
      stream = input;
      review.pause();
      const chunks = [];
      let failed = false;
      recorder = new MediaRecorder(stream);
      recorder.addEventListener('dataavailable', ({ data }) => {
        if (data.size) chunks.push(data);
      });
      recorder.addEventListener('error', () => {
        failed = true;
        status.textContent = label('تعذّر التسجيل.');
        release();
      });
      recorder.addEventListener('stop', () => {
        release();
        if (signal.aborted) return;
        button.disabled = false;
        button.textContent = startLabel;
        if (failed || !chunks.length) return;
        if (url) URL.revokeObjectURL(url);
        url = URL.createObjectURL(new Blob(chunks, { type: recorder.mimeType }));
        review.src = url;
        review.hidden = false;
        target.dataset.attempt = 'review';
        status.textContent = label('استمع إلى محاولتك وقارنها بالنموذج.');
      }, { once: true });
      recorder.start();
      button.textContent = label('أوقف التسجيل');
      status.textContent = label('التسجيل جارٍ.');
      button.disabled = false;
      timer = setTimeout(stop, 15000);
    } catch {
      release();
      button.disabled = false;
      status.textContent = label('تعذّر فتح الميكروفون.');
    }
  });
  root.append(button, review, status);
}
