(() => {
  'use strict';
  // 填入两个公开的 HTTPS 下载直链。留空时仅展示版本信息。
  const publicUrls = {client:'', engine:''};
  try {
    if (!Object.values(publicUrls).every(value => new URL(value).protocol === 'https:')) return;
  } catch {
    return;
  }
  for (const link of document.querySelectorAll('[data-file]')) {
    link.href = publicUrls[link.dataset.file];
    link.removeAttribute('aria-disabled');
    link.hidden = false;
  }
  document.getElementById('offline').hidden = true;
  document.getElementById('edition-cta').textContent = '免费下载';
  for (const edition of document.querySelectorAll('.edition')) {
    edition.setAttribute('aria-label', '下载' + edition.getAttribute('aria-label'));
    edition.querySelector('.action span').textContent = '下载';
    edition.querySelector('.action svg').removeAttribute('hidden');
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
