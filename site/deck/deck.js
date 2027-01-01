// Presenter deck: navigation, presenter view, kata timer, overview. Same language preference as the site.
(() => {
  'use strict';

  // The decks are for facilitators: hidden from participants, though their source stays public.
  let facilitator = false;
  try { facilitator = Boolean(JSON.parse(localStorage.getItem('dojo-devx-ippon:animateur'))); } catch (_) { /* no storage */ }
  if (!facilitator) {
    location.replace('../index.html');
    return;
  }

  const LANG_KEY = 'dojo-devx-ippon:lang';
  const CHRONO_KEY = `dojo-devx-ippon:deck-chrono:${location.pathname}`;
  const params = new URLSearchParams(location.search);
  const presenter = params.has('presenter');
  const root = document.documentElement;
  const deck = document.querySelector('.deck');
  const slides = [...deck.querySelectorAll(':scope > .slide')];
  const channel = 'BroadcastChannel' in window ? new BroadcastChannel(`dojo-devx-deck:${location.pathname}`) : null;

  const store = {
    get(key) { try { return localStorage.getItem(key); } catch (_) { return null; } },
    set(key, value) { try { localStorage.setItem(key, value); } catch (_) { /* no storage */ } },
  };
  const el = (tag, attrs = {}, html = '') => {
    const node = Object.assign(document.createElement(tag), attrs);
    node.innerHTML = html;
    return node;
  };
  const both = (fr, en) => `<span lang="fr">${fr}</span><span lang="en">${en}</span>`;
  const pad = (n) => String(n).padStart(2, '0');
  const clockOf = (seconds) => {
    const s = Math.max(0, Math.round(seconds));
    const h = Math.floor(s / 3600);
    const tail = `${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`;
    return h ? `${h}:${tail}` : tail;
  };
  const offset = (minutes) => `${Math.floor(minutes / 60)}:${pad(minutes % 60)}`;

  // Each slide inherits the block (planned start and duration) of the last slide that declared one.
  let block = null;
  slides.forEach((slide) => {
    const { start, min, fr, en } = slide.dataset;
    if (start !== undefined) {
      const [h, m] = start.split(':').map(Number);
      block = { start: h * 60 + m, min: Number(min), name: both(fr, en) };
    }
    slide.block = block;
  });

  let index = 0;
  let lang = params.get('lang') || store.get(LANG_KEY);
  if (lang !== 'fr' && lang !== 'en') lang = /^fr/i.test(navigator.language || '') ? 'fr' : 'en';

  const durationOf = (i) => Number(slides[i].dataset.timer || slides[i].block.min) * 60;
  let timer = { visible: false, duration: 0, remaining: 0, endAt: null, slide: 0 };
  const timerLeft = () => (timer.endAt ? Math.max(0, (timer.endAt - Date.now()) / 1000) : timer.remaining);
  const pristine = () => !timer.endAt && timer.remaining === timer.duration;
  const resetTimer = (i = index) => {
    timer = { ...timer, duration: durationOf(i), remaining: durationOf(i), endAt: null, slide: i };
  };

  const send = (message) => channel?.postMessage(message);
  const sync = () => send({ type: 'sync', index, lang, timer });

  /* ---------- Shared actions ---------- */

  function show(i, { broadcast = true } = {}) {
    const previous = index;
    index = Math.min(slides.length - 1, Math.max(0, i));
    slides.forEach((slide, n) => slide.classList.toggle('active', n === index));
    history.replaceState(null, '', `#${index + 1}`);
    if (pristine()) resetTimer();
    if (presenter && previous === 0 && index > 0 && !chrono().startedAt && !chrono().elapsed) startChrono();
    render();
    if (broadcast) sync();
  }

  function setLang(value, { broadcast = true } = {}) {
    lang = value;
    root.lang = value;
    store.set(LANG_KEY, value);
    document.title = root.dataset[value === 'fr' ? 'titleFr' : 'titleEn'];
    render();
    if (broadcast) sync();
  }
  const toggleLang = () => setLang(lang === 'fr' ? 'en' : 'fr');

  const timerActions = {
    toggle() {
      timer.visible = !timer.visible;
      if (timer.visible && pristine()) resetTimer();
    },
    startStop() {
      if (timer.endAt) { timer.remaining = timerLeft(); timer.endAt = null; return; }
      if (timer.remaining <= 0) resetTimer();
      timer.endAt = Date.now() + timer.remaining * 1000;
    },
    reset() { resetTimer(); },
    minus() { timerActions.shift(-60); },
    plus() { timerActions.shift(60); },
    shift(seconds) {
      const left = Math.max(0, timerLeft() + seconds);
      if (timer.endAt) timer.endAt = Date.now() + left * 1000;
      else { timer.remaining = left; timer.duration = left; }
    },
  };
  function runTimer(action) {
    timerActions[action]();
    renderTimer();
    sync();
  }

  if (channel) {
    channel.onmessage = ({ data }) => {
      if (data.type === 'hello') { sync(); return; }
      timer = data.timer;
      if (data.lang !== lang) setLang(data.lang, { broadcast: false });
      if (data.index !== index) show(data.index, { broadcast: false });
      else renderTimer();
    };
  }

  /* ---------- Session chrono (presenter view) ---------- */

  function chrono() {
    try { return JSON.parse(store.get(CHRONO_KEY)) || { startedAt: null, elapsed: 0 }; } catch (_) { return { startedAt: null, elapsed: 0 }; }
  }
  const saveChrono = (value) => store.set(CHRONO_KEY, JSON.stringify(value));
  const elapsed = () => {
    const c = chrono();
    return c.elapsed + (c.startedAt ? (Date.now() - c.startedAt) / 1000 : 0);
  };
  function startChrono() { saveChrono({ startedAt: Date.now(), elapsed: chrono().elapsed }); }
  const chronoActions = {
    startStop() {
      if (chrono().startedAt) saveChrono({ startedAt: null, elapsed: elapsed() });
      else startChrono();
    },
    reset() { saveChrono({ startedAt: null, elapsed: 0 }); },
    minus() { chronoActions.shift(-60); },
    plus() { chronoActions.shift(60); },
    shift(seconds) {
      const c = chrono();
      saveChrono({ startedAt: c.startedAt, elapsed: Math.max(-((c.startedAt ? Date.now() - c.startedAt : 0) / 1000), c.elapsed + seconds) });
    },
  };

  /* ---------- Rendering ---------- */

  let ui = {};
  let shownIndex = -1;

  function render() {
    if (ui.count) ui.count.textContent = `${index + 1} / ${slides.length}`;
    if (presenter && ui.now) renderPresenter();
    renderTimer();
  }

  function renderTimer() {
    const left = timerLeft();
    const text = clockOf(Math.ceil(left));
    const over = left <= 0 && timer.duration > 0;
    const running = Boolean(timer.endAt);
    if (ui.timer) {
      ui.timer.hidden = !timer.visible;
      ui.timer.classList.toggle('over', over);
      ui.timer.querySelector('.digits').textContent = text;
      ui.timer.querySelector('.label').innerHTML = slides[timer.slide].block.name;
      ui.timer.querySelector('[data-timer-action="startStop"]').innerHTML = running ? both('Pause', 'Pause') : both('Démarrer', 'Start');
    }
    if (ui.pvTimer) {
      ui.pvTimer.textContent = text;
      ui.pvTimer.classList.toggle('over', over);
      ui.pvTimerStart.innerHTML = running ? both('Pause', 'Pause') : both('Démarrer', 'Start');
      ui.pvTimerShow.setAttribute('aria-pressed', String(timer.visible));
      ui.pvTimerShow.innerHTML = timer.visible ? both('Masquer à l’écran', 'Hide on screen') : both('Afficher à l’écran', 'Show on screen');
    }
  }

  function preview(frame, i) {
    frame.replaceChildren();
    if (!slides[i]) return;
    const copy = slides[i].cloneNode(true);
    copy.classList.add('active');
    frame.append(copy);
    frame.style.setProperty('--fit', Math.min(frame.clientWidth / 1920, frame.clientHeight / 1080));
  }

  function renderPresenter(force = false) {
    const { block: current } = slides[index];
    ui.block.innerHTML = `${current.name} · ${offset(current.start)} → ${offset(current.start + current.min)} (${current.min} min)`;
    if (force || shownIndex !== index) {
      shownIndex = index;
      preview(ui.now, index);
      preview(ui.next, index + 1);
      ui.notes.innerHTML = slides[index].querySelector('.notes')?.innerHTML ?? '';
      ui.notes.scrollTop = 0;
    }
    tick();
  }

  function tick() {
    if (timer.endAt && timerLeft() <= 0) { timer.remaining = 0; timer.endAt = null; }
    renderTimer();
    if (!presenter || !ui.chrono) return;
    const seconds = elapsed();
    const { block: current } = slides[index];
    const minutes = seconds / 60;
    ui.chrono.textContent = clockOf(seconds);
    ui.clock.textContent = new Date().toLocaleTimeString(lang === 'fr' ? 'fr-FR' : 'en-GB', { hour: '2-digit', minute: '2-digit' });
    ui.chronoStart.innerHTML = chrono().startedAt ? both('Pause', 'Pause') : both('Démarrer', 'Start');
    const end = current.start + current.min;
    let status = 'on';
    let text = both(`Dans les temps · ${Math.ceil(end - minutes)} min sur ce bloc`, `On time · ${Math.ceil(end - minutes)} min left in this block`);
    if (minutes > end) {
      status = 'late';
      text = both(`Retard : ${Math.ceil(minutes - end)} min`, `Running late: ${Math.ceil(minutes - end)} min`);
    } else if (minutes < current.start) {
      status = 'ahead';
      text = both(`Avance : ${Math.ceil(current.start - minutes)} min`, `Ahead: ${Math.ceil(current.start - minutes)} min`);
    }
    ui.status.hidden = !chrono().startedAt && !chrono().elapsed;
    ui.status.className = `pv-status ${status}`;
    if (ui.status.innerHTML !== text) ui.status.innerHTML = text;
  }

  /* ---------- Projector view ---------- */

  const fit = () => {
    root.style.setProperty('--scale', Math.min(window.innerWidth / 1920, window.innerHeight / 1080));
    if (presenter && ui.now) renderPresenter(true);
  };

  function toggleOverview(on = !document.body.classList.contains('overview')) {
    document.body.classList.toggle('overview', on);
    if (on) slides[index].scrollIntoView({ block: 'center' });
    else deck.scrollTop = 0;
  }

  function toggleFullscreen() {
    if (document.fullscreenElement) document.exitFullscreen();
    else root.requestFullscreen?.();
  }

  function openPresenter() {
    const url = new URL(location.href);
    url.searchParams.set('presenter', '1');
    url.searchParams.set('lang', lang);
    window.open(url, `presenter:${location.pathname}`, 'width=1280,height=800');
  }

  function buildProjector() {
    const toolbar = el('div', { className: 'toolbar' });
    const button = (html, label, action) => {
      const node = el('button', { type: 'button', title: label }, html);
      node.addEventListener('click', () => { action(); node.blur(); });
      toolbar.append(node);
    };
    button('‹', 'Previous / Précédente', () => show(index - 1));
    ui.count = el('output');
    toolbar.append(ui.count);
    button('›', 'Next / Suivante', () => show(index + 1));
    button('FR | EN', 'L', toggleLang);
    button(both('Présentateur', 'Presenter'), 'S', openPresenter);
    button(both('Minuteur', 'Timer'), 'T', () => runTimer('toggle'));
    button(both('Vue d’ensemble', 'Overview'), 'O', () => toggleOverview());
    button(both('Plein écran', 'Full screen'), 'F', toggleFullscreen);
    toolbar.append(el('a', { href: '../' }, both('Site', 'Site')));

    const box = el('div', { className: 'timer', hidden: true },
      `<p class="label"></p><p class="digits" role="timer"></p><div class="actions">
       <button type="button" data-timer-action="startStop"></button>
       <button type="button" data-timer-action="reset">${both('Remettre à zéro', 'Reset')}</button>
       <button type="button" data-timer-action="minus" title="-1 min">−1</button>
       <button type="button" data-timer-action="plus" title="+1 min">+1</button></div>`);
    box.addEventListener('click', (event) => {
      const target = event.target.closest('[data-timer-action]');
      if (target) { runTimer(target.dataset.timerAction); target.blur(); }
    });
    ui.timer = box;
    document.body.append(toolbar, box);

    let hide;
    document.addEventListener('mousemove', () => {
      toolbar.classList.add('visible');
      clearTimeout(hide);
      hide = setTimeout(() => toolbar.classList.remove('visible'), 2500);
    });
    deck.addEventListener('click', (event) => {
      if (!document.body.classList.contains('overview')) return;
      const slide = event.target.closest('.slide');
      if (slide) { toggleOverview(false); show(slides.indexOf(slide)); }
    });
  }

  function buildPresenter() {
    document.body.classList.add('presenter');
    const view = el('div', { className: 'pv' }, `
      <header class="pv-head">
        <span class="pv-chrono"></span><span class="pv-clock"></span><span class="pv-block"></span><span class="pv-status" role="status"></span>
      </header>
      <div class="pv-main">
        <div class="pv-left"><div class="pv-frame pv-now"></div></div>
        <div class="pv-right">
          <p class="pv-title">${both('Diapo suivante', 'Next slide')}</p><div class="pv-frame pv-next"></div>
          <p class="pv-title">Notes</p><div class="pv-notes"></div>
        </div>
      </div>
      <footer class="pv-foot">
        <div class="group">
          <button type="button" data-go="-1">‹ ${both('Précédente', 'Previous')}</button>
          <output></output>
          <button type="button" data-go="1">${both('Suivante', 'Next')} ›</button>
        </div>
        <div class="group"><span>${both('Séance', 'Session')}</span>
          <button type="button" data-chrono="startStop"></button>
          <button type="button" data-chrono="minus" title="-1 min">−1</button>
          <button type="button" data-chrono="plus" title="+1 min">+1</button>
          <button type="button" data-chrono="reset">${both('Zéro', 'Reset')}</button>
        </div>
        <div class="group"><span>${both('Minuteur', 'Timer')}</span><span class="pv-timer"></span>
          <button type="button" data-timer-action="startStop"></button>
          <button type="button" data-timer-action="reset">${both('Zéro', 'Reset')}</button>
          <button type="button" data-timer-action="toggle"></button>
        </div>
        <div class="group"><button type="button" data-lang-toggle>FR | EN</button></div>
      </footer>`);
    document.body.append(view);
    const q = (selector) => view.querySelector(selector);
    Object.assign(ui, {
      chrono: q('.pv-chrono'), clock: q('.pv-clock'), block: q('.pv-block'), status: q('.pv-status'),
      now: q('.pv-now'), next: q('.pv-next'), notes: q('.pv-notes'), count: q('output'),
      chronoStart: q('[data-chrono="startStop"]'), pvTimer: q('.pv-timer'),
      pvTimerStart: q('[data-timer-action="startStop"]'), pvTimerShow: q('[data-timer-action="toggle"]'),
    });
    view.addEventListener('click', (event) => {
      const target = event.target.closest('button');
      if (!target) return;
      const { go, chrono: chronoAction, timerAction } = target.dataset;
      if (go) show(index + Number(go));
      if (chronoAction) { chronoActions[chronoAction](); tick(); }
      if (timerAction) runTimer(timerAction);
      if ('langToggle' in target.dataset) toggleLang();
      target.blur();
    });
  }

  document.addEventListener('keydown', (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if ((event.key === ' ' || event.key === 'Enter') && event.target.closest?.('button, a')) return;
    const actions = {
      ArrowRight: () => show(index + 1), ArrowDown: () => show(index + 1), PageDown: () => show(index + 1),
      ' ': () => show(index + 1), Enter: () => show(index + 1),
      ArrowLeft: () => show(index - 1), ArrowUp: () => show(index - 1), PageUp: () => show(index - 1),
      Backspace: () => show(index - 1),
      Home: () => show(0), End: () => show(slides.length - 1),
      l: toggleLang,
      t: () => runTimer('toggle'),
      s: () => { if (!presenter) openPresenter(); },
      o: () => { if (!presenter) toggleOverview(); },
      f: toggleFullscreen,
      Escape: () => toggleOverview(false),
    };
    const action = actions[event.key.length === 1 ? event.key.toLowerCase() : event.key];
    if (action) { event.preventDefault(); action(); }
  });

  /* ---------- Start ---------- */

  slides.forEach((slide, n) => { slide.querySelector('.num').textContent = `${n + 1}`; });

  // Screenshots are optional files: the placeholder stays until the image exists.
  deck.querySelectorAll('figure.capture[data-src]').forEach((figure) => {
    const image = new Image();
    image.onload = () => {
      image.alt = figure.querySelector(`[lang="${lang}"]`)?.textContent ?? '';
      figure.classList.add('loaded');
      figure.replaceChildren(image);
      if (presenter) renderPresenter(true);
    };
    image.src = figure.dataset.src;
  });

  if (params.has('print-notes')) {
    document.body.classList.add('print-notes');
    slides.forEach((slide) => {
      const page = el('section', { className: 'notes-page' },
        `${slide.querySelector('h1, h2')?.outerHTML ?? ''}${slide.querySelector('.notes')?.innerHTML ?? ''}`);
      slide.after(page);
    });
  }

  if (presenter) buildPresenter(); else buildProjector();
  window.addEventListener('resize', fit);
  window.addEventListener('hashchange', () => show(Number(location.hash.slice(1)) - 1 || 0));

  const first = Number(location.hash.slice(1)) - 1 || 0;
  setLang(lang, { broadcast: false });
  resetTimer(Math.min(slides.length - 1, Math.max(0, first)));
  fit();
  show(first, { broadcast: false });
  send({ type: 'hello' });
  setInterval(tick, 500);
})();
