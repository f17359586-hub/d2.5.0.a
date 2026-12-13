(() => {
const A = window.Android;
const rd = (n, d) => { try { return JSON.parse(A.read(n)) || d; } catch (e) { return d; } };
const wr = (n, o) => A.write(n, JSON.stringify(o));
const sha = async (s) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)))].map((x) => x.toString(16).padStart(2, '0')).join('');
const wait = (f) => new Promise((r) => { window.__done = r; f(); });
const pack = async (data, meta) => { const inner = JSON.stringify({ meta, data }); return { format: 'billiard-suite-backup', v: 1, created: new Date().toISOString(), sha: await sha(inner), inner }; };
const unpack = async (o) => { if (!o || o.format !== 'billiard-suite-backup' || !o.inner || await sha(o.inner) !== o.sha) throw 0; return JSON.parse(o.inner); };
const cfg = () => ({ name: 'Billiard Suite', a: '#a78bfa', b: '#6366f1', bg: '#0a0b12', zoom: 1, sec: 30, mirror: '', icon: '', ...rd('config.json', {}) });
const zoom = (c) => { A.zoom(Math.round(c.zoom * 100)); return c; };
const out = (name, type, text) => wait(() => A.save(name, type, text));
let picked = null;
window.bridge = {
  autosave: async (d, m, t) => wr(t ? t + '.json' : 'latest.json', await pack(d, m)),
  loadLatest: async () => { try { return await unpack(rd('latest.json', null)); } catch (e) { return null; } },
  cfg: async () => zoom(cfg()),
  setCfg: async (p) => { wr('config.json', { ...cfg(), ...p }); return zoom(cfg()); },
  saveBackup: async (d, m) => ({ ok: !!await out(`billiard-data-${new Date().toISOString().slice(0, 10)}.json`, 'application/json', JSON.stringify(await pack(d, m))) }),
  saveCsv: async (t) => !!await out('history.csv', 'text/csv', '\ufeff' + t),
  pickBackup: async () => {
    const b = await wait(() => A.open('*/*'));
    if (!b) return null;
    try { picked = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(b), (c) => c.charCodeAt(0)))); } catch (e) { return { err: 'format' }; }
    return picked.format === 'billiard-suite-backup' && picked.inner ? { path: 'file', enc: false } : { err: 'format' };
  },
  readBackup: async () => { try { return { ok: true, obj: await unpack(picked) }; } catch (e) { return { err: 'checksum' }; } },
  pickIcon: async () => {
    const b = await wait(() => A.open('image/*'));
    if (!b) return null;
    const i = new Image(); i.src = 'data:image/png;base64,' + b; await i.decode();
    const c = document.createElement('canvas'); c.width = c.height = 256; c.getContext('2d').drawImage(i, 0, 0, 256, 256); return c.toDataURL();
  },
  pickDir: async () => null,
  sec: async () => ({ pin: !!rd('security.json', {}).hash, lockMin: 0 }),
  checkPin: async (p) => { const c = rd('security.json', {}); return { ok: !c.hash || await sha(c.salt + p) === c.hash }; },
  setPin: async (o, n) => {
    const c = rd('security.json', {});
    if (c.hash && await sha(c.salt + o) !== c.hash) return { ok: false };
    const salt = String(Math.random());
    wr('security.json', n ? { salt, hash: await sha(salt + n) } : {}); return { ok: true };
  },
  version: async () => '2.5.0', openFolder: async () => {}, onMenu: () => {}
};
addEventListener('DOMContentLoaded', () => {
  const s = document.createElement('style');
  s.textContent = `button[onclick*=pickDir]{display:none!important}
@media(max-width:800px){body{flex-direction:column-reverse}main{min-height:0}aside{width:100%!important;flex-direction:row!important;padding:6px!important;border:0!important;overflow-x:auto;flex:none}.logo,.ver,.sp,.st{display:none!important}nav{display:flex;gap:4px}nav button{width:auto!important;white-space:nowrap;font-size:12px;padding:10px!important}.g4{grid-template-columns:1fr 1fr}.g2{grid-template-columns:1fr}.pg{padding:14px}.md{min-width:0!important;width:90vw}.subt{overflow-x:auto;padding:0 8px!important}.subt button{flex:none}}`;
  document.head.appendChild(s);
});
})();
