// Accounts and shared progress (Supabase). Without it, or offline, the site keeps working locally.
(() => {
  'use strict';

  const PREFIX = 'dojo-devx-ippon:';
  const FACILITATOR_KEY = `${PREFIX}animateur`;
  const { supabaseUrl, supabaseKey } = window.DojoConfig || {};
  const client = supabaseUrl && supabaseKey && window.supabase
    ? window.supabase.createClient(supabaseUrl, supabaseKey, { auth: { storageKey: `${PREFIX}session` } })
    : null;

  let account = null; // { user, profile } once a participant is signed in
  let store = null;
  let timer = 0;
  let expired = null; // { pseudo, code } of a linked profile whose session ended

  const read = (key) => { try { return JSON.parse(localStorage.getItem(key)); } catch (_) { return null; } };
  const write = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch (_) { /* memory only */ } };
  const remove = (key) => { try { localStorage.removeItem(key); } catch (_) { /* no storage */ } };
  const readLink = () => read(DojoProfile.key('lien'));
  const writeLink = (link) => write(DojoProfile.key('lien'), link);

  const isFacilitator = () => Boolean(read(FACILITATOR_KEY));
  const setFacilitator = (on) => (on ? write(FACILITATOR_KEY, true) : remove(FACILITATOR_KEY));

  /** Key order differs between the browser and the database. */
  const canonical = (value) => JSON.stringify(value, (_, v) => (v && typeof v === 'object' && !Array.isArray(v)
    ? Object.fromEntries(Object.entries(v).sort()) : v));

  async function call(name, args) {
    const { data, error } = await client.rpc(name, args);
    if (error) throw new Error(error.message);
    return data;
  }

  async function session() {
    const { data } = await client.auth.getSession();
    return data.session;
  }

  /** The profile was deleted elsewhere: drop the local copy too. */
  async function gone() {
    DojoProfile.forget(account.profile.pseudo);
    account = null;
    await client.auth.signOut({ scope: 'local' });
    alert(DojoI18n.t('cloud.deleted'));
    location.reload();
  }

  function adopt(state) {
    if (canonical(state) !== canonical(store.get())) store.set(state);
  }

  async function pull() {
    if (!account) return;
    const { data, error } = await client.from('profiles').select('*').eq('user_id', account.user);
    if (error) return;
    const [profile] = data;
    if (!profile) return gone();
    account.profile = profile;
    const link = readLink();
    const server = DojoBackup.clean(profile.state);
    // A reset or another account wins over the local copy; unsent or never linked progress is merged.
    const replaced = link && (link.user !== account.user || link.generation !== profile.generation);
    const merge = !replaced && (!link || link.dirty);
    if (merge) DojoBackup.merge(server, store.get());
    const dirty = merge && canonical(server) !== canonical(DojoBackup.clean(profile.state));
    writeLink({ user: account.user, generation: profile.generation, dirty });
    adopt(server);
    if (dirty) await flush();
  }

  async function flush() {
    clearTimeout(timer);
    const link = account && readLink();
    if (!link?.dirty) return true;
    const sent = canonical(store.get());
    let rows;
    try {
      rows = await call('save_progress', { known_generation: link.generation, new_state: DojoBackup.clean(store.get()) });
    } catch (_) {
      return false; // offline: sent again at the next change or page load
    }
    const [profile] = rows;
    if (!profile) { await gone(); return false; }
    account.profile = profile;
    if (profile.generation !== link.generation) {
      writeLink({ user: account.user, generation: profile.generation, dirty: false });
      adopt(DojoBackup.clean(profile.state));
    } else writeLink({ ...link, dirty: canonical(store.get()) !== sent });
    return true;
  }

  function changed() {
    const link = account && readLink();
    if (!link) return;
    writeLink({ ...link, dirty: true });
    clearTimeout(timer);
    timer = setTimeout(flush, 1200);
  }

  async function reset() {
    await call('reset_progress', { profile_id: account.profile.id });
    account.profile.generation += 1;
    writeLink({ user: account.user, generation: account.profile.generation, dirty: false });
  }

  async function checkFacilitator() {
    if (!(await session())) { setFacilitator(false); return; }
    const { data, error } = await client.rpc('is_facilitator');
    if (!error) setFacilitator(data); // offline: keep what was last known
  }

  async function restore() {
    const current = await session();
    if (current && !current.user.is_anonymous) {
      // Known from this browser, so the page does not depend on the server answering.
      if (readLink()?.user === current.user.id) {
        account = { user: current.user.id, profile: { pseudo: DojoProfile.active() } };
      }
      await checkFacilitator();
      const { data } = await client.from('profiles').select('*').eq('user_id', current.user.id);
      // No profile but a linked local copy: the account was deleted while this session was still open.
      const pseudo = data?.[0]?.pseudo ?? (!data || account ? DojoProfile.active() : null);
      if (pseudo) {
        DojoProfile.choose(pseudo);
        account = { user: current.user.id, profile: data?.[0] ?? { pseudo } };
        await pull();
      }
      return;
    }
    if (!current && readLink()) expired = { pseudo: DojoProfile.active(), code: read(DojoProfile.key('promo')) || '' };
    await checkFacilitator();
  }

  /** stored: { get, set } over the progress of the active profile. */
  async function start(stored) {
    store = stored;
    if (!client) return;
    const restored = restore().catch(() => { /* unreachable: local mode */ });
    await Promise.race([restored, new Promise((resolve) => { setTimeout(resolve, 2500); })]);
    document.addEventListener('visibilitychange', () => (document.hidden ? flush() : pull()));
    window.addEventListener('online', () => flush());
  }

  /** The technical address of an account: never shown, no message is ever sent to it. */
  async function address(code, pseudo) {
    const bytes = new TextEncoder().encode(`${code}\n${pseudo.normalize('NFC').toLocaleLowerCase('fr')}`);
    const digest = await crypto.subtle.digest('SHA-256', bytes);
    const hex = [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
    return `p-${hex.slice(0, 32)}@dojo.invalid`;
  }

  /** Signs in or creates the account, then reloads. Throws an Error whose message is an i18n key. */
  async function enter({ code, pseudo, password, create }) {
    const invitation = code.trim().toUpperCase();
    const name = DojoProfile.clean(pseudo);
    if (!name) throw new Error('profile.empty');
    if (password.length < 8) throw new Error('cloud.weak');
    let cohort;
    try { cohort = await call('cohort_name', { invitation }); } catch (_) { throw new Error('cloud.offline'); }
    if (!cohort) throw new Error('cloud.unknownCohort');
    const credentials = { email: await address(invitation, name), password };
    const { error } = await (create ? client.auth.signUp(credentials) : client.auth.signInWithPassword(credentials));
    if (error) {
      if (error.code === 'user_already_exists') throw new Error('cloud.taken');
      if (error.code === 'invalid_credentials') throw new Error('cloud.badLogin');
      throw new Error(error.status === 429 ? 'cloud.tooMany' : 'cloud.offline');
    }
    let profile;
    try {
      profile = await call('join_cohort', { invitation, nickname: name });
    } catch (failure) {
      await client.auth.signOut({ scope: 'local' });
      throw new Error(failure.message === 'pseudo_taken' ? 'cloud.taken' : 'cloud.offline');
    }
    setFacilitator(false);
    DojoProfile.choose(profile.pseudo);
    write(DojoProfile.key('promo'), invitation);
    if (!readLink()) writeLink({ user: profile.user_id, generation: profile.generation, dirty: true });
    location.reload();
  }

  async function leave() {
    if (!(await flush()) && !confirm(DojoI18n.t('cloud.unsent'))) return;
    const { pseudo } = account.profile;
    account = null;
    await client.auth.signOut({ scope: 'local' });
    setFacilitator(false);
    DojoProfile.forget(pseudo);
    location.reload();
  }

  /** Deletes the account on the server first: nothing is lost locally if that fails. */
  async function destroy() {
    await call('delete_account', { profile_id: account.profile.id });
    const { pseudo } = account.profile;
    account = null;
    await client.auth.signOut({ scope: 'local' });
    setFacilitator(false);
    DojoProfile.forget(pseudo);
    location.reload();
  }

  async function claim(code) {
    if (!(await session())) {
      const { error } = await client.auth.signInAnonymously();
      if (error) throw new Error(error.message);
    }
    const granted = await call('claim_facilitator', { attempt: code });
    setFacilitator(granted);
    return granted;
  }

  async function release() {
    const current = await session();
    await call('release_facilitator');
    setFacilitator(false);
    if (current?.user.is_anonymous) await client.auth.signOut({ scope: 'local' });
  }

  window.DojoCloud = {
    enabled: Boolean(client),
    client,
    call,
    start,
    changed,
    reset,
    enter,
    leave,
    destroy,
    claim,
    release,
    isFacilitator,
    get account() { return account; },
    get expired() { return expired; },
  };
})();
