// Progress board of a cohort; the facilitator also manages cohorts and participants from it.
(() => {
  'use strict';

  const REFRESH_MS = 15_000;
  let selected = null;

  function render({ el, picto, course, t }) {
    const cloud = window.DojoCloud;
    const facilitator = cloud.isFacilitator();
    const page = el('div');
    page.append(el('h1', {}, t('board.title')));
    if (!cloud.enabled || (!cloud.account && !facilitator)) {
      page.append(el('p', {}, t('board.signIn')));
      return page;
    }

    const message = el('p', { class: 'board-message', role: 'status' });
    const toolbar = el('div', { class: 'board-toolbar' });
    const table = el('div', { class: 'scroll-x', role: 'region', tabindex: '0', 'aria-label': t('table.label') });
    page.append(toolbar, message, table);

    async function act(question, action) {
      if (question && !confirm(question)) return;
      try {
        await action();
        message.textContent = t('board.done');
      } catch (_) {
        message.textContent = t('board.failed');
      }
      await refresh();
    }
    const button = (label, handler, classes = 'link-button') => el('button', { type: 'button', class: classes, onclick: handler }, label);

    function renderToolbar(cohorts) {
      const cohort = cohorts.find((c) => c.id === selected);
      if (!facilitator) {
        toolbar.replaceChildren(el('p', {}, cohort ? `${t('board.cohort')} : ${cohort.name}` : ''));
        return;
      }
      const select = el('select', { id: 'board-cohort', onchange: (event) => { selected = event.target.value; refresh(); } },
        cohorts.map((c) => el('option', { value: c.id, selected: c.id === selected }, `${c.name} (${c.code})`)));
      const name = el('input', { id: 'board-new', type: 'text', maxlength: '80', required: true });
      const create = el('form', {
        onsubmit: (event) => {
          event.preventDefault();
          act(null, async () => { selected = (await cloud.call('create_cohort', { cohort_name: name.value })).id; name.value = ''; });
        },
      }, el('label', { for: 'board-new' }, t('board.newCohort')), name, el('button', { class: 'button', type: 'submit' }, t('board.create')));
      const actions = el('div', { class: 'actions' });
      if (cohort) {
        const link = `${location.origin}${location.pathname}?promo=${cohort.code}`;
        actions.append(
          button(t('board.copyLink'), () => navigator.clipboard.writeText(link)
            .then(() => { message.textContent = t('board.copied'); }, () => { message.textContent = link; }), 'button outline'),
          button(t('board.deleteCohort'), () => act(t('board.confirmCohort', { name: cohort.name }), async () => {
            await cloud.call('delete_cohort', { cohort_id: cohort.id });
            selected = null;
          })));
      }
      const kept = [];
      if (cohorts.length) kept.push(el('div', {}, el('label', { for: 'board-cohort' }, t('board.cohort')), select), actions);
      // The creation form is rebuilt only once: a refresh must not erase what is being typed.
      const current = toolbar.querySelector('form') || create;
      toolbar.replaceChildren(...kept, current);
    }

    function manage(row) {
      const buttons = {
        reset: () => act(t('board.confirmReset', { name: row.pseudo }),
          () => cloud.call('reset_progress', { profile_id: row.id })),
        password: () => {
          const password = prompt(t('board.newPassword', { name: row.pseudo }));
          if (password === null) return;
          act(null, () => cloud.call('set_participant_password', { profile_id: row.id, new_password: password }));
        },
        delete: () => act(t('board.confirmDelete', { name: row.pseudo }),
          () => cloud.call('delete_account', { profile_id: row.id })),
      };
      return el('td', { class: 'board-actions' }, Object.entries(buttons).map(([name, handler]) => {
        const node = button(t(`board.${name}`), handler);
        node.dataset.key = `${row.id}:${name}`;
        return node;
      }));
    }

    function cell(state, n) {
      const done = Boolean(state.quiz[n]?.passed);
      const started = Object.keys(state.steps).some((key) => key.startsWith(`s${n}-`));
      if (!done && !started) return el('td', {}, el('span', { class: 'sr-only' }, t('board.notStarted')), '·');
      return el('td', {}, picto(done ? 'done' : 'open'), el('span', { class: 'sr-only' }, t(done ? 'status.done' : 'board.started')));
    }

    let drawn = '';
    function renderTable(rows) {
      const next = JSON.stringify(rows);
      if (next === drawn) return;
      drawn = next;
      const focused = table.contains(document.activeElement) ? document.activeElement.dataset.key : null;
      if (!rows.length) {
        table.replaceChildren(el('p', {}, t('board.empty')));
        return;
      }
      const date = new Intl.DateTimeFormat(DojoI18n.lang, { dateStyle: 'short', timeStyle: 'short' });
      const head = el('tr', {}, el('th', { scope: 'col' }, t('board.participant')),
        course.steps.map((step) => el('th', { scope: 'col' }, String(step.n))),
        el('th', { scope: 'col' }, t('board.passed')), el('th', { scope: 'col' }, t('board.updated')),
        facilitator ? el('th', { scope: 'col', class: 'board-actions' }, t('board.actions')) : null);
      const body = rows.map((row) => {
        const state = DojoBackup.clean(row.state);
        return el('tr', { class: row.user_id === cloud.account?.user ? 'self' : false },
          el('th', { scope: 'row' }, row.pseudo),
          course.steps.map((step) => cell(state, step.n)),
          el('td', {}, `${course.steps.filter((step) => state.quiz[step.n]?.passed).length}/${course.steps.length}`),
          el('td', {}, date.format(new Date(row.updated_at))),
          facilitator ? manage(row) : null);
      });
      table.replaceChildren(el('table', { class: 'board' }, el('thead', {}, head), el('tbody', {}, body)));
      if (focused) table.querySelector(`[data-key="${focused}"]`)?.focus({ preventScroll: true });
    }

    async function refresh() {
      const cohorts = await cloud.client.from('cohorts').select('*').order('created_at', { ascending: false });
      if (cohorts.error) { message.textContent = t('board.failed'); return; }
      if (!cohorts.data.some((c) => c.id === selected)) selected = cohorts.data[0]?.id ?? null;
      renderToolbar(cohorts.data);
      if (!selected) { drawn = ''; table.replaceChildren(el('p', {}, t('board.noCohort'))); return; }
      const rows = await cloud.client.from('profiles').select('*').eq('cohort_id', selected).order('pseudo');
      if (rows.error) { message.textContent = t('board.failed'); return; }
      renderTable(rows.data);
    }

    refresh();
    let shown = false;
    const interval = setInterval(() => {
      if (page.isConnected) { shown = true; if (!document.hidden && document.activeElement?.tagName !== 'SELECT') refresh(); }
      else if (shown) clearInterval(interval);
    }, REFRESH_MS);
    return page;
  }

  window.DojoBoard = { render };
})();
