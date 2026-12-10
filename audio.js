/* Audio engine: UI clicks, alarms, built-in + custom ringtones. */
const Sfx = (() => {
  const BUILTIN = [
    ['alarm-acapella', 'Acapella'], ['alarm-boom', 'Boom'], ['alarm-danger', 'Danger'],
    ['alarm-faaah', 'Faaah'], ['alarm-stinger', 'Stinger']
  ];
  const MAX_BYTES = 3 * 1024 * 1024;
  let ctx = null, master = null, volume = 0.7, muted = false, current = null;
  const buffers = new Map();

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC(); master = ctx.createGain(); master.connect(ctx.destination); setVolume(volume);
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }
  function setVolume(v) { volume = Math.min(1, Math.max(0, v)); if (master) master.gain.value = muted ? 0 : volume; }
  function setMuted(m) { muted = !!m; setVolume(volume); }

  /* IndexedDB store for custom ringtones (Blob + name). */
  const db = () => new Promise((res, rej) => {
    const r = indexedDB.open('pomo-audio', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('tones', { keyPath: 'id' });
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  });
  const tx = async (mode, fn) => { const d = await db(); return new Promise((res, rej) => { const t = d.transaction('tones', mode), q = fn(t.objectStore('tones')); t.oncomplete = () => res(q.result); t.onerror = () => rej(t.error); }); };
  const listCustom = () => tx('readonly', s => s.getAll()).then(a => a.map(({ id, name }) => ({ id, name }))).catch(() => []);
  const removeCustom = id => { buffers.delete(id); return tx('readwrite', s => s.delete(id)); };

  async function addCustom(file) {
    if (!file || !/^audio\//.test(file.type) && !/\.(mp3|wav|ogg|m4a|aac|flac|webm)$/i.test(file.name)) throw new Error('Choose an audio file (mp3, wav, ogg, m4a).');
    if (file.size > MAX_BYTES) throw new Error('That file is over 3 MB. Try a shorter clip.');
    const c = ensure(); if (!c) throw new Error('Audio is not supported in this browser.');
    const data = await file.arrayBuffer();
    let buf; try { buf = await c.decodeAudioData(data.slice(0)); } catch { throw new Error('That file could not be decoded as audio.'); }
    if (buf.duration > 60) throw new Error('Ringtones can be up to 60 seconds.');
    const id = 'custom:' + Date.now();
    await tx('readwrite', s => s.put({ id, name: file.name.replace(/\.[^.]+$/, '').slice(0, 40), data }));
    buffers.set(id, buf); return id;
  }

  const pending = new Map();
  let warned = false;
  function fail(msg) { if (warned) return; warned = true; setTimeout(() => { warned = false; }, 8000); api.onError && api.onError(msg); }
  function load(id) {
    if (buffers.has(id)) return Promise.resolve(buffers.get(id));
    if (!pending.has(id)) pending.set(id, fetchBuffer(id).finally(() => pending.delete(id)));
    return pending.get(id);
  }
  async function fetchBuffer(id) {
    const c = ensure(); if (!c) return null;
    let data;
    if (id.startsWith('custom:')) { const rec = await tx('readonly', s => s.get(id)); if (!rec) return null; data = rec.data.slice(0); }
    else if (window.SOUND_DATA && window.SOUND_DATA[id]) { data = Uint8Array.from(atob(window.SOUND_DATA[id]), ch => ch.charCodeAt(0)).buffer; }
    else { const r = await fetch(`sounds/${id}.mp3`); if (!r.ok) return null; data = await r.arrayBuffer(); }
    const buf = await c.decodeAudioData(data); buffers.set(id, buf); return buf;
  }

  async function play(id, { gain = 1, stopPrevious = false } = {}) {
    try {
      if (stopPrevious) stop();
      const c = ensure(); if (!c) { fail('Audio is not supported in this browser.'); return; }
      if (muted) { if (stopPrevious) fail('Sounds are muted. Use the speaker icon in the header to unmute.'); return; }
      if (c.state !== 'running') {
        await Promise.race([c.resume(), new Promise(r => setTimeout(r, 400))]);
        if (c.state !== 'running') { fail('Your browser is blocking sound. Click anywhere on the page, then try again.'); return; }
      }
      const buf = await load(id); if (!buf) { fail('That sound could not be loaded.'); return; }
      const src = c.createBufferSource(), g = c.createGain();
      src.buffer = buf; g.gain.value = gain; src.connect(g); g.connect(master); src.start();
      if (stopPrevious) current = src; src.onended = () => { if (current === src) current = null; };
      return src;
    } catch (e) { fail('That sound could not be played.'); }
  }
  const stop = () => { try { current?.stop(); } catch {} current = null; };
  const click = () => play('click', { gain: 1 });
  /* Subtle tick for the optional ticking sound, synthesized to avoid a file. */
  function tick() {
    const c = ensure(); if (!c || muted) return;
    const o = c.createOscillator(), g = c.createGain(); o.frequency.value = 1100; o.connect(g); g.connect(master);
    g.gain.setValueAtTime(0.04, c.currentTime); g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + 0.04); o.start(); o.stop(c.currentTime + 0.05);
  }
  function preload(ids) { ids.forEach(i => load(i).catch(() => {})); }

  const api = { onError: null, BUILTIN, ensure, setVolume, setMuted, play, stop, click, tick, preload, listCustom, addCustom, removeCustom };
  return api;
})();
