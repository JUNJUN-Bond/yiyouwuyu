(() => {
  'use strict';
  const {plans, groupsFor, pricing, offerFor, launchWindow, upcoming, terms, founderBenefits, quote} = window.YiyouMembership;
  const member = document.getElementById('member');
  // 清晨和午后共用一幅图。采用客户端 scenery.js 的本地时刻，试选链接固定对应画面。
  const scene = new URLSearchParams(location.search).get('member-scene');
  const periods = [
    {start: 5 * 60 + 30, scene: 'falls'},
    {start: 17 * 60 + 30, scene: 'maple'},
    {start: 19 * 60 + 30, scene: 'snow'}
  ];
  if (periods.some(period => period.scene === scene)) {
    member.dataset.scene = scene;
  } else {
    let sceneTimer;
    function updateScene() {
      clearTimeout(sceneTimer);
      if (member.hidden || document.hidden) return;
      const now = new Date();
      const minutes = now.getHours() * 60 + now.getMinutes();
      const next = periods.findIndex(period => period.start > minutes);
      member.dataset.scene = periods[next > 0 ? next - 1 : periods.length - 1].scene;
      const boundary = new Date(now);
      if (next === -1) boundary.setDate(boundary.getDate() + 1);
      boundary.setHours(0, periods[next === -1 ? 0 : next].start, 0, 0);
      sceneTimer = setTimeout(updateScene, boundary - now);
    }
    new MutationObserver(updateScene).observe(member, {attributes:true, attributeFilter:['hidden']});
    document.addEventListener('visibilitychange', updateScene);
    window.addEventListener('pageshow', updateScene);
    window.addEventListener('focus', updateScene);
    updateScene();
  }
  const get = selector => member.querySelector(selector);
  const picker = get('.mc-picker');
  const cards = get('.mc-plans');
  const dialog = get('#mc-detail');
  const compact = window.matchMedia('(max-width: 999px)');
  let stage, selected = 2;
  const tick = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="m3 10 4.6 4.7 9.4-10"/></svg>';
  const clock = '<svg viewBox="0 0 20 20" role="img" aria-label="规划中"><circle cx="10" cy="10" r="7.6"/><path d="M10 5.8v4.4l3 1.7"/></svg>';
  const goPolicy = '买断 Go 后，首次订阅 Plus 或 Pro 可抵扣 ' + pricing.credit + ' 元，两档共享一次。';
  const retainPolicy = 'Plus 或 Pro 订阅到期后，永久保留 Go 全部权益。';
  const founderBadge = '<img src="badge-ultra.webp" alt="" width="36" height="36" loading="lazy">';
  function founderPanel(i) {
    if (i < 2 || stage === 'regular') return '';
    return '<div class="mc-founder"><b>' + founderBadge + '创始年卡</b>' +
      '<div>' + founderBenefits.slice(1).map(name => '<span>' + name + '</span>').join('') + '</div></div>';
  }
  const slogan = text => text.replace(/(\p{Extended_Pictographic}\S*)$/u, '<span class="mc-emoji">$1</span>');
  const limited = '<div class="mc-soon"><span aria-hidden="true">⋯</span> 更多功能，敬请期待</div>';
  const title = i => plans[i][0];
  const money = value => '¥' + (Number.isInteger(value) ? value : value.toFixed(2));
  const average = p => money(p.amount / p.months);
  const offer = (i,term = 'month') => offerFor(i,term,stage);
  const badge = i => '<img src="badge-' + title(i).toLowerCase() + '.webp" alt="" width="47" height="44">';

  function priceLine(i) {
    const p = offer(i === 3 ? 3 : 2);
    const amount = i > 1 ? p.amount : i ? p.go : 0;
    const promo = i === 1 && stage === 'week' ? '<del>' + money(pricing.go) + '</del><b>首周特惠</b>' : '';
    const note = i === 0 ? '长期免费' : i === 1 ? ''
      : '年付折合 <strong>' + average(offer(i,'annual')) + '</strong> / 月';
    return '<div class="mc-price"><span class="mc-amount"><span>¥</span><strong>' + amount + '</strong></span>' +
      (i > 1 ? '<span class="mc-unit">/ 月</span>' : '') + promo +
      '</div><p class="mc-price-note">' + note + '</p>';
  }

  // 每次进入收银台都有一份独立的选择状态。所有金额均由同一套本地报价计算。
  function initCheckout() {
    const options = get('.mc-options');
    const track = get('.mc-track');
    const levels = get('.mc-levels');
    const profile = get('.mc-profile');
    const remaining = get('#mc-percent');
    const nudge = get('.mc-nudge');
    const copy = get('.mc-offer-copy');
    const accept = get('.mc-accept');
    const perk = get('.mc-perk');
    const founderSlot = get('.mc-founder-slot');
    const paybox = get('.mc-paybox');
    const receipt = get('.mc-receipt');
    const [prev,next] = get('.mc-scroll-controls').children;
    const termButtons = terms.map(term => {
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.term = term;
      button.onclick = () => choose(term);
      track.append(button);
      return button;
    });
    let tier, term;
    const bill = t => quote(tier,t,stage,profile.value,remaining.valueAsNumber);
    const currentButton = () => termButtons[terms.indexOf(term)];
    const nextTerm = () => terms[terms.indexOf(term)+1];

    function scrollState() {
      prev.disabled = options.scrollLeft < 1;
      next.disabled = options.scrollWidth - options.clientWidth - options.scrollLeft < 1;
      get('.mc-scroll-controls').hidden = options.scrollWidth <= options.clientWidth + 1;
    }
    const motion = () => matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth';
    function scrollCard(direction) {
      const step = termButtons[1].offsetLeft - termButtons[0].offsetLeft;
      options.scrollBy({left:direction * step,behavior:motion()});
    }
    prev.onclick = () => scrollCard(-1);
    next.onclick = () => scrollCard(1);
    options.onscroll = scrollState;
    new ResizeObserver(scrollState).observe(options);

    function identities() {
      const active = profile.value;
      const choices = [['none','新用户'],['sale','已购 Go · ¥29'],['go','已购 Go · ¥39'],['renew','续订 · 已抵扣']];
      if (offer(tier,term).founder) {
        choices.push(['first29','首张月卡 + ¥29 Go'],['first39','首张月卡 + ¥39 Go']);
      }
      if (tier === 3) choices.push(['upgrade','Plus 升至 Pro']);
      profile.replaceChildren(...choices.map(([value,label]) => new Option(label,value)));
      if (choices.some(([key]) => key === active)) profile.value = active;
      else if (active) profile.value = 'renew';
    }

    function showBill() {
      get('.mc-remaining').hidden = tier !== 3 || profile.value !== 'upgrade';
      get('.mc-remaining output').value = remaining.value + '%';
      const {total,lines,note} = bill(term);
      showRecommendation(total);
      get('.mc-lines').innerHTML = lines.map(([name,value]) =>
        '<div' + (value < 0 ? ' class="mc-deduction"' : '') + '><span>' + name +
        '</span><b>' + (value < 0 ? '−' : '') + money(Math.abs(value)) + '</b></div>').join('');
      const detail = get('.mc-included p');
      const extra = [];
      if (tier === 1) extra.push('棋力六维图按最近 20 盘有效对局滚动更新。');
      if (profile.value.startsWith('first')) extra.push(note);
      if (profile.value === 'upgrade') extra.push('升级即生效，到期日不变。');
      if (tier === 3) extra.push('超出赠送额度的 API 用量另行计费。');
      detail.textContent = extra.join('');
      detail.hidden = !extra.length;
      get('.mc-total strong').textContent = money(total).slice(1);
      get('.mc-pay').textContent = '模拟支付 ' + money(total);
      receipt.hidden = true;
      paybox.hidden = false;
    }

    // 推荐与订单共用试算身份，年卡全额抵扣 Go 时，补差可能低于标价之差。
    function showRecommendation(total) {
      perk.hidden = tier === 1 || profile.value !== 'none';
      const upgrading = profile.value === 'upgrade';
      get('.mc-period-head h3').textContent = upgrading ? '选择原 Plus 周期' : '选择时长';
      dialog.classList.toggle('mc-upgrading',upgrading);
      const subscription = tier > 1 && !upgrading;
      const target = subscription && nextTerm();
      const difference = target ? bill(target).total - total : 0;
      founderSlot.hidden = !subscription || !offer(tier,term).founder;
      nudge.hidden = difference <= 0;
      if (nudge.hidden) return;

      const benefit = term === 'month' ? '多享 ' + (pricing[target].months - pricing[term].months) + ' 个月'
        : term === 'quarter' ? '训练时长翻倍' : '多练整整半年';
      const message = '<b>再加 <em>' + money(difference) + '</em>，' + benefit + '</b>';
      if (copy.innerHTML !== message) copy.innerHTML = message;
      const label = accept.querySelector('span');
      const action = offer(tier,target).founder ? '升级创始年卡' : '升级' + pricing[target].name;
      if (label.textContent !== action) label.textContent = action;
    }
    function choose(key) {
      term = key;
      track.style.setProperty('--selected',terms.indexOf(term));
      for (const button of termButtons) button.setAttribute('aria-pressed', String(button.dataset.term === term));
      if (tier > 1) identities();
      showBill();
      if (dialog.open && tier > 1) {
        const btn = currentButton();
        const x = btn.offsetLeft - options.scrollLeft;
        if (x < -1 || x + btn.offsetWidth > options.clientWidth - 2 * track.offsetLeft + 1)
          options.scrollTo({left:track.offsetLeft + btn.offsetLeft - (options.clientWidth-btn.offsetWidth)/2,behavior:motion()});
      }
    }
    accept.onclick = () => {
      if (nudge.hidden) return;
      choose(nextTerm());
      currentButton().focus({preventScroll:true});
    };
    profile.onchange = showBill;
    remaining.oninput = showBill;

    function drawTier(i) {
      tier = i;
      dialog.dataset.tier = i;
      get('.mc-subscriptions').hidden = i === 1;
      get('.mc-identity').hidden = i === 1;
      const pass = get('.mc-buyout');
      pass.hidden = i !== 1;
      if (i === 1) {
        pass.innerHTML = badge(i) + '<h3>Go <span>永久买断</span></h3>' +
          '<b>' + money(bill(term).total) + '</b><p>一次买断，永久使用</p>';
      } else {
        for (const button of levels.children)
          button.setAttribute('aria-pressed',String(Number(button.dataset.level) === i));
        for (const button of termButtons) {
          const p = offer(i,button.dataset.term);
          button.innerHTML = (p.term === 'annual' ? '<span class="mc-recommended">超值推荐</span>' : '') +
            '<b>' + p.name + '</b><span class="mc-term-price">¥<strong>' + p.amount + '</strong></span>' +
            '<span class="mc-avg">' + (p.months > 1 ? '月均 ' + average(p) : p.duration) + '</span>' +
            '<span class="mc-save">' + (p.savings ? '省 ' + p.savings + ' 元' : '按月体验') + '</span>' +
            (p.founder ? '<span class="mc-founder-tag">' + founderBadge + '创始年卡</span>' : '');
        }
      }
      const [name,,,inherited,benefits] = plans[i];
      get('.mc-included h3').textContent = name + ' 会员权益';
      const items = i === 1 ? benefits.slice(0,6) : [inherited, ...benefits.filter(s=>!upcoming.includes(s))];
      if (i === 3) items.push('订阅期内赠送 API 额度');
      get('.mc-included ul').innerHTML = items.map(item=>'<li>'+tick+item+'</li>').join('');
      founderSlot.innerHTML = founderPanel(i);
      choose(term);
    }
    for (const button of levels.children) button.onclick = () => drawTier(Number(button.dataset.level));

    // 演示图案仅绘制色块，不编码网址、收款信息或订单。
    function payment(method) {
      for (const b of get('.mc-methods').children) b.setAttribute('aria-pressed',String(b.dataset.pay===method));
      const ctx = get('.mc-code canvas').getContext('2d');
      ctx.clearRect(0,0,132,132);
      ctx.fillStyle = method === 'wx' ? '#203f35' : '#213851';
      for (let y=0; y<33; y++) for (let x=0; x<33; x++) {
        const X = x > 24 && y < 8 ? 32-x : x, Y = x < 8 && y > 24 ? 32-y : y;
        const d = Math.max(Math.abs(X-3),Math.abs(Y-3));
        const fill = X < 8 && Y < 8 ? d === 3 || d < 2 : Math.sin((x+1)*672 + y*517 + (method==='wx'?9:0) + y*x*7) > 0;
        if (fill) ctx.fillRect(x*4,y*4,4,4);
      }
    }
    for (const b of get('.mc-methods').children) b.onclick = () => payment(b.dataset.pay);
    get('.mc-pay').onclick = () => {
      paybox.hidden = true;
      receipt.hidden = false;
      get('.mc-back').focus({preventScroll:true});
    };
    get('.mc-back').onclick = () => {showBill();get('.mc-pay').focus();};
    get('.mc-close').onclick = () => dialog.close();
    dialog.addEventListener('click', event => {
      if (event.target.closest('a')) dialog.close();
      if (event.target !== dialog) return;
      const box = dialog.getBoundingClientRect();
      if (event.clientX < box.left || event.clientX > box.right ||
          event.clientY < box.top || event.clientY > box.bottom) dialog.close();
    });
    window.addEventListener('hashchange', () => { if (dialog.open) dialog.close(); });

    return i => {
      term = 'month';
      remaining.value = '50';
      profile.value = 'none';
      drawTier(i);
      payment('wx');
      dialog.showModal();
      dialog.scrollTop = options.scrollLeft = 0;
      scrollState();
    };
  }
  const checkout = initCheckout();

  function showSelection() {
    [...picker.children].forEach((button, index) => {
      button.setAttribute('aria-pressed', String(index === selected));
      cards.children[index].hidden = compact.matches && index !== selected;
    });
  }
  const baseSlots = plans.map((_, i) => {
    const card = document.createElement('article');
    card.id = 'mc-plan-' + i;
    card.className = 'mc-plan';
    card.dataset.tier = i;
    card.setAttribute('aria-labelledby', 'mc-name-' + i);
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.tier = i;
    button.setAttribute('aria-controls', card.id);
    button.onclick = () => { selected = i; showSelection(); };
    picker.append(button);
    cards.append(card);
    return {card, button};
  });
  function drawPlan(i) {
    const {card,button} = baseSlots[i];
    const [name,purpose,line,inherited,additions] = plans[i];
    button.textContent = name;
    const list = additions.map(text => '<li>' + (upcoming.includes(text) ? clock : tick) +
      '<span>' + text + '</span></li>').join('');
    const cta = i === 0
      ? '<a class="mc-action" href="#get-client">查看版本</a>'
      : '<button type="button" class="mc-action" aria-haspopup="dialog">' +
        (i === 1 ? '买断 Go' : '订阅 ' + name) + '</button>';
    card.innerHTML = '<div class="mc-overview"><div class="mc-heading"><h3 id="mc-name-' + i + '">' +
      name + '</h3>' + (i ? badge(i) : '') + '</div>' +
      '<p class="mc-purpose">' + purpose + '</p><p class="mc-tagline">' + slogan(line) + '</p>' +
      priceLine(i) + cta + '</div><div class="mc-benefits"><h4>' + inherited +
      '</h4><ul>' + list + '</ul>' + (i === 3 ? limited : '') + '</div>' + founderPanel(i);
    if (i) card.querySelector('.mc-action').onclick = () => checkout(i);
  }
  const stagePicker = get('.mc-stage');
  function setStage(next) {
    if (stage === next) return;
    stage = next;
    if (dialog.open) dialog.close();
    for (const b of stagePicker.querySelectorAll('button')) {
      b.setAttribute('aria-pressed', String(b.dataset.stage === stage));
    }
    get('.mc-intro-hint').innerHTML = stage === 'regular'
      ? '<span>Go 一次买断，</span><span>Plus 和 Pro 可按月、季、半年或年订阅。</span>'
      : '<span>方案预览 · 首发月开通 Plus 或 Pro 年卡，</span><span>永久保留创始会员专属礼遇。</span>';
    get('.mc-go-policy').textContent = goPolicy;
    get('.mc-retain-policy').textContent = retainPolicy;
    get('.mc-upgrade-policy').textContent = (stage === 'regular' ? '' : '首发月升级创始年卡可抵扣 Go 和首张同档月卡的实付金额。') +
      'Plus 升 Pro 按剩余时间补差。';
    for (const i of [1,2,3]) drawPlan(i);
    showSelection();
    drawComparison();
  }

  // 没有正式首发日时可以切换演示时段。上线后由统一首发时间决定，与个人首次访问日期无关。
  let expiry;
  function syncStage() {
    clearTimeout(expiry);
    const now = Date.now();
    const active = launchWindow(pricing.launchDate, now);
    stagePicker.hidden = !active.demo;
    setStage(active.stage);
    if (active.next) expiry = setTimeout(syncStage, Math.min(active.next - now, 2147483647));
  }
  if (pricing.launchDate) {
    window.addEventListener('pageshow',syncStage);
    window.addEventListener('focus',syncStage);
    document.addEventListener('visibilitychange',syncStage);
  } else {
    for (const b of stagePicker.querySelectorAll('button')) b.onclick = () => setStage(b.dataset.stage);
  }
  compact.addEventListener('change', showSelection);
  // 搜索只临时展开匹配分组，清空时恢复之前的阅读位置和展开状态。
  const table = get('#mc-table');
  const expand = get('.mc-expand');
  const search = get('.mc-search input');
  const diff = get('.mc-switch input');
  const empty = get('.mc-empty');
  const fold = text => text.toLowerCase().replace(/\s/g, '');
  let panels = [];
  function drawComparison() {
    const state = panels.map(p => p.open);
    table.replaceChildren();
    const heading = document.createElement('thead');
    heading.innerHTML = '<tr><th scope="col">功能与服务</th>' + plans.map((_, i) =>
      '<th scope="col" data-tier="' + i + '">' + title(i) + '</th>').join('') + '</tr>';
    table.append(heading);
    panels = groupsFor(offer(2),offer(3)).map(([title, entries], index) => {
      const body = table.createTBody();
      let toggle;
      if (index) {
        const group = body.insertRow();
        group.innerHTML = '<th scope="rowgroup" colspan="5"><button type="button" class="mc-group">' +
          title + '<small></small><svg viewBox="0 0 20 20" aria-hidden="true"><path d="m5 8 5 5 5-5"/></svg></button></th>';
        toggle = group.querySelector('button');
        toggle.onclick = () => {
          panels[index].open = !panels[index].open;
          filter();
        };
      }
      const rows = entries.map(([name, ...values]) => {
        const row = body.insertRow();
        row.innerHTML = '<th scope="row">' + name + '</th>' + values.map((v, i) => {
          const value = v === '✓' ? '<span class="mc-yes" role="img" aria-label="包含">' + tick + '</span>' :
            v === '—' ? '<span class="mc-no" role="img" aria-label="不包含">—</span>' : v;
          return '<td data-tier="' + i + '">' + value + '</td>';
        }).join('');
        return {row, keywords: fold([title, name, ...values].join(' ')), different: new Set(values).size > 1};
      });
      return {body, toggle, open: state[index] ?? (index === 0), rows};
    });
    filter();
  }
  function filter() {
    const query = fold(search.value);
    let matched = 0, shown = 0;
    for (const {body, open, rows, toggle} of panels) {
      let count = 0;
      const visible = open || !!query;
      for (const {row, keywords, different} of rows) {
        const match = (!diff.checked || different) && keywords.includes(query);
        row.hidden = !match || !visible;
        if (match) count++;
      }
      body.hidden = !count;
      matched += count;
      if (visible) shown += count;
      if (toggle) {
        toggle.setAttribute('aria-expanded', String(visible));
        toggle.disabled = !!query;
        toggle.querySelector('small').textContent = count + ' 项';
      }
    }
    empty.hidden = matched > 0;
    get('.mc-meta span').textContent = '已显示 ' + shown + ' / ' + matched + ' 项';
    expand.disabled = !!query || !matched;
    expand.textContent = shown === matched ? '全部收起' : '全部展开';
    expand.setAttribute('aria-expanded', String(shown === matched));
  }
  expand.onclick = () => {
    const open = expand.getAttribute('aria-expanded') !== 'true';
    for (const group of panels) if (group.toggle) group.open = open;
    filter();
  };
  get('.mc-empty button').onclick = () => {
    search.value = '';
    diff.checked = false;
    filter();
    search.focus();
  };
  search.oninput = filter;
  diff.onchange = filter;
  drawPlan(0);
  syncStage();

})();
