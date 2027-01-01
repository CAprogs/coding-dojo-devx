// Progress as a .json file: the bridge between GitHub Pages and a local copy of the site.
(() => {
  'use strict';

  const APP = 'coding-dojo-devx';
  const VERSION = 1;
  const MAX_BYTES = 100_000;
  const isRecord = (value) => Boolean(value) && typeof value === 'object' && !Array.isArray(value);

  const flags = (source, pattern) => Object.fromEntries(
    Object.entries(isRecord(source) ? source : {}).filter(([key, value]) => pattern.test(key) && value === true));

  /** Keeps only the known shape: anything else in a stored or imported state is dropped. */
  function clean(source) {
    const raw = isRecord(source) ? source : {};
    const quiz = Object.entries(isRecord(raw.quiz) ? raw.quiz : {})
      .filter(([key, value]) => /^\d{1,2}$/.test(key) && isRecord(value) && value.passed === true)
      .map(([key, value]) => [key, { passed: true, at: typeof value.at === 'string' ? value.at.slice(0, 40) : '' }]);
    return {
      steps: flags(raw.steps, /^s\d{1,2}-\d{1,2}$/),
      quiz: Object.fromEntries(quiz),
      unlocked: flags(raw.unlocked, /^\d{1,2}$/),
    };
  }

  function download(state, profile) {
    const now = new Date();
    const data = { app: APP, version: VERSION, profil: profile, exportedAt: now.toISOString(), state: clean(state) };
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
    const slug = (profile || 'participant').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '') || 'participant';
    const link = document.createElement('a');
    link.href = url;
    link.download = `dojo-devx-${slug}-${now.toISOString().slice(0, 10)}.json`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function read(file) {
    if (file.size > MAX_BYTES) throw new Error('too large');
    const data = JSON.parse(await file.text());
    if (!isRecord(data) || data.app !== APP || data.version !== VERSION || !isRecord(data.state)) throw new Error('unknown format');
    return clean(data.state);
  }

  /** Union of both progressions: importing never removes anything. */
  function merge(target, source) {
    Object.assign(target.steps, source.steps);
    Object.assign(target.unlocked, source.unlocked);
    for (const [step, result] of Object.entries(source.quiz)) target.quiz[step] ||= result;
  }

  window.DojoBackup = { clean, download, read, merge };
})();
