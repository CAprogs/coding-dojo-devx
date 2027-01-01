// Font sizes, stored per browser (a reading preference follows the screen, not the person).
(() => {
  'use strict';

  const STORE_KEY = 'dojo-devx-ippon:reglages';
  const SETTINGS = [
    { id: 'text', variable: '--t-text', values: [16, 18, 20, 24], fallback: 18 },
    { id: 'code', variable: '--t-code', values: [14, 15, 17, 19], fallback: 15 },
    { id: 'nav', variable: '--t-nav', values: [14, 16, 18, 20], fallback: 16 },
    { id: 'tree', variable: '--t-tree', values: [13, 15, 17, 19], fallback: 15 },
  ];

  function read() {
    let stored = {};
    try { stored = JSON.parse(localStorage.getItem(STORE_KEY)) || {}; } catch (_) { /* defaults */ }
    return Object.fromEntries(SETTINGS.map((s) => [s.id, s.values.includes(stored[s.id]) ? stored[s.id] : s.fallback]));
  }

  let current = read();
  const apply = () => SETTINGS.forEach((s) => document.documentElement.style.setProperty(s.variable, `${current[s.id]}px`));
  const save = () => { try { localStorage.setItem(STORE_KEY, JSON.stringify(current)); } catch (_) { /* this page only */ } };
  apply();

  function render() {
    const fields = document.getElementById('settings-fields');
    fields.replaceChildren(...SETTINGS.map((setting) => {
      const fieldset = document.createElement('fieldset');
      fieldset.className = 'setting';
      const legend = document.createElement('legend');
      legend.textContent = DojoI18n.t(`settings.${setting.id}`);
      fieldset.append(legend);
      for (const value of setting.values) {
        const input = document.createElement('input');
        input.type = 'radio';
        input.name = `setting-${setting.id}`;
        input.checked = current[setting.id] === value;
        input.addEventListener('change', () => { current[setting.id] = value; apply(); save(); });
        const label = document.createElement('label');
        label.append(input, ` ${value} px${value === setting.fallback ? ` ${DojoI18n.t('settings.default')}` : ''}`);
        fieldset.append(label);
      }
      return fieldset;
    }));
  }

  function init() {
    const dialog = document.getElementById('settings-dialog');
    document.getElementById('settings-button').addEventListener('click', () => { render(); dialog.showModal(); });
    document.getElementById('settings-close').addEventListener('click', () => dialog.close());
    document.getElementById('settings-default').addEventListener('click', () => {
      current = Object.fromEntries(SETTINGS.map((s) => [s.id, s.fallback]));
      apply();
      save();
      render();
    });
  }

  window.DojoSettings = { init, render };
})();
