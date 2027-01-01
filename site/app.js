/*
 * Coding Dojo DevX participant site, no build step.
 *
 * Content conventions (content/<lang>/etapes/*.md):
 *   - each `## ` heading is a step card; `(10 min)` at the end becomes its duration;
 *     `## Demo:` is optional and `## Note:` is information only, neither counts in the progress;
 *   - a quote whose first bold words are Expected result, Tip, Caution, If it doesn't work or
 *     Remember (or their French equivalents) becomes a callout;
 *   - a `diagram` code block holds src, alt, caption, then `---` and a long description.
 * Both languages must have the same steps in the same order (checked in CI).
 *
 * Quiz answers ship with the page: the lock is a learning aid, not a protection.
 */
(() => {
  'use strict';

  const { t, tn } = DojoI18n;
  const $ = (sel, root = document) => root.querySelector(sel);
  const local = (value) => value[DojoI18n.lang];
  const storeKey = () => DojoProfile.key('v1');

  let state = DojoBackup.clean({});
  let course = null;
  // Session only: survives page changes and language switches, not reloads.
  const quizOpen = {};
  const quizGates = {};
  const quizAnswers = {};
  const quizSubmitted = {};
  let oneAtATime = false;

  function loadState() {
    try { state = DojoBackup.clean(JSON.parse(localStorage.getItem(storeKey()))); } catch (_) { /* empty start */ }
  }

  function save() {
    persist();
    DojoCloud.changed();
  }

  function persist() {
    try { localStorage.setItem(storeKey(), JSON.stringify(state)); } catch (_) { /* memory only */ }
  }

  const isPassed = (n) => Boolean(state.quiz[n]?.passed);
  const isUnlocked = (n) => n === 0 || isPassed(n - 1) || Boolean(state.unlocked[n]);
  const passedCount = () => course.steps.filter((step) => isPassed(step.n)).length;

  function stepStatus(n) {
    if (isPassed(n)) return { picto: 'done', label: t('status.done') };
    if (isUnlocked(n)) return { picto: 'open', label: t('status.open') };
    return { picto: 'lock', label: t('status.locked') };
  }

  function el(tag, attrs = {}, ...children) {
    const node = document.createElement(tag);
    for (const [key, value] of Object.entries(attrs)) {
      if (value === false || value == null) continue;
      if (key === 'class') node.className = value;
      else if (key === 'html') node.innerHTML = value;
      else if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
      else node.setAttribute(key, value === true ? '' : value);
    }
    for (const child of children.flat()) {
      if (child == null) continue;
      node.append(child.nodeType ? child : document.createTextNode(child));
    }
    return node;
  }

  // Decorative: the text next to it carries the meaning.
  const picto = (name, classes = '') => el('span', { class: `picto ${classes}`.trim(), 'data-picto': name, 'aria-hidden': 'true' });

  const escapeAttr = (text) => String(text).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

  function renderDiagram(source) {
    const parts = source.split(/^---\s*$/m);
    const meta = {};
    for (const line of parts[0].split('\n')) {
      const match = line.match(/^(src|alt|caption):\s*(.*)$/);
      if (match) meta[match[1]] = match[2].trim();
    }
    return `<figure class="diagram">`
      + `<img src="${escapeAttr(meta.src || '')}" alt="${escapeAttr(meta.alt || '')}">`
      + `<figcaption>${marked.parseInline(meta.caption || '')}</figcaption>`
      + `<div class="diagram-description">${marked.parse(parts.slice(1).join('\n').trim())}</div>`
      + `</figure>`;
  }

  marked.setOptions({ gfm: true, breaks: false });
  marked.use({ renderer: { code(code, infostring) { return infostring === 'diagram' ? renderDiagram(code) : false; } } });
  const md = (text) => DOMPurify.sanitize(marked.parse(text));
  const mdInline = (text) => DOMPurify.sanitize(marked.parseInline(text));
  const content = (html) => el('div', { class: 'content', html });

  async function fetchText(path) {
    const response = await fetch(path, { cache: 'no-cache' });
    if (!response.ok) throw new Error(`${path}: HTTP ${response.status}`);
    return response.text();
  }
  const fetchJson = async (path) => JSON.parse(await fetchText(path));
  const fetchPage = (name) => fetchText(`content/${DojoI18n.lang}/${name}.md`);

  /** Splits Markdown on a heading level, ignoring headings inside code blocks. */
  function splitSections(text, prefix) {
    const intro = [];
    const sections = [];
    let current = null;
    let inFence = false;
    for (const line of text.split('\n')) {
      if (/^```/.test(line)) inFence = !inFence;
      if (!inFence && line.startsWith(prefix)) {
        current = { title: line.slice(prefix.length).trim(), lines: [] };
        sections.push(current);
      } else if (current) current.lines.push(line);
      else intro.push(line);
    }
    return {
      intro: intro.join('\n').trim(),
      sections: sections.map((s) => ({ title: s.title, body: s.lines.join('\n').trim() })),
    };
  }

  const slugify = (text) => text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const searchWords = (text) => text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().split(/[\s/._*-]+/).filter(Boolean);
  const plainText = (markdown) => new DOMParser().parseFromString(mdInline(markdown), 'text/html').body.textContent;

  /** "Strong part | light part" in the Ippon title style. */
  function titleHtml(text) {
    const [strong, light] = text.split('|').map((s) => s.trim());
    return mdInline(strong) + (light ? ` <span class="light">${mdInline(light)}</span>` : '');
  }

  const CALLOUTS = [
    { match: /^(résultat attendu|expected result)/, cls: 'expected', picto: 'done' },
    { match: /^(astuce|tip)/, cls: 'tip', picto: 'tip' },
    { match: /^(attention|caution)/, cls: 'warning', picto: 'warning' },
    { match: /^(si ça ne marche pas|if it doesn't work)/, cls: 'help', picto: 'help' },
    { match: /^(à retenir|remember)/, cls: 'takeaway', picto: null },
  ];

  /** Callouts, copy buttons, external links, named checklists and scrollable tables. */
  function decorate(root) {
    root.querySelectorAll('blockquote').forEach((quote) => {
      const label = quote.querySelector('strong')?.textContent.trim().toLowerCase() ?? '';
      const type = CALLOUTS.find((c) => c.match.test(label));
      if (!type) return;
      const box = el('div', { class: `callout ${type.cls}`, role: 'note' });
      box.append(...quote.childNodes);
      quote.replaceWith(box);
      if (type.picto) box.querySelector('p')?.prepend(picto(type.picto));
    });
    root.querySelectorAll('pre').forEach((pre) => {
      const block = el('div', { class: 'code-block' });
      pre.replaceWith(block);
      block.append(pre);
      const button = el('button', { class: 'copy', type: 'button', 'aria-label': t('copy.label') }, t('copy.idle'));
      button.addEventListener('click', async () => {
        try {
          await navigator.clipboard.writeText(pre.querySelector('code')?.textContent ?? pre.textContent);
          button.textContent = t('copy.done');
        } catch (_) {
          button.textContent = t('copy.failed');
        }
        setTimeout(() => { button.textContent = t('copy.idle'); }, 1800);
      });
      block.append(button);
    });
    root.querySelectorAll('a[href^="http"], a[href^="deck/"]').forEach((a) => {
      a.setAttribute('target', '_blank');
      a.setAttribute('rel', 'noopener noreferrer');
    });
    root.querySelectorAll('li > input[type="checkbox"]').forEach((box) => {
      box.removeAttribute('disabled');
      box.setAttribute('aria-label', box.parentElement.textContent.trim());
    });
    root.querySelectorAll('table').forEach((table) => {
      const wrap = el('div', { class: 'scroll-x', role: 'region', tabindex: '0', 'aria-label': t('table.label') });
      table.replaceWith(wrap);
      wrap.append(table);
    });
  }

  // ---------------------------------------------------------------- Navigation

  function navLink(href, label, status, current) {
    const children = [label];
    if (status) children.push(el('span', { class: 'status' }, picto(status.picto), el('span', { class: 'sr-only' }, status.label)));
    return el('a', { href, 'aria-current': current ? 'page' : false }, ...children);
  }

  function renderNav(route) {
    const nav = $('#nav');
    nav.replaceChildren(el('ul', {}, el('li', {}, navLink('#/', t('nav.home'), null, route.name === 'home'))));
    for (const session of course.sessions) {
      nav.append(el('h2', {}, t('session', { n: session.n })));
      nav.append(el('ul', {}, course.steps.filter((s) => s.session === session.n).map((step) => {
        const label = el('span', {}, el('span', { class: 'num' }, String(step.n)), ` ${local(step.short)}`);
        const current = route.name === 'etape' && route.n === step.n;
        return el('li', {}, navLink(`#/etape/${step.n}`, label, stepStatus(step.n), current));
      })));
    }
    nav.append(el('h2', {}, t('nav.resources')));
    nav.append(el('ul', {},
      el('li', {}, navLink('#/backlog', t('nav.backlog'), null, route.name === 'backlog')),
      el('li', {}, navLink('#/fichiers', t('nav.files'), null, route.name === 'fichiers')),
      DojoCloud.enabled ? el('li', {}, navLink('#/suivi', t('nav.board'), null, route.name === 'suivi')) : null,
      DojoCloud.isFacilitator() ? el('li', {}, navLink('#/animer', t('nav.facilitate'), null, route.name === 'animer')) : null));
    nav.append(el('div', { class: 'legend' },
      el('p', { class: 'legend-title' }, t('legend.title')),
      el('ul', {}, ['lock', 'open', 'done'].map((name) => el('li', {}, picto(name), el('span', {}, t(`legend.${name}`)))))));
  }

  function renderProgress() {
    const done = passedCount();
    const total = course.steps.length;
    $('#progress-text').textContent = tn('progress', done, { total });
    const gauge = $('#gauge');
    gauge.setAttribute('aria-valuemax', String(total));
    gauge.setAttribute('aria-valuenow', String(done));
    $('span', gauge).style.width = `${(done / total) * 100}%`;
  }

  // ---------------------------------------------------------------- Pages

  async function renderHome() {
    const { intro, sections } = splitSections(await fetchPage('accueil'), '## ');
    const page = el('div');
    page.append(el('h1', { html: titleHtml(t('home.title')) }));
    page.append(content(md(intro)));

    if (passedCount() === course.steps.length) {
      page.append(el('div', { class: 'result-banner', role: 'status' },
        el('p', {}, el('strong', {}, t('home.finished'))),
        el('p', {}, t('home.finishedText'))));
    }

    for (const session of course.sessions) {
      page.append(el('h2', { class: 'session-title', html: titleHtml(local(session.title)) }));
      page.append(el('ul', { class: 'grid' }, course.steps.filter((s) => s.session === session.n).map((step) => {
        const status = stepStatus(step.n);
        return el('li', {}, el('a', { class: `card${isUnlocked(step.n) ? '' : ' locked'}`, href: `#/etape/${step.n}` },
          el('span', { class: 'top' }, picto(`step-${step.n}`, 'card-picto'), el('span', { class: 'num' }, String(step.n))),
          el('span', { class: 'title' }, local(step.title)),
          el('span', { class: 'summary' }, local(step.summary)),
          el('span', { class: 'bottom' },
            el('span', {}, step.duration),
            el('span', { class: 'status' }, picto(status.picto), el('span', {}, status.label)))));
      })));
    }
    for (const section of sections) {
      page.append(el('h2', { html: titleHtml(section.title) }));
      page.append(content(md(section.body)));
    }
    decorate(page);
    return page;
  }

  async function renderStep(n) {
    const step = course.steps.find((s) => s.n === n);
    if (!step) return notFound();
    const page = el('div');
    page.append(el('p', { class: 'meta' },
      `${t('step.meta', { n: step.n, total: course.steps.length - 1 })} · ${t('session', { n: step.session })} · ${step.duration}`));
    page.append(el('div', { class: 'step-heading' },
      picto(`step-${step.n}`, 'heading-picto'), el('h1', { html: titleHtml(local(step.heading)) })));

    if (!isUnlocked(n)) {
      page.append(lockedPanel(n));
      return page;
    }

    const { intro, sections } = splitSections(await fetchPage(`etapes/${step.slug}`), '## ');
    if (intro) page.append(content(md(intro)));

    let number = 0;
    const checkIds = [];
    sections.forEach((section, index) => {
      let title = section.title;
      const kind = /^(Démo|Demo)\s*:/i.test(title) ? 'demo' : /^Note\s*:/i.test(title) ? 'note' : 'step';
      title = title.replace(/^(Démo|Demo|Note)\s*:\s*/i, '');
      const duration = title.match(/\s*\((\d+\s*min)\)\s*$/)?.[1] ?? '';
      title = title.replace(/\s*\(\d+\s*min\)\s*$/, '');
      const id = `s${n}-${index}`;

      const card = el('section', { class: `step-card ${kind}`, 'aria-labelledby': `${id}-t` });
      const head = el('header');
      if (kind === 'step') head.append(el('span', { class: 'number', 'aria-hidden': 'true' }, String(++number)));
      if (kind === 'demo') head.append(el('span', { class: 'number' }, t('step.demo')));
      const heading = el('h2', { id: `${id}-t`, html: mdInline(title) });
      if (kind === 'step') heading.prepend(el('span', { class: 'sr-only' }, `${t('step.number', { n: number })} `));
      head.append(heading);
      if (duration) head.append(el('span', { class: 'duration' }, duration));
      if (kind === 'step') {
        checkIds.push(id);
        const box = el('input', { type: 'checkbox', id: `${id}-c` });
        box.checked = Boolean(state.steps[id]);
        card.classList.toggle('done', box.checked);
        box.addEventListener('change', () => {
          if (box.checked) state.steps[id] = true; else delete state.steps[id];
          card.classList.toggle('done', box.checked);
          save();
          quizGates[n]?.();
        });
        head.append(el('label', { class: 'done-check', for: `${id}-c` }, box, t('step.done')));
      }
      card.append(head);

      const body = el('div', { class: 'body' });
      if (kind === 'demo') body.append(el('p', { class: 'optional' }, t('step.demoNote')));
      body.append(content(md(section.body)));
      card.append(body);
      page.append(card);
    });

    decorate(page);
    page.append(await renderQuiz(n, checkIds));
    return page;
  }

  function lockedPanel(n) {
    return el('div', { class: 'lock-panel' },
      picto('lock', 'big'),
      el('div', {},
        el('p', {}, el('strong', {}, t('locked.title', { n, previous: n - 1 }))),
        el('p', {}, t('locked.why')),
        el('div', { class: 'actions' }, el('a', { class: 'button', href: `#/etape/${n - 1}` }, t('locked.go', { previous: n - 1 }))),
        el('p', {}, el('button', {
          class: 'link-button', type: 'button',
          onclick: () => { state.unlocked[n] = true; save(); route(); },
        }, t('locked.force'))),
        el('p', { class: 'meta' }, t('locked.forceNote'))));
  }

  /** quiz/<lang>/etape-N.json: { intro, questions: [{ q, code?, options, answer: [i], hint, explain }] } */
  async function renderQuiz(n, checkIds) {
    let quiz;
    try {
      quiz = await fetchJson(`quiz/${DojoI18n.lang}/etape-${n}.json`);
    } catch (_) {
      return el('p', { class: 'meta' }, t('quiz.none'));
    }
    const passed = isPassed(n);
    const total = quiz.questions.length;
    const answers = (quizAnswers[n] ||= quiz.questions.map(() => []));
    const remaining = () => checkIds.filter((id) => !state.steps[id]).length;
    const blocked = () => !passed && remaining() > 0;

    const statusText = el('span', { class: 'drawer-status' });
    const drawer = el('button', { class: 'drawer-button', type: 'button', id: `quiz-${n}-button`, 'aria-controls': `quiz-${n}-zone` },
      el('span', { class: 'drawer-title' }, picto(passed ? 'done' : 'open'), el('span', {}, t('quiz.title'))),
      statusText);
    const zone = el('div', { class: 'drawer-zone', id: `quiz-${n}-zone`, role: 'region', 'aria-labelledby': `quiz-${n}-button` });
    drawer.setAttribute('aria-expanded', String(Boolean(quizOpen[n])));
    zone.hidden = !quizOpen[n];
    drawer.addEventListener('click', () => {
      if (blocked()) return;
      quizOpen[n] = !quizOpen[n];
      drawer.setAttribute('aria-expanded', String(quizOpen[n]));
      zone.hidden = !quizOpen[n];
    });
    const gateHint = el('p', { class: 'meta', id: `quiz-${n}-gate`, hidden: true });
    const section = el('section', { class: 'quiz', id: `quiz-${n}` }, el('h2', { class: 'drawer-h' }, drawer), gateHint, zone);

    if (quiz.intro) zone.append(content(md(quiz.intro)));

    const form = el('form', { novalidate: true });
    const questions = quiz.questions.map((question, qi) => {
      const multiple = question.answer.length > 1;
      const name = `q-${n}-${qi}`;
      const fieldset = el('fieldset', { class: 'question', id: name });
      fieldset.append(el('legend', {},
        el('span', { class: 'badge', 'aria-hidden': 'true' }, String(qi + 1)),
        el('span', { class: 'sr-only' }, `${t('quiz.position', { i: qi + 1, total })} `),
        el('span', { class: 'prompt-text', html: mdInline(question.q) })));
      const body = el('div', { class: 'question-body' });
      if (question.code) body.append(content(md('```\n' + question.code + '\n```')));
      const inputs = question.options.map((text, oi) => {
        const input = el('input', { type: multiple ? 'checkbox' : 'radio', name, value: String(oi), id: `${name}-${oi}` });
        input.checked = answers[qi].includes(oi);
        const label = el('label', { class: `option${input.checked ? ' selected' : ''}`, for: `${name}-${oi}` },
          input, el('span', { html: mdInline(text) }));
        input.addEventListener('change', () => {
          body.querySelectorAll('.option').forEach((o) => o.classList.toggle('selected', o.querySelector('input').checked));
          answers[qi] = inputs.flatMap((other, i) => (other.checked ? [i] : []));
          updateStatus();
        });
        body.append(label);
        return input;
      });
      if (multiple) body.append(el('p', { class: 'meta' }, t('quiz.multiple')));
      const verdict = el('div', { class: 'verdict' });
      body.append(verdict);
      fieldset.append(body);
      form.append(fieldset);
      return { question, inputs, verdict, fieldset, index: qi };
    });

    function updateStatus() {
      if (isPassed(n)) { statusText.textContent = t('quiz.passed'); return; }
      if (blocked()) { statusText.textContent = t('quiz.locked'); return; }
      const answered = answers.filter((a) => a.length).length;
      statusText.textContent = answered === 0 ? t('quiz.todo') : t('quiz.answered', { count: answered, total });
    }

    function updateGate() {
      const closed = blocked();
      drawer.setAttribute('aria-disabled', String(closed));
      gateHint.hidden = !closed;
      if (closed) {
        gateHint.textContent = tn('quiz.gate', remaining());
        drawer.setAttribute('aria-describedby', gateHint.id);
        quizOpen[n] = false;
        drawer.setAttribute('aria-expanded', 'false');
        zone.hidden = true;
      } else drawer.removeAttribute('aria-describedby');
    }
    quizGates[n] = () => { updateGate(); updateStatus(); };
    quizGates[n]();

    const result = el('div');
    const submit = el('button', { class: 'button', type: 'submit' }, t('quiz.submit'));
    let slide = 0;
    const toggle = el('button', { class: 'switch', type: 'button', role: 'switch', 'aria-checked': 'false' },
      el('span', { class: 'switch-track', 'aria-hidden': 'true' }, el('span', { class: 'switch-knob' })),
      el('span', {}, t('quiz.oneAtATime')));
    const counter = el('span', { class: 'slide-counter', 'aria-live': 'polite' });
    const previous = el('button', { class: 'button outline', type: 'button' }, t('quiz.previous'));
    const next = el('button', { class: 'button outline', type: 'button' }, t('quiz.next'));
    const slideNav = el('div', { class: 'slide-nav', hidden: true }, previous, counter, next);
    form.append(el('div', { class: 'actions' }, slideNav, submit), result);
    zone.append(toggle, form);

    function updateSlides() {
      questions.forEach((item, i) => { item.fieldset.hidden = oneAtATime && i !== slide; });
      toggle.setAttribute('aria-checked', String(oneAtATime));
      slideNav.hidden = !oneAtATime;
      counter.textContent = t('quiz.position', { i: slide + 1, total });
      previous.disabled = slide === 0;
      next.disabled = slide === total - 1;
      submit.hidden = passed || (oneAtATime && slide !== total - 1);
    }
    function goTo(i) {
      slide = Math.max(0, Math.min(total - 1, i));
      updateSlides();
      const legend = questions[slide].fieldset.querySelector('legend');
      legend.setAttribute('tabindex', '-1');
      legend.focus();
    }
    toggle.addEventListener('click', () => {
      oneAtATime = !oneAtATime;
      updateSlides();
      if (oneAtATime) goTo(slide); else toggle.focus();
    });
    previous.addEventListener('click', () => goTo(slide - 1));
    next.addEventListener('click', () => goTo(slide + 1));
    updateSlides();

    if (passed) {
      for (const item of questions) {
        item.inputs.forEach((input, oi) => {
          const right = item.question.answer.includes(oi);
          input.checked = right;
          input.disabled = true;
          input.closest('.option').classList.toggle('selected', right);
        });
        item.verdict.replaceChildren(
          el('span', { class: 'mark ok' }, t('quiz.correct')),
          el('span', { class: 'hint', html: mdInline(item.question.explain || '') }));
      }
      result.append(
        el('div', { class: 'result-banner', role: 'status' }, el('p', {}, el('strong', {}, t('quiz.validated'))), nextLink(n)),
        el('p', {}, el('button', { class: 'link-button', type: 'button', onclick: () => {
          delete state.quiz[n];
          delete quizAnswers[n];
          delete quizSubmitted[n];
          save();
          route();
        } }, t('quiz.retry'))));
      return section;
    }

    /** Marks every question and returns the ones to review. */
    function grade() {
      const toReview = [];
      for (const item of questions) {
        const chosen = answers[item.index];
        const right = item.question.answer;
        const ok = chosen.length === right.length && right.every((oi) => chosen.includes(oi));
        if (!ok) toReview.push(item);
        item.verdict.replaceChildren(
          el('span', { class: `mark ${ok ? 'ok' : 'ko'}` }, t(ok ? 'quiz.correct' : 'quiz.review')),
          el('span', { class: 'hint', html: mdInline((ok ? item.question.explain : item.question.hint) || '') }));
      }
      const correct = total - toReview.length;
      result.replaceChildren(el('div', { class: 'result-banner recap', tabindex: '-1', role: 'status' },
        el('p', {}, el('strong', {}, tn('quiz.score', correct, { total }))),
        el('p', {}, t('quiz.reviewHelp')),
        el('ul', {}, toReview.map((item) => el('li', {}, el('button', {
          class: 'link-button', type: 'button',
          onclick: () => {
            if (oneAtATime) { goTo(item.index); return; }
            item.fieldset.scrollIntoView({ block: 'center' });
            item.inputs[0].focus();
          },
        }, t('quiz.question', { i: item.index + 1 })))))));
      return toReview;
    }

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      if (!grade().length) {
        state.quiz[n] = { passed: true, at: new Date().toISOString() };
        quizOpen[n] = true;
        save();
        route().then(() => $(`#quiz-${n}`)?.scrollIntoView());
        return;
      }
      quizSubmitted[n] = true;
      $('.recap', result).focus();
    });
    if (quizSubmitted[n]) grade();
    return section;
  }

  function nextLink(n) {
    if (n >= course.steps.length - 1) {
      return el('p', {}, `${t('quiz.last')} `, el('a', { href: '#/' }, t('nav.home')));
    }
    return el('div', { class: 'actions' }, el('a', { class: 'button', href: `#/etape/${n + 1}` }, t('quiz.nextStep', { n: n + 1 })));
  }

  async function renderMarkdownPage(name, titleKey) {
    const page = el('div');
    page.append(el('h1', { html: titleHtml(t(titleKey)) }));
    const { intro, sections } = splitSections(await fetchPage(name), '## ');
    page.append(content(md(intro)));
    for (const section of sections) {
      page.append(el('section', { class: 'story' }, el('h2', { html: titleHtml(section.title) }), content(md(section.body))));
    }
    decorate(page);
    return page;
  }

  // ---------------------------------------------------------------- File glossary

  /** One card per `## \`path\`` heading; the first line of its body is its role. `# Group` only groups. */
  function readCards(text) {
    return text.split(/^# /m).slice(1).flatMap((group) => {
      const { sections } = splitSections(group.slice(group.indexOf('\n') + 1), '## ');
      return sections.map((section) => {
        const path = section.title.replace(/`/g, '').trim();
        const [role, ...rest] = section.body.split('\n');
        return { path, role: role || '', body: rest.join('\n').trim() };
      });
    });
  }

  function buildTree(cards) {
    const root = { name: '', path: '', folder: true, children: new Map(), card: null };
    for (const card of cards) {
      const segments = card.path.replace(/\/$/, '').split('/');
      let node = root;
      segments.forEach((name, i) => {
        if (!node.children.has(name)) {
          node.children.set(name, { name, path: segments.slice(0, i + 1).join('/'), folder: i < segments.length - 1, children: new Map(), card: null });
        }
        node = node.children.get(name);
      });
      node.card = card;
      if (card.path.endsWith('/')) node.folder = true;
    }
    return root;
  }

  const sortNodes = (node) => [...node.children.values()]
    .sort((a, b) => (b.folder - a.folder) || a.name.localeCompare(b.name, DojoI18n.lang));

  /** VS Code-like explorer (ARIA tree) with an explanation panel. */
  async function renderFiles(slug) {
    const root = buildTree(readCards(await fetchPage('fichiers')));
    const byPath = new Map();
    const bySlug = new Map();
    const all = [];
    (function index(node) {
      for (const child of node.children.values()) {
        byPath.set(child.path, child);
        bySlug.set(slugify(child.path), child);
        child.words = searchWords(`${child.path} ${child.card ? plainText(child.card.role) : ''}`);
        child.nameWords = searchWords(child.name);
        all.push(child);
        index(child);
      }
    })(root);

    const opened = new Set();
    let selected = null;
    let query = '';
    const target = bySlug.get(slug);
    if (target) {
      selected = target.path;
      const parts = target.path.split('/');
      for (let i = 1; i < parts.length; i++) opened.add(parts.slice(0, i).join('/'));
    }
    const matches = (words) => searchWords(query).every((w) => words.some((other) => other.startsWith(w)));
    const kept = (node, everything = false) => everything || matches(node.words) || [...node.children.values()].some((c) => kept(c));

    const page = el('div');
    page.append(el('h1', { html: titleHtml(t('files.title')) }));
    page.append(el('p', { class: 'lead' }, t('files.lead')));
    const search = el('input', { class: 'search', type: 'search', placeholder: t('files.placeholder'), 'aria-label': t('files.filter') });
    const summary = el('p', { class: 'search-summary', 'aria-live': 'polite' });
    const tree = el('ul', { role: 'tree', 'aria-label': t('files.tree') });
    const panel = el('section', { class: 'explanation', 'aria-labelledby': 'explanation-title' });
    page.append(search, summary, el('div', { class: 'explorer' }, el('div', { class: 'tree-column' }, tree), panel));

    const items = () => [...tree.querySelectorAll('[role="treeitem"]')];
    const isShown = (li) => {
      for (let p = li.parentElement; p && p !== tree; p = p.parentElement) if (p.hidden) return false;
      return true;
    };
    const setTabStop = (li) => items().forEach((x) => x.setAttribute('tabindex', x === li ? '0' : '-1'));
    const focusItem = (li) => { if (li) { setTabStop(li); li.focus(); } };
    const itemFor = (path) => items().find((x) => x.node.path === path);

    function row(node, level, position, size, everything) {
      const showAll = everything || matches(node.nameWords);
      const children = sortNodes(node).filter((c) => kept(c, showAll));
      const open = Boolean(query) || opened.has(node.path);
      const li = el('li', { role: 'treeitem', 'aria-level': String(level), 'aria-setsize': String(size), 'aria-posinset': String(position) });
      li.node = node;
      li.setAttribute('aria-selected', String(selected === node.path));
      const expandable = node.folder && children.length;
      if (expandable) li.setAttribute('aria-expanded', String(open));
      li.append(el('span', {
        class: 'tree-row',
        onclick: (event) => { event.stopPropagation(); focusItem(li); activate(node); },
      },
      el('span', { class: `tree-chevron${expandable ? '' : ' empty'}`, 'aria-hidden': 'true' }),
      el('code', { class: 'tree-name' }, node.name)));
      if (expandable) {
        const group = el('ul', { role: 'group', hidden: !open });
        children.forEach((child, i) => group.append(row(child, level + 1, i + 1, children.length, showAll)));
        li.append(group);
      }
      return li;
    }

    function renderTree() {
      const top = sortNodes(root).filter((c) => kept(c));
      tree.replaceChildren(...top.map((node, i) => row(node, 1, i + 1, top.length, false)));
      const stop = itemFor(selected) || items()[0];
      if (stop) setTabStop(stop);
      const found = all.filter((node) => matches(node.words)).length;
      summary.textContent = !query ? '' : found ? tn('files.results', found) : t('files.none', { query });
    }

    function renderExplanation() {
      const node = selected ? byPath.get(selected) : null;
      const title = el('h2', { id: 'explanation-title' },
        node ? el('code', {}, node.card ? node.card.path : `${node.path}/`) : t('files.explanation'));
      let body;
      if (!node) body = [el('p', {}, t('files.choose'))];
      else if (node.card) body = [el('p', { class: 'role', html: mdInline(node.card.role) }), content(md(node.card.body))];
      else body = [el('p', {}, t('files.folder', { names: sortNodes(node).map((c) => c.name).join(', ') }))];
      panel.replaceChildren(title, ...body);
      decorate(panel);
    }

    function toggleFolder(node, open) {
      if (open) opened.add(node.path); else opened.delete(node.path);
      renderTree();
      focusItem(itemFor(node.path));
    }

    function activate(node) {
      selected = node.path;
      if (node.folder && node.children.size) {
        if (opened.has(node.path)) opened.delete(node.path); else opened.add(node.path);
      }
      renderTree();
      focusItem(itemFor(node.path));
      renderExplanation();
      history.replaceState(null, '', `#/fichiers/${slugify(node.path)}`);
    }

    tree.addEventListener('keydown', (event) => {
      const item = event.target.closest('[role="treeitem"]');
      if (!item) return;
      const visible = items().filter(isShown);
      const i = visible.indexOf(item);
      const expanded = item.getAttribute('aria-expanded');
      switch (event.key) {
        case 'ArrowDown': focusItem(visible[Math.min(i + 1, visible.length - 1)]); break;
        case 'ArrowUp': focusItem(visible[Math.max(i - 1, 0)]); break;
        case 'Home': focusItem(visible[0]); break;
        case 'End': focusItem(visible[visible.length - 1]); break;
        case 'ArrowRight':
          if (expanded === 'false') toggleFolder(item.node, true);
          else if (expanded === 'true') focusItem(item.querySelector(':scope > ul > [role="treeitem"]'));
          break;
        case 'ArrowLeft':
          if (expanded === 'true') toggleFolder(item.node, false);
          else focusItem(item.parentElement.closest('[role="treeitem"]'));
          break;
        case 'Enter':
        case ' ': activate(item.node); break;
        default: return;
      }
      event.preventDefault();
    });

    search.addEventListener('input', () => { query = search.value.trim(); renderTree(); });
    renderTree();
    renderExplanation();
    return page;
  }

  const notFound = () => el('div', {}, el('h1', {}, t('notFound.title')),
    el('p', {}, `${t('notFound.text')} `, el('a', { href: '#/' }, t('nav.home'))));

  // ---------------------------------------------------------------- Router

  function parseRoute() {
    const parts = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
    if (parts[0] === 'etape' && /^\d+$/.test(parts[1] || '')) return { name: 'etape', n: Number(parts[1]) };
    if (parts[0] === 'fichiers') return { name: 'fichiers', slug: parts[1] || '' };
    if (parts[0] === 'backlog' || parts[0] === 'suivi') return { name: parts[0] };
    if (parts[0] === 'animer' && DojoCloud.isFacilitator()) return { name: 'animer' };
    if (parts[0] === 'animer') return { name: 'missing' };
    return { name: 'home' };
  }

  /** Position of the first card below the header, to stay on it when the language changes. */
  function readingPosition() {
    const cards = [...document.querySelectorAll('main .step-card, main .quiz, main .story')];
    const limit = $('.header').offsetHeight;
    const index = cards.findIndex((c) => c.getBoundingClientRect().bottom > limit);
    return index < 0 || window.scrollY === 0 ? null : { index, top: cards[index].getBoundingClientRect().top };
  }

  let rendering = 0;
  async function route({ keepPosition = false } = {}) {
    const current = parseRoute();
    const ticket = ++rendering;
    const position = keepPosition ? readingPosition() : null;
    renderNav(current);
    renderProgress();
    $('#nav').classList.remove('open');
    $('#menu-button').setAttribute('aria-expanded', 'false');
    const main = $('#main-content');
    let page;
    let title = 'Coding Dojo DevX';
    try {
      if (current.name === 'etape') {
        page = await renderStep(current.n);
        const step = course.steps.find((s) => s.n === current.n);
        if (step) title = `${local(step.short)} · ${title}`;
      } else if (current.name === 'fichiers') {
        page = await renderFiles(current.slug);
        title = `${t('nav.files')} · ${title}`;
      } else if (current.name === 'backlog') {
        page = await renderMarkdownPage('backlog', 'backlog.title');
        title = `${t('nav.backlog')} · ${title}`;
      } else if (current.name === 'animer') {
        page = await renderMarkdownPage('animer', 'facilitate.title');
        title = `${t('nav.facilitate')} · ${title}`;
      } else if (current.name === 'suivi') {
        page = DojoBoard.render({ el, picto, course, t });
        title = `${t('nav.board')} · ${title}`;
      } else if (current.name === 'missing') page = notFound();
      else page = await renderHome();
    } catch (error) {
      page = el('div', {}, el('h1', {}, t('error.title')), el('p', {}, t('error.load', { message: error.message })));
    }
    if (ticket !== rendering) return;
    main.classList.toggle('wide', current.name === 'fichiers' || current.name === 'suivi');
    main.replaceChildren(page);
    document.title = title;
    if (keepPosition) {
      const card = position && main.querySelectorAll('.step-card, .quiz, .story')[position.index];
      if (card) window.scrollBy({ top: card.getBoundingClientRect().top - position.top, behavior: 'instant' });
      return;
    }
    if (!current.slug) window.scrollTo({ top: 0, behavior: 'instant' });
    main.focus({ preventScroll: true });
  }

  // ---------------------------------------------------------------- Start

  let isFocusMode = false;
  const focusLabel = () => { $('#focus-button').textContent = t(isFocusMode ? 'focus.leave' : 'focus.enter'); };

  function initFocusMode() {
    const button = $('#focus-button');
    let fullscreen = false;
    const toggle = async (on) => {
      isFocusMode = on;
      document.body.classList.toggle('focus', on);
      button.setAttribute('aria-pressed', String(on));
      focusLabel();
      try {
        if (on && document.documentElement.requestFullscreen) {
          await document.documentElement.requestFullscreen();
          fullscreen = true;
        } else if (!on && document.fullscreenElement) await document.exitFullscreen();
      } catch (_) { /* refused (iOS): focus mode still applies */ }
      if (!on) fullscreen = false;
    };
    button.addEventListener('click', () => toggle(!isFocusMode));
    document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && fullscreen) toggle(false); });
    document.addEventListener('keydown', (event) => { if (event.key === 'Escape' && isFocusMode) toggle(false); });
  }

  function initFooter() {
    $('#export-button').addEventListener('click', () => DojoBackup.download(state, DojoProfile.active()));
    const input = $('#import-file');
    $('#import-button').addEventListener('click', () => input.click());
    input.addEventListener('change', async () => {
      const [file] = input.files;
      input.value = '';
      if (!file) return;
      try {
        DojoBackup.merge(state, await DojoBackup.read(file));
      } catch (_) {
        alert(t('backup.invalid'));
        return;
      }
      save();
      await route();
      alert(t('backup.imported'));
    });
    $('#delete-button').addEventListener('click', async () => {
      const name = DojoProfile.active();
      if (!confirm(t('footer.confirmDelete', { name }))) return;
      if (DojoCloud.account) {
        try { await DojoCloud.destroy(); } catch (_) { alert(t('cloud.failed')); }
        return;
      }
      DojoProfile.forget(name);
      location.reload();
    });
    $('#reset-button').addEventListener('click', async () => {
      if (!confirm(t('footer.confirmReset'))) return;
      // The shared copy first, or the next synchronisation would bring the progress back.
      if (DojoCloud.account) {
        try { await DojoCloud.reset(); } catch (_) { alert(t('cloud.failed')); return; }
      }
      state = DojoBackup.clean({});
      for (const store of [quizOpen, quizAnswers, quizSubmitted]) Object.keys(store).forEach((k) => delete store[k]);
      persist();
      location.hash = '#/';
      route();
    });
  }

  async function start() {
    const main = $('#main-content');
    try {
      await DojoI18n.load();
      course = await fetchJson('content/parcours.json');
    } catch (error) {
      main.replaceChildren(
        el('h1', {}, 'Contenu indisponible / Content unavailable'),
        el('p', {}, error.message),
        el('p', {}, 'uv run just site → http://localhost:8080'));
      return;
    }
    loadState();
    let ready = false;
    await DojoCloud.start({
      get: () => state,
      set: (next) => { state = next; persist(); if (ready) route({ keepPosition: true }); },
    });
    // Signing in may have selected another profile than the one loaded above.
    loadState();
    ready = true;
    DojoProfile.init();
    DojoSettings.init();
    initFocusMode();
    initFooter();

    $('#menu-button').addEventListener('click', () => {
      const open = $('#nav').classList.toggle('open');
      $('#menu-button').setAttribute('aria-expanded', String(open));
    });
    $('[data-skip]').addEventListener('click', (event) => { event.preventDefault(); main.focus(); });
    document.querySelectorAll('.lang-switch button').forEach((button) => {
      button.addEventListener('click', () => DojoI18n.choose(button.dataset.lang));
    });
    document.addEventListener('dojo:lang', () => {
      focusLabel();
      DojoSettings.render();
      route({ keepPosition: true });
    });
    window.addEventListener('hashchange', () => route());

    // The sticky sidebar and anchors follow the real header height.
    const measure = () => document.documentElement.style.setProperty('--header-h', `${$('.header').offsetHeight}px`);
    measure();
    if ('ResizeObserver' in window) new ResizeObserver(measure).observe($('.header'));
    route();
  }

  start();
})();
