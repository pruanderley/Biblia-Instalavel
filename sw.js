const CACHE_NAME = 'biblia-jfa-v8';

const APP_SHELL = [
  './',
  'index.html',
  'manifest.json',
  'icon-192.png',
  'icon-512.png',
  'back-navigation.js',
  'bible-versions-FINAL-v2.js',
  'dicionario_biblico.js',
];

const DATA_FILES = [
  'Biblia_data_JFA.js',
  'Biblia_data_KJF.js',
  'Biblia_data_NTLH.js',
  'Biblia_data_NVI.js',
  'Harpa_data.js',
];

const ALL_ASSETS = [...APP_SHELL, ...DATA_FILES];

// Instalar: pré-cachear todos os assets
self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(cache => cache.addAll(ALL_ASSETS))
      .then(() => self.skipWaiting())
  );
});

// Ativar: limpar caches antigos
self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys().then(keys =>
      Promise.all(keys.filter(k => k !== CACHE_NAME).map(k => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

// Fetch: app shell = network-first; dados grandes = cache-first
self.addEventListener('fetch', event => {
  const url = new URL(event.request.url);
  const pathname = url.pathname.split('/').pop();
  const isDataFile = DATA_FILES.some(f => pathname === f);
  const isIcon = pathname === 'icon-192.png' || pathname === 'icon-512.png';

  if (isDataFile || isIcon) {
    // Cache-first para arquivos grandes e ícones
    event.respondWith(
      caches.match(event.request).then(cached => {
        if (cached) return cached;
        return fetch(event.request).then(response => {
          const clone = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(event.request, clone));
          return response;
        });
      })
    );
  } else {
    // Network-first para app shell
    event.respondWith(
      fetch(event.request)
        .then(response => {
          const clone = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(event.request, clone));
          return response;
        })
        .catch(() => caches.match(event.request)
          .then(cached => cached || caches.match('index.html'))
        )
    );
  }
});
