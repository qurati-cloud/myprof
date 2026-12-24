const CACHE = 'myprof-academy-shell-v10';
const CORE = [
  './student.html', './curriculum.json', './student.js', './beginner-help.js',
  './beginner-level-help.js', './beginner-content-help.js', './reading-attempt.js',
  './reading-finish.js', './reading-practice.js', './unit-assessment.js',
  './studio-lesson.js', './exercises.js', './progress.mjs', './manifest.webmanifest',
  './games.html', './games.css', './lesson-games.css', './app-skin.css', './games.mjs', './games-arena.js', './tasrif.mjs',
  '../assets/myprof-logo.png', '../assets/myprof-favicon.svg', './offline.html'
];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(keys => Promise.all(
    keys.filter(key => key.startsWith('myprof-academy-') && key !== CACHE).map(key => caches.delete(key))
  )).then(() => self.clients.claim()));
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || !url.pathname.startsWith('/academy/') ||
      /\/(audio|audio-synth-v1|recording-bundles)\//.test(url.pathname)) return;

  event.respondWith(fetch(request).then(response => {
    if (response.ok && response.type === 'basic') {
      const copy = response.clone();
      caches.open(CACHE).then(cache => cache.put(request, copy));
    }
    return response;
  }).catch(async () => {
    const cached = await caches.match(request, {ignoreSearch:true});
    if (cached) return cached;
    if (request.mode === 'navigate') return caches.match('./offline.html');
    throw new Error('Academy resource is not available offline');
  }));
});
