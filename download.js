(async () => {
  'use strict';
  // 两包由广州下载站同时发布。只从状态文件读取版本和体积，下载地址固定。
  const base = 'https://106.53.204.53/downloads/';
  let release;
  try {
    const response = await fetch(base + 'ready.json', {
      mode: 'cors', credentials: 'omit', cache: 'no-store', redirect: 'error'
    });
    if (response.status !== 200) return;
    release = await response.json();
  } catch {
    return;
  }
  const validSize = n => Number.isSafeInteger(n) && n > 0;
  if (release?.ready !== true || typeof release.version !== 'string' ||
      !/^\d+\.\d+\.\d+$/.test(release.version) ||
      !validSize(release.client) || !validSize(release.engine)) return;
  const mb = bytes => Math.round(bytes / 1e6) + ' MB';
  const publicUrls = {client: base + 'client.exe', engine: base + 'engine.exe'};
  for (const link of document.querySelectorAll('[data-file]')) {
    const file = link.dataset.file;
    if (file !== 'client' && file !== 'engine') continue;
    link.href = publicUrls[file];
    link.setAttribute('download', '');
    link.setAttribute('referrerpolicy', 'no-referrer');
    link.removeAttribute('aria-disabled');
    link.hidden = false;
    const size = link.querySelector('small');
    if (size) size.textContent = mb(release[file]);
  }
  const version = document.querySelector('footer .client-info span:nth-child(2)');
  if (version) version.textContent = '试玩版 v' + release.version;
  const guide = document.querySelector('#download .install-banner p');
  if (guide) guide.textContent = '试玩版 v' + release.version + '　/　Windows 10、11（64 位）';
  document.getElementById('offline').hidden = true;
  document.getElementById('edition-cta').textContent = '免费下载';
  for (const edition of document.querySelectorAll('.edition')) {
    edition.setAttribute('aria-label', '下载' + edition.getAttribute('aria-label'));
    edition.querySelector('.action span').textContent = '下载';
    edition.querySelector('.action svg').removeAttribute('hidden');
    const size = document.createElement('small');
    size.textContent = '约 ' + mb(release.client + (edition.classList.contains('full') ? release.engine : 0));
    edition.querySelector('.action').append(size);
  }
  const full = document.querySelector('.edition.full');
  const both = document.getElementById('both');
  full.disabled = false;
  full.addEventListener('click', () => both.showModal());
  both.querySelector('.close').addEventListener('click', () => both.close());
  both.addEventListener('click', event => {
    if (event.target !== both) return;
    const box = both.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right ||
        event.clientY < box.top || event.clientY > box.bottom) both.close();
  });
})();
