// Interface language: ?lang=, then the stored choice, then the browser language.
(() => {
  'use strict';

  const STORE_KEY = 'dojo-devx-ippon:lang';
  const LANGUAGES = ['fr', 'en'];
  let lang = null;
  let strings = {};

  const remember = (value) => { try { localStorage.setItem(STORE_KEY, value); } catch (_) { /* no storage */ } };

  function initialLanguage() {
    const fromUrl = new URLSearchParams(location.search).get('lang');
    if (LANGUAGES.includes(fromUrl)) { remember(fromUrl); return fromUrl; }
    let stored = null;
    try { stored = localStorage.getItem(STORE_KEY); } catch (_) { /* no storage */ }
    if (LANGUAGES.includes(stored)) return stored;
    return /^fr/i.test(navigator.language || '') ? 'fr' : 'en';
  }

  function t(key, params = {}) {
    const text = strings[key] ?? key;
    return text.replace(/\{(\w+)\}/g, (match, name) => params[name] ?? match);
  }

  /** Plural-aware lookup: "key.one" or "key.other", following the rules of the current language. */
  const tn = (key, count, params = {}) => {
    const form = new Intl.PluralRules(lang).select(count) === 'one' ? 'one' : 'other';
    return t(`${key}.${form}`, { count, ...params });
  };

  function apply(root = document) {
    root.querySelectorAll('[data-i18n]').forEach((node) => { node.textContent = t(node.dataset.i18n); });
    root.querySelectorAll('[data-i18n-aria-label]').forEach((node) => { node.setAttribute('aria-label', t(node.dataset.i18nAriaLabel)); });
    document.querySelectorAll('.lang-switch button').forEach((button) => {
      button.setAttribute('aria-pressed', String(button.dataset.lang === lang));
    });
  }

  async function load(value = lang ?? initialLanguage()) {
    const response = await fetch(`i18n/${value}.json`, { cache: 'no-cache' });
    if (!response.ok) throw new Error(`i18n/${value}.json: HTTP ${response.status}`);
    strings = await response.json();
    lang = value;
    document.documentElement.lang = value;
    apply();
  }

  async function choose(value) {
    if (!LANGUAGES.includes(value) || value === lang) return;
    await load(value);
    remember(value);
    const url = new URL(location.href);
    if (url.searchParams.has('lang')) {
      url.searchParams.set('lang', value);
      history.replaceState(null, '', url);
    }
    document.dispatchEvent(new CustomEvent('dojo:lang'));
  }

  window.DojoI18n = { load, choose, apply, t, tn, get lang() { return lang; } };
})();
