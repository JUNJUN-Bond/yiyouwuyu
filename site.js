(() => {
  'use strict';
  const header = document.querySelector('#topbar');
  const navigation = document.querySelector('#sections');
  const home = document.querySelector('#home');
  const pages = [...document.querySelectorAll('[data-page]')];
  const controls = [...navigation.children];
  const movie = document.querySelector('#room-film video');
  const title = document.title;
  let current = home;
  let expanded = null;
  let queued = false;
  const topics = new Map();
  const menuFor = button => document.getElementById(button.getAttribute('aria-controls'));

  // 标题顺序是顶栏下拉菜单和页内目录的共同来源。
  for (const button of controls.filter(el => el.matches('button'))) {
    const menu = document.createElement('div');
    menu.id = button.getAttribute('aria-controls');
    menu.className = 'submenu';
    menu.hidden = true;
    button.after(menu);
    const page = document.getElementById(menu.id.slice(5));
    const toc = document.createElement('nav');
    toc.className = 'toc';
    toc.setAttribute('aria-label', button.textContent + '目录');
    const name = document.createElement('strong');
    name.textContent = button.textContent;
    toc.append(name);
    page.prepend(toc);
    const sections = [...page.querySelectorAll('[data-topic]')].map(section => {
      const link = document.createElement('a');
      link.href = '#' + section.id;
      link.textContent = section.dataset.topic;
      const shortcut = link.cloneNode(true);
      menu.append(shortcut);
      toc.append(link);
      return {section, link, shortcut};
    });
    topics.set(page, {button, toc, sections});
    button.addEventListener('click', () => toggleMenu(button));
    button.addEventListener('keydown', event => {
      if (!['ArrowDown','ArrowUp'].includes(event.key)) return;
      event.preventDefault();
      if (expanded !== button) toggleMenu(button);
      (event.key === 'ArrowDown' ? menu.firstElementChild : menu.lastElementChild).focus();
    });
    menu.addEventListener('keydown', event => {
      if (!['ArrowDown','ArrowUp','Home','End'].includes(event.key)) return;
      event.preventDefault();
      const items = [...menu.children];
      const pos = items.indexOf(event.target);
      const next = event.key === 'Home' ? 0 : event.key === 'End' ? items.length - 1 :
        (pos + (event.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
      items[next].focus();
    });
  }
  function placeMenu() {
    if (!expanded) return;
    const menu = menuFor(expanded);
    const center = expanded.offsetLeft + expanded.offsetWidth / 2;
    menu.style.left = Math.max(10, Math.min(center - menu.offsetWidth / 2, header.clientWidth - menu.offsetWidth - 10)) + 'px';
  }
  function closeMenu() {
    if (!expanded) return;
    expanded.setAttribute('aria-expanded','false');
    menuFor(expanded).hidden = true;
    expanded = null;
    header.classList.remove('menu-open');
  }
  function toggleMenu(button) {
    const closing = expanded === button;
    closeMenu();
    if (closing) return;
    expanded = button;
    button.setAttribute('aria-expanded','true');
    menuFor(button).hidden = false;
    header.classList.add('menu-open');
    placeMenu();
  }
  for (const type of ['pointerdown','focusin']) {
    document.addEventListener(type, event => {
      if (expanded && !expanded.contains(event.target) && !menuFor(expanded).contains(event.target)) closeMenu();
    });
  }
  document.addEventListener('keydown', event => {
    if (expanded && event.key === 'Escape') {
      event.preventDefault();
      expanded.focus();
      closeMenu();
    }
  });

  // 首页各层共用滚动帧。只读未变换的外框，回滚、跳转和快速拖动均以实际位置为准。
  const motion = window.matchMedia('(prefers-reduced-motion: no-preference)');
  const cover = home.querySelector('#cover');
  const explore = cover.querySelector('.explore');
  const film = home.querySelector('#film');
  const reel = film.querySelector('.wrap');
  const frame = film.querySelector('.art-frame');
  const highlights = home.querySelector('.highlights .wrap');
  const gallery = highlights.querySelector('.glimpses');
  const shots = [...gallery.children];
  const dusk = home.querySelector('.dusk');

  function progress(element, name, value) {
    const next = Math.max(0, Math.min(1, value)).toFixed(4);
    if (element.style.getPropertyValue(name) !== next) element.style.setProperty(name, next);
  }
  function updateHome() {
    const view = innerHeight;
    const hero = cover.getBoundingClientRect();
    const intro = reel.getBoundingClientRect();
    const chapter = film.getBoundingClientRect();
    const heading = highlights.getBoundingClientRect().top;
    const row = gallery.getBoundingClientRect().top;
    const offsets = shots.map(shot => shot.offsetTop);
    const lake = dusk.getBoundingClientRect();
    const distance = Math.min(view * .32, 285);
    // 小屏中短片排在长文下方，确保点首屏箭头直达时画面已完全显现。
    const latest = chapter.top + Math.max(0, view - header.offsetHeight - distance - 1);
    const stageTop = Math.min(intro.top + frame.offsetTop, latest);

    progress(cover, '--depart', -hero.top / hero.height);
    const ridge = Math.min(-hero.top, view - hero.bottom) / Math.min(hero.height * .37, 340);
    progress(cover, '--ridge', ridge);
    explore.classList.toggle('past', ridge >= 1 / 3);
    progress(reel, '--enter', (view - intro.top + 24) / distance);
    progress(frame, '--enter', (view - stageTop) / distance);
    progress(film, '--ridge', (view - chapter.bottom + 34) / (distance * .8));
    progress(highlights, '--enter', (view - heading + 25) / distance);
    // 同排三张图依次出现，竖排时各自跟随进入视口的位置。
    shots.forEach((shot, i) => {
      const delay = offsets[i] === 0 ? i * .125 : 0;
      progress(shot, '--enter', (view - row - offsets[i] + 18) / distance - delay);
    });
    // 从湖景露出直到页脚就位，最后一帧才完全拉远。
    const entered = view - lake.top;
    const remaining = document.documentElement.scrollHeight - view - scrollY;
    progress(dusk, '--lake', remaining <= 1 ? 1 : entered / (entered + remaining));
  }
  // 内页沿用首页的滚动帧和山形。目录锚点留在文档流中，只移动内层图文。
  const member = [{section:document.querySelector('#member')}];
  const mountain = film.querySelector('.horizon');
  const layers = [
    '.screen-gallery > .copy', '.screen-picture', '.partners .copy', '.friends figure',
    '.gallery-head', '.theatre',
    '.benefits > div', '.lab', '.steps li', '.support > section > h2', '.support > section > h3'
  ].join(',');
  for (const {sections} of [...topics.values(), {sections:member}]) {
    for (const entry of sections) {
      const section = entry.section;
      entry.layers = [...section.querySelectorAll(layers)];
      for (const layer of entry.layers) layer.classList.add('reveal');
      if (entry !== sections.at(-1) && section.matches('.chapter')) {
        entry.ridge = mountain.cloneNode(true);
        section.append(entry.ridge);
      }
    }
  }

  function updateReader(sections, bounds, inset) {
    const view = innerHeight;
    const distance = Math.max(60, Math.min(275, (view - inset) * .35));
    // offsetTop 不含正在应用的位移。先量取所有位置，再集中更新可见页。
    const offsets = sections.map(({section, layers}) =>
      layers.map(layer => {
        let top = 0;
        for (let box = layer; box && box !== section; box = box.offsetParent) top += box.offsetTop;
        return top;
      }));
    sections.forEach(({section, layers, ridge}, index) => {
      const rect = bounds[index];
      const entered = view - rect.top;
      if (ridge) progress(ridge, '--ridge', (view - rect.bottom + 34) / (distance * .8));
      progress(section, '--pass', (inset - rect.top) / rect.height);
      progress(section, '--arrive', (entered + 20) / distance);
      layers.forEach((layer, i) => {
        progress(layer, '--enter', (entered - offsets[index][i] + 20) / distance);
      });
    });
  }
  let glide = null;
  function stopGlide() { glide = null; }

  // 首页往返只加速一次。快滑经过中间栏目，目的地进入视口后连续减速。
  function goToScene(scene, animate) {
    const returning = scene === cover;
    const target = returning ? 0 : document.documentElement.scrollHeight - innerHeight;
    const distance = target - scrollY;
    if (!animate || !motion.matches || Math.abs(distance) <= 1) {
      window.scrollTo({top:target, behavior:'instant'});
      return;
    }
    const span = returning ? cover.offsetHeight - header.offsetHeight :
      target - (dusk.getBoundingClientRect().top + scrollY - innerHeight);
    const length = Math.abs(distance);
    const scale = Math.min(1, Math.sqrt(length / 1200));
    const ramp = 155 * scale;
    const transit = scale * Math.min(1140, 790 + length * .052);
    const brake = transit * .29;
    const tail = Math.min(span * .345, length * .48);
    const settle = scale * (returning ? 980 : 1320);
    // 由缓行段的起始速度反推快滑速度，保证衔接处的速度和位移都连续。
    const join = tail * Math.PI / (2 * settle);
    const peak = (length - tail - join * brake / 2) / (transit - (ramp + brake) / 2);
    glide = {scene, target, distance, length, ramp, transit, brake, tail, settle, join, peak,
      last:scrollY, clock:performance.now(), elapsed:0};
    requestUpdate();
  }

  function sceneDistance(g, t) {
    const {length, ramp, transit, brake, tail, settle, join, peak} = g;
    if (t < ramp) return peak * (t - ramp * Math.sin(Math.PI * t / ramp) / Math.PI) / 2;
    if (t < transit - brake) return peak * (t - ramp / 2);
    if (t < transit) {
      const u = t - (transit - brake);
      return peak * (transit - brake - ramp / 2) + (peak + join) * u / 2 +
        (peak - join) * brake * Math.sin(Math.PI * u / brake) / (2 * Math.PI);
    }
    return length - tail + tail * Math.sin(Math.min(1, (t - transit) / settle) * Math.PI / 2);
  }

  function advanceScene(time) {
    const g = glide;
    const dt = Math.max(0, time - g.clock);
    g.clock += dt;
    g.elapsed += Math.min(64, dt);
    const remaining = g.length - sceneDistance(g, g.elapsed);
    window.scrollTo({top:g.target - Math.sign(g.distance) * remaining, behavior:'instant'});
    g.last = scrollY;
    if (g.elapsed < g.transit + g.settle) requestUpdate();
    else stopGlide();
  }

  // 手动滚轮继续使用逐格叠加的半余弦曲线。
  function onWheel(event) {
    if (glide?.scene) stopGlide();
    const dy = event.deltaY;
    if (!motion.matches || !event.cancelable || event.defaultPrevented ||
        event.ctrlKey || event.metaKey || event.shiftKey || event.altKey ||
        event.deltaX || !dy || (event.deltaMode === 0 && Math.abs(dy) < 40) ||
        expanded || document.querySelector('dialog[open]') ||
        event.target.closest?.('textarea,select,input,[contenteditable],.submenu,.screen-scroll[tabindex]')) {
      stopGlide();
      return;
    }
    const unit = event.deltaMode === 1 ? 40 : event.deltaMode === 2 ? innerHeight : 1;
    const limit = document.documentElement.scrollHeight - innerHeight;
    const y = scrollY;
    if (glide && (Math.sign(dy) !== glide.direction || Math.abs(y - glide.last) > 1)) stopGlide();
    const from = glide ? glide.target : y;
    const target = Math.max(0, Math.min(limit, from + dy * unit));
    if (limit <= 0 || (!glide && target === y)) return;
    event.preventDefault();
    if (target === from) return;
    if (!glide) glide = {direction:Math.sign(dy), last:y, parts:[]};
    glide.target = target;
    const distance = target - from;
    glide.parts.push({last:performance.now(), elapsed:0, distance, duration:Math.min(1100, 580 + Math.abs(distance) * .8)});
    requestUpdate();
  }
  function advanceGlide(time) {
    if (!glide) return;
    if (Math.abs(scrollY - glide.last) > 1) return stopGlide();
    if (glide.scene) return advanceScene(time);
    let y = glide.target;
    for (let i = glide.parts.length - 1; i >= 0; i--) {
      // 资源解码等偶发长帧也保留加减速过程，避免下一帧直接跳到终点。
      const part = glide.parts[i];
      const dt = Math.max(0, time - part.last);
      part.last += dt;
      part.elapsed += Math.min(64, dt);
      const t = Math.max(0, part.elapsed / part.duration);
      if (t >= 1) glide.parts.splice(i, 1);
      else y -= part.distance * (.5 + .5 * Math.cos(Math.PI * t));
    }
    window.scrollTo({top:y, behavior:'instant'});
    glide.last = scrollY;
    if (glide.parts.length) requestUpdate();
    else stopGlide();
  }
  window.addEventListener('wheel', onWheel, {passive:false});
  for (const type of ['pointerdown','touchstart','keydown','pagehide','blur']) {
    window.addEventListener(type, stopGlide, {passive:true});
  }
  motion.addEventListener('change', () => { stopGlide(); requestUpdate(); });
  const reflow = new ResizeObserver(requestUpdate);
  pages.forEach(page => reflow.observe(page));

  function updateNav() {
    header.classList.toggle('pinned', current !== home || window.scrollY > 12);
    if (current === home) {
      if (motion.matches) updateHome();
      return;
    }
    const group = topics.get(current);
    const {toc,sections} = group || {sections:member};
    const inset = header.offsetHeight + (toc && getComputedStyle(toc).gridColumnStart === '1' ? toc.offsetHeight : 0);
    const bounds = sections.map(entry => entry.section.getBoundingClientRect());
    const atEnd = innerHeight + scrollY >= document.documentElement.scrollHeight - 2;
    if (motion.matches) updateReader(sections, bounds, inset);
    if (!toc) return;
    const line = inset + Math.min(175, (innerHeight - inset) * .27);
    let active = sections[0];
    for (let i = 1; i < sections.length; i++) {
      if (bounds[i].top <= line) active = sections[i];
    }
    if (atEnd) active = sections.at(-1);
    if (active.link.hasAttribute('aria-current')) return;
    for (const item of sections) {
      for (const link of [item.link,item.shortcut]) {
        if (active === item) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      }
    }
  }
  function requestUpdate() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(time => {
      queued = false;
      advanceGlide(time);
      updateNav();
    });
  }
  window.addEventListener('scroll', requestUpdate, {passive:true});
  window.addEventListener('resize', () => { stopGlide(); placeMenu(); requestUpdate(); });
  window.addEventListener('pageshow', requestUpdate);

  // 复制带锚点的地址或前进、后退均可直达相应小节。
  function showPage(target, link = null) {
    stopGlide();
    closeMenu();
    const page = target.closest('[data-page]');
    const changed = page !== current;
    if (changed) {
      for (const video of current.querySelectorAll('video')) video.pause();
      current = page;
    }
    for (const entry of pages) entry.hidden = entry !== current;
    // 从首页的变化图直达对应实机截图，仍以社区章节作为滚动锚点。
    if (target.id === 'community-line') {
      document.querySelector('button[aria-controls="community-line"]').click();
      target = target.closest('.showcase');
    }
    const group = topics.get(current);
    const selected = group ? group.button : controls.find(link => link.hash === (current === home ? '#cover' : '#member'));
    for (const control of controls) {
      if (control === selected) control.setAttribute('aria-current', 'page');
      else control.removeAttribute('aria-current');
    }
    document.title = current === home ? title : selected.textContent + ' · 弈友物语';
    document.querySelector('.to-top').href = group ? group.sections[0].link.hash : selected.hash;
    const behavior = link && !changed ? 'auto' : 'instant';
    if (target.id === 'get-client') {
      goToScene(dusk, link && !changed);
    } else if (target === cover && link?.classList.contains('to-top')) {
      goToScene(cover, !changed);
    } else if (target === current || target === cover || group?.sections[0].section === target) {
      window.scrollTo({top:0, behavior});
    } else {
      target.scrollIntoView({block:'start', behavior});
    }
    if (link) {
      target.tabIndex = -1;
      target.focus({preventScroll:true});
    }
    updateNav();
  }
  function followHash() {
    const target = document.getElementById(location.hash.slice(1));
    showPage(target?.closest('[data-page]') ? target : home);
  }
  document.addEventListener('click', event => {
    const link = event.target.closest('a[href^="#"]');
    if (!link || event.defaultPrevented || event.button || event.ctrlKey || event.shiftKey || event.metaKey || event.altKey) return;
    const target = document.getElementById(link.hash.slice(1));
    if (!target?.closest('[data-page]')) return;
    event.preventDefault();
    if (location.hash !== link.hash) history.pushState(null, '', link.hash);
    showPage(target, link);
  });
  history.scrollRestoration = 'manual';
  window.addEventListener('hashchange',followHash);

  document.querySelector('#copy-feedback').addEventListener('click', async () => {
    const field = document.querySelector('#feedback-text');
    const note = document.querySelector('#copy-result');
    try {
      await navigator.clipboard.writeText(field.value);
      note.textContent = '已复制到剪贴板，尚未发送。';
    } catch {
      field.focus();
      field.select();
      note.textContent = '已选中内容，请使用系统的复制操作。';
    }
  });

  // 控件只切换产品图文和视频。
  function bindGallery(group, onChange) {
    const buttons = group.querySelectorAll('button');
    buttons.forEach(button => button.addEventListener('click', () => {
      buttons.forEach(item => {
        const current = item === button;
        item.setAttribute('aria-pressed', String(current));
        document.getElementById(item.getAttribute('aria-controls')).hidden = !current;
      });
      onChange(button);
    }));
  }
  for (const gallery of document.querySelectorAll('.screen-gallery')) {
    const picture = gallery.querySelector('.screen-picture');
    const viewport = picture.querySelector('.screen-scroll');
    const zoom = picture.querySelector('.zoom');
    const views = picture.querySelector('.duel-views');
    // 窄屏大图优先对准当前介绍的局部，例如棋盘或评论里的变化。
    function centerDetail() {
      const focus = Number(viewport.querySelector('img:not([hidden], [hidden] img)').dataset.focus);
      viewport.scrollLeft = viewport.scrollWidth * focus - viewport.clientWidth / 2;
    }
    if (views) {
      bindGallery(views, () => {
        if (gallery.classList.contains('expanded')) centerDetail();
      });
    }
    bindGallery(gallery.querySelector('.screen-list'), button => {
      if (views) views.hidden = button.getAttribute('aria-controls') !== 'study-duel';
      picture.querySelector('.screen-name').textContent = button.querySelector('strong').textContent;
      picture.querySelector('.screen-note').textContent = button.querySelector('.explanation').textContent;
      if (gallery.classList.contains('expanded')) {
        centerDetail();
        picture.scrollIntoView({block:'start'});
      }
    });
    function resizePicture(expand) {
      gallery.classList.toggle('expanded', expand);
      zoom.setAttribute('aria-expanded', String(expand));
      zoom.querySelector('span').textContent = expand ? '收起大图' : '放大查看';
      if (expand && viewport.scrollWidth > viewport.clientWidth) {
        centerDetail();
        viewport.tabIndex = 0;
        viewport.focus({preventScroll:true});
      } else {
        viewport.removeAttribute('tabindex');
        zoom.focus({preventScroll:true});
      }
      const target = expand ? picture : gallery.closest('.showcase');
      target.scrollIntoView({block:'start',behavior:'instant'});
      requestUpdate();
    }
    zoom.addEventListener('click', () => resizePicture(!gallery.classList.contains('expanded')));
    gallery.addEventListener('keydown', event => {
      if (event.key === 'Escape' && gallery.classList.contains('expanded')) resizePicture(false);
    });
  }
  bindGallery(document.querySelector('.room-select'), button => {
    if (button.getAttribute('aria-controls') === 'room-film') movie.play().catch(() => {});
    else movie.pause();
  });
  new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) movie.pause();
  }).observe(movie);
  followHash();
})();
