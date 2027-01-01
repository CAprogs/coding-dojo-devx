// A first name or nickname, kept in this browser only, so several people can share one machine.
(() => {
  'use strict';

  const PREFIX = 'dojo-devx-ippon:';
  const ACTIVE_KEY = `${PREFIX}profil-actif`;
  const LIST_KEY = `${PREFIX}profils`;
  const MAX_LENGTH = 40;
  const $ = (id) => document.getElementById(id);

  function read(key, fallback) {
    try {
      const value = JSON.parse(localStorage.getItem(key));
      return value == null ? fallback : value;
    } catch (_) {
      return fallback;
    }
  }

  const write = (key, value) => {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (_) { /* the site works without storage */ }
  };

  const clean = (name) => String(name || '').replace(/\s+/g, ' ').trim().slice(0, MAX_LENGTH);
  const identifier = (name) => clean(name).toLocaleLowerCase('fr');
  const profiles = () => {
    const list = read(LIST_KEY, []);
    return Array.isArray(list) ? list.filter((name) => typeof name === 'string' && name) : [];
  };

  function active() {
    const name = read(ACTIVE_KEY, null);
    return typeof name === 'string' && clean(name) ? clean(name) : null;
  }

  /** Storage key of some data of the active profile, e.g. key('v1') → "dojo-devx-ippon:v1:alex". */
  function key(base) {
    const name = active();
    return PREFIX + base + (name ? `:${identifier(name)}` : '');
  }

  function choose(name) {
    const proper = clean(name);
    if (!proper) return false;
    const list = profiles();
    const existing = list.find((other) => identifier(other) === identifier(proper));
    if (!existing) write(LIST_KEY, [...list, proper]);
    write(ACTIVE_KEY, existing || proper);
    return true;
  }

  function forget(name) {
    const id = identifier(name);
    write(LIST_KEY, profiles().filter((other) => identifier(other) !== id));
    try {
      for (const base of ['v1', 'lien', 'promo']) localStorage.removeItem(`${PREFIX}${base}:${id}`);
      if (identifier(active()) === id) localStorage.removeItem(ACTIVE_KEY);
    } catch (_) { /* no storage */ }
  }

  let accountMode = false;

  function setMode(account) {
    accountMode = account;
    const t = DojoI18n.t;
    $('profile-account').hidden = !account;
    $('profile-create').hidden = !account;
    $('profile-existing-block').hidden = account || !profiles().length;
    for (const [id, key] of [
      ['profile-submit', account ? 'profile.signIn' : 'profile.submit'],
      ['profile-mode', account ? 'profile.withoutAccount' : 'profile.withAccount'],
      ['profile-local', account ? 'profile.shared' : 'profile.local'],
    ]) {
      $(id).dataset.i18n = key;
      $(id).textContent = t(key);
    }
    $('profile-message').textContent = '';
  }

  async function signIn(create) {
    const message = $('profile-message');
    message.textContent = DojoI18n.t('cloud.wait');
    try {
      await DojoCloud.enter({
        code: $('profile-code').value, pseudo: $('profile-name').value, password: $('profile-password').value, create,
      });
    } catch (error) {
      message.textContent = DojoI18n.t(error.message);
    }
  }

  function submit(name) {
    if (!choose(name)) {
      $('profile-message').textContent = DojoI18n.t('profile.empty');
      $('profile-name').focus();
      return;
    }
    location.reload();
  }

  function open() {
    const dialog = $('profile-dialog');
    if (typeof dialog.showModal !== 'function') return;
    const list = profiles();
    $('profile-existing').replaceChildren(...list.map((name) => {
      const item = document.createElement('li');
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'button outline';
      button.textContent = name;
      button.addEventListener('click', () => submit(name));
      item.append(button);
      return item;
    }));
    $('profile-close').hidden = !active();
    $('profile-mode').hidden = !DojoCloud.enabled;
    $('profile-facilitator').hidden = !DojoCloud.enabled;
    const invitation = new URLSearchParams(location.search).get('promo') || '';
    $('profile-name').value = '';
    $('profile-code').value = invitation;
    $('profile-password').value = '';
    setMode(DojoCloud.enabled && Boolean(invitation));
    dialog.showModal();
    $('profile-name').focus();
  }

  function init() {
    const dialog = $('profile-dialog');
    $('profile-form').addEventListener('submit', (event) => {
      event.preventDefault();
      if (accountMode) signIn(false); else submit($('profile-name').value);
    });
    $('profile-create').addEventListener('click', () => signIn(true));
    $('profile-mode').addEventListener('click', () => setMode(!accountMode));
    $('profile-facilitator').addEventListener('click', () => { dialog.close(); $('settings-button').click(); });
    $('profile-close').addEventListener('click', () => dialog.close());
    dialog.addEventListener('cancel', (event) => { if (!active()) event.preventDefault(); });
    const account = DojoCloud.account;
    $('profile-change').addEventListener('click', () => (account ? DojoCloud.leave() : open()));
    $('delete-button').hidden = !active();
    if (account) {
      $('profile-change').dataset.i18n = 'profile.signOut';
      $('footer-saved').dataset.i18n = 'footer.synced';
      DojoI18n.apply();
    }
    if (active()) {
      $('profile-name-shown').textContent = active();
      $('profile-badge').hidden = false;
    }
    // A projected screen (?projection=1) needs no profile.
    const params = new URLSearchParams(location.search);
    const invited = DojoCloud.enabled && params.has('promo') && !account;
    const expired = DojoCloud.expired;
    if (invited || expired || (!active() && !params.has('projection') && !DojoCloud.isFacilitator())) open();
    if (expired) {
      setMode(true);
      $('profile-name').value = expired.pseudo;
      $('profile-code').value = expired.code;
      $('profile-message').textContent = DojoI18n.t('cloud.expired');
    }
  }

  window.DojoProfile = { active, clean, choose, forget, key, open, init };
})();
