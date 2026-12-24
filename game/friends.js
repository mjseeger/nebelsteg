/* Nebelsteg – Freunde. Jeder Spieler hat einen festen Freundescode. Solange das Spiel läuft, ist er darunter erreichbar.
   Status und Profil bekommen nur Leute, die man angenommen hat. Alles liegt nur auf den Geräten der Spieler. */
'use strict';
const Friends = (() => {
  const PRE = 'nebelsteg-f-', RE = /^[A-Z0-9]{8}$/;
  let env, peer = null, state = 'aus', open = null, timer = 0, retry = 0;
  const live = new Map(), $ = id => document.getElementById(id);
  const list = () => env.cfg.friends || (env.cfg.friends = []), reqs = () => env.cfg.freqs || (env.cfg.freqs = []);
  const int = (v, a, b) => Math.max(a, Math.min(b, Math.round(+v) || 0)), name = v => String(v || 'Spieler').slice(0, 14);
  /* Fremde Angaben nie ungeprüft übernehmen */
  const clean = p => !p || typeof p !== 'object' ? null : { n: name(p.n), tp: int(p.tp, -999999, 999999), bp: int(p.bp, 0, 999999), bw: int(p.bw, 0, 999999), bl: int(p.bl, 0, 999999), c: int(p.c, 0, Sim.CH.length - 1), sk: int(p.sk, 0, 3), st: ['menu', 'lobby', 'game'].includes(p.st) ? p.st : 'menu', room: /^[A-Z0-9]{5}$/.test(p.room) ? p.room : '' };
  const codeOf = id => { const c = String(id).startsWith(PRE) ? String(id).slice(PRE.length).toUpperCase() : ''; return RE.test(c) ? c : ''; };
  const find = c => list().find(f => f.c === c);
  function store(f, p) { f.p = { ...p, room: '' }; f.n = p.n; f.ok = 1; env.save(); }
  function accepted(c, p) { let f = find(c); if (!f) list().push(f = { c }); env.cfg.freqs = reqs().filter(r => r.c !== c); store(f, p); live.set(c, { on: true, p, at: Date.now() }); }
  function incoming(conn) {
    const c = codeOf(conn.peer); if (!c) return conn.close();
    conn.on('data', d => {
      if (!d || d.t !== 'hi') return; const p = clean(d.p); if (!p) return; const f = find(c);
      if (f) { accepted(c, p); conn.send({ t: 'pro', p: env.profile() }); }   // bekannt (auch: beide haben sich hinzugefügt)
      else if (d.add) { if (!reqs().some(r => r.c === c) && reqs().length < 10) { reqs().push({ c, n: p.n }); env.save(); } conn.send({ t: 'wait' }); }
      else conn.send({ t: 'no' });
      draw(); setTimeout(() => conn.close(), 3000);
    });
  }
  function ask(f) {
    if (!peer || !peer.open) return;
    const conn = peer.connect(PRE + f.c.toLowerCase(), { reliable: true }); let done = false;
    const end = (on, p) => { if (done) return; done = true; clearTimeout(t); live.set(f.c, { on, p: p || null, at: Date.now() }); setTimeout(() => { try { conn.close(); } catch (e) { } }, 200); draw(); };
    const t = setTimeout(() => end(false), 7000);
    conn.on('open', () => conn.send({ t: 'hi', add: f.ok ? 0 : 1, p: env.profile() }));
    conn.on('data', d => { if (!d) return; const p = d.t === 'pro' ? clean(d.p) : null; if (p && find(f.c)) { accepted(f.c, p); end(true, p); } else end(d.t === 'wait'); });   // wer uns entfernt hat, erscheint als offline
    conn.on('error', () => end(false));
  }
  const poll = () => list().forEach(ask);
  function start() {
    clearTimeout(retry);
    peer = new Peer(PRE + env.cfg.fc.toLowerCase(), { debug: 0, ...(Net.opts || {}) });
    peer.on('open', () => { state = 'an'; poll(); draw(); });
    peer.on('connection', incoming);
    peer.on('disconnected', () => setTimeout(() => { if (peer && !peer.destroyed && peer.disconnected) peer.reconnect(); }, 5000));
    peer.on('error', e => { if (e.type === 'peer-unavailable') { const c = codeOf((String(e.message).match(/nebelsteg-f-[a-z0-9]+/) || [''])[0]); if (c) { live.set(c, { on: false, at: Date.now() }); draw(); } return; }
      state = 'aus'; draw(); if (peer.destroyed || e.type === 'unavailable-id') { peer.destroy(); clearTimeout(retry); retry = setTimeout(start, 20000); } });
  }
  /* ---------- Anzeige ---------- */
  const put = (el, h) => { if (el.last !== h) el.innerHTML = el.last = h; };   // nur bei Änderungen neu bauen, sonst gehen Klicks verloren
  const where = (s, p) => !s ? 'wird geprüft …' : !s.on ? 'offline' : !p ? 'online' : p.st === 'game' ? 'im Spiel' : p.st === 'lobby' ? 'in der Lobby' : 'im Menü';
  function draw() {
    if (!env) return; const n = reqs().length, b = $('fr-badge'); b.hidden = !n; b.textContent = n;
    if ($('friends').hidden) return; const { esc } = env;
    const pro = open && find(open); for (const id of ['fr-me', 'fr-add', 'fr-list']) $(id).hidden = !!pro; $('fr-pro').hidden = !pro;
    $('fr-me').querySelector('b').textContent = env.cfg.fc;
    if (pro) return profile(pro);
    const sorted = list().slice().sort((a, b) => (live.get(b.c)?.on ? 1 : 0) - (live.get(a.c)?.on ? 1 : 0) || String(a.n).localeCompare(String(b.n)));
    put($('fr-list'), reqs().map(r => `<div class="fr"><i class="dot on"></i><span></span><span><b>${esc(r.n)}</b><small>möchte dein Freund sein · ${esc(r.c)}</small></span><span><button data-yes="${esc(r.c)}">Annehmen</button><button data-no="${esc(r.c)}">Ablehnen</button></span></div>`).join('')
      + sorted.map(f => { const s = live.get(f.c), p = (s && s.p) || f.p; return `<div class="fr"><i class="dot${s && s.on ? ' on' : ''}"></i>${p ? Rank.svg(p.tp | 0) : '<span></span>'}<span><b>${esc(f.n || f.c)}</b><small>${f.ok ? where(s, s && s.p) : 'Anfrage noch nicht angenommen' + (s && !s.on ? ' · offline' : '')}</small></span><span>${s && s.on && s.p && s.p.room ? `<button data-join="${esc(s.p.room)}">Beitreten</button>` : ''}<button data-pro="${esc(f.c)}">Profil</button></span></div>`; }).join('')
      || `<p>${state === 'an' ? 'Noch keine Freunde. Schick deinen Code weiter oder gib den Code eines Freundes ein.' : 'Keine Verbindung zum Vermittlungsserver.'}</p>`);
  }
  function profile(f) {
    const { esc, faces } = env, s = live.get(f.c), p = (s && s.p) || f.p;
    put($('fr-pro'), `<header>${p ? `<img src="${faces[p.c]}" alt="">` : ''}<h3>${esc(f.n || f.c)}<small style="display:block;font-size:13px">${where(s, s && s.p)} · ${esc(f.c)}</small></h3><button data-back="1">Zurück</button></header>`
      + (p ? `${Rank.card(p.tp)}<dl><dt>Bot-Rang</dt><dd>${Rank.botOf(p.bp).name} · ${p.bp}</dd><dt>Gegen schwere Bots</dt><dd>${p.bw} Siege · ${p.bl} Niederlagen</dd><dt>Spielt gerade gern</dt><dd>${Sim.CH[p.c].n}${p.sk ? ' (' + env.skins[p.sk] + ')' : ''}</dd></dl>` : '<p>Das Profil erscheint, sobald ihr einmal gleichzeitig online wart.</p>')
      + `<button data-del="${esc(f.c)}">Freund entfernen</button>`);
  }
  function note(t) { const m = $('fr-msg'); m.textContent = t; m.hidden = !t; }
  function init(e) {
    env = e; if (!RE.test(env.cfg.fc || '')) { env.cfg.fc = (Net.code() + Net.code()).slice(0, 8); env.save(); }
    $('b-friends').onclick = () => { open = null; note(''); $('friends').hidden = false; draw(); poll(); };
    $('fr-copy').onclick = () => { navigator.clipboard?.writeText(env.cfg.fc).then(() => note('Code kopiert.'), () => note('Kopieren ging nicht, markiere den Code mit der Maus.')); };
    $('fr-add').onsubmit = ev => { ev.preventDefault(); const c = $('fr-code').value.trim().toUpperCase(); if (!RE.test(c)) return note('Ein Freundescode hat acht Zeichen.'); if (c === env.cfg.fc) return note('Das ist dein eigener Code.'); if (find(c)) return note('Steht schon in deiner Liste.');
      const r = reqs().find(x => x.c === c); list().push({ c, n: r ? r.n : c, ok: r ? 1 : 0 }); env.cfg.freqs = reqs().filter(x => x.c !== c); env.save(); $('fr-code').value = ''; note('Anfrage gespeichert. Sie kommt an, sobald ihr beide das Spiel offen habt.'); ask(find(c)); draw(); };
    $('friends').addEventListener('click', ev => { const b = ev.target.closest('button'); if (!b) return; const d = b.dataset;
      if (d.yes) { const r = reqs().find(x => x.c === d.yes); if (r && !find(r.c)) list().push({ c: r.c, n: r.n, ok: 1 }); env.cfg.freqs = reqs().filter(x => x.c !== d.yes); env.save(); if (find(d.yes)) ask(find(d.yes)); }
      else if (d.no) { env.cfg.freqs = reqs().filter(x => x.c !== d.no); env.save(); }
      else if (d.pro) open = d.pro; else if (d.back) open = null;
      else if (d.del) { env.cfg.friends = list().filter(f => f.c !== d.del); env.save(); open = null; }
      else if (d.join) { $('friends').hidden = true; env.join(d.join); return; }
      else return;
      draw(); });
    start(); clearInterval(timer); let k = 0; timer = setInterval(() => { if (!$('friends').hidden || ++k % 5 === 0) poll(); }, 8000); draw();
  }
  return { init, draw, poll, restart() { if (peer) peer.destroy(); live.clear(); start(); } };
})();
