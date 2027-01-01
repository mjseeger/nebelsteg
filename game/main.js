/* Nebelsteg – Ablauf, Steuerung und Spielanzeige */
'use strict';
{
const $ = id => document.getElementById(id), app = window.nebelsteg || null;
const store = { get(k, d) { try { const v = JSON.parse(localStorage.getItem('nebelsteg.' + k)); return v ?? d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('nebelsteg.' + k, JSON.stringify(v)); } catch (e) { } } };
const KEYS = ['Q', 'W', 'E', 'R', 'D', 'F'], esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const view = new View($('gl'), $('ov')); const faces = view.portraits();
const cfg = Object.assign({ sfx: 70, mus: 35, q: 2, shake: true, champ: 1, diff: 1, mode: 1, rule: 'schnell', sens: 100, cur: 32, hold: true, qc: [0, 0, 0, 0, 1, 1], name: '' }, store.get('cfg', {})); const save = () => store.set('cfg', cfg), VER = '1.30'; cfg.champ = Math.min(cfg.champ, Sim.CH.length - 1);
Snd.sfx = cfg.sfx / 100; Snd.mus = cfg.mus / 100; view.noShake = !cfg.shake; view.setQuality(cfg.q);

/* ---------- Bildschirme ---------- */
let tipOn = null, screen = 'menu', net = null, G = null;                         // G = laufende Partie
const ui = { aim: null, mouse: { x: 0, z: 0 }, mx: 0, my: 0, edge: null, space: false, names: ['', ''] };
function show(s) { screen = s; for (const k of ['menu', 'select', 'hud', 'end']) $(k).hidden = !(k === s || (k === 'hud' && s === 'end' && false)); document.body.classList.toggle('game', s === 'hud'); if (s !== 'hud') for (const k of ['shop', 'esc']) $(k).hidden = true; tipOn = null; $('tip').hidden = true; if (s === 'menu' || s === 'select') view.stage(cfg.champ); }
const anyPop = () => ['wait', 'msg', 'esc', 'set', 'help'].some(k => !$(k).hidden);
document.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { Snd.init(); Snd.play('click', .7); if (b.dataset.close) $(b.dataset.close).hidden = true; b.blur(); } });
addEventListener('pointerdown', () => Snd.init(), true);
function message(t, p, bs = [['Okay']]) { $('m-t').textContent = t; $('m-p').textContent = p; const r = $('m-b'); r.textContent = ''; for (const [l, f] of bs) { const b = document.createElement('button'); b.textContent = l; b.onclick = () => { $('msg').hidden = true; f && f(); }; r.append(b); } $('msg').hidden = false; }

$('name').value = cfg.name; $('name').oninput = e => { cfg.name = e.target.value.trim().slice(0, 14); save(); }; const myName = () => cfg.name || 'Spieler';
$('b-bot').onclick = () => { drop(); L.on = false; openLobby(); };
$('b-host').onclick = () => { drop(); L.on = true; net = new Net(); wire(); $('wait').hidden = false; net.host(); };
$('f-join').onsubmit = e => { e.preventDefault(); const c = $('code').value.trim(); if (c.length !== 5) { message('Code eingeben', 'Der Raum-Code hat fünf Zeichen. Dein Freund sieht ihn, wenn er einen Raum öffnet.'); return; } drop(); L.on = true; net = new Net(); wire(); message('Verbinden', 'Raum ' + c.toUpperCase() + ' wird gesucht …', [['Abbrechen', drop]]); net.join(c); };
$('s-copy').onclick = () => { const b = $('s-copy'); navigator.clipboard.writeText(net.code).then(() => b.textContent = 'Kopiert', () => b.textContent = 'Strg + C drücken'); setTimeout(() => b.textContent = 'Kopieren', 1800); }; $('w-stop').onclick = () => { $('wait').hidden = true; drop(); };
$('b-help').onclick = $('e-help').onclick = () => $('help').hidden = false; $('b-set').onclick = $('e-set').onclick = () => $('set').hidden = false;
if (app) { $('b-quit').hidden = false; $('b-quit').onclick = () => app.quit(); }
const full = () => app ? app.fullscreen() : document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => { }); $('v-fs').onclick = full;
const qcUi = () => { $('qc').innerHTML = `<button type="button" data-q="a" aria-pressed="${cfg.qc.slice(0, 5).every(Boolean)}">Alle</button>` + [0, 1, 2, 3, 4].map(i => `<button type="button" data-q="${i}" aria-pressed="${!!cfg.qc[i]}">${KEYS[i]}</button>`).join(''); document.querySelectorAll('#abs button').forEach((b, i) => b.classList.toggle('qk', !!cfg.qc[i] && i < 5)); }; $('qc').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.q === 'a') { const v = cfg.qc.slice(0, 5).every(Boolean) ? 0 : 1; cfg.qc = [v, v, v, v, v, 1]; } else cfg.qc[+b.dataset.q] = cfg.qc[+b.dataset.q] ? 0 : 1; save(); qcUi(); }; setTimeout(qcUi); const sensUi = () => { $('v-sens').value = cfg.sens; $('v-sens-o').textContent = cfg.sens + ' %'; }; sensUi(); $('v-sens').oninput = e => { cfg.sens = +e.target.value; sensUi(); save(); }; $('v-cur').value = cfg.cur; $('v-cur').onchange = e => { cfg.cur = +e.target.value; save(); curCss(); }; $('v-hold').checked = cfg.hold; $('v-hold').onchange = e => { cfg.hold = e.target.checked; save(); }; $('v-sfx').value = cfg.sfx; $('v-mus').value = cfg.mus; $('v-q').value = cfg.q; $('v-shake').checked = cfg.shake;
$('v-sfx').oninput = e => { cfg.sfx = +e.target.value; Snd.sfx = cfg.sfx / 100; Snd.vol(); save(); }; $('v-sfx').onchange = () => Snd.play('hit'); $('v-mus').oninput = e => { cfg.mus = +e.target.value; Snd.mus = cfg.mus / 100; Snd.vol(); save(); }; $('v-q').onchange = e => { cfg.q = +e.target.value; view.setQuality(cfg.q); save(); }; $('v-shake').onchange = e => { cfg.shake = e.target.checked; view.noShake = !cfg.shake; save(); };

/* ---------- Lobby ----------
   Der Gastgeber führt die Plätze: {k:'me'|'p'|'bot', n, c, r, s:Verbindung}. Platz = Heldennummer, erste Hälfte Blau, zweite Rot.
   Gäste bekommen nur eine Ansicht davon (L.view); Gegner sehen den gewählten Champion erst beim Start. */
const L = { on: false, gid: 0, seats: [], view: null, r: 0, want: null, ws: 0, pk: null, nm: null, sent: 0, auto: false };
const owner = () => !L.on || (net && net.isHost), num = (v, a, b) => Math.max(a, Math.min(b, +v || 0)) | 0, maxC = Sim.CH.length - 1, tmOf = (i, n) => i < n / 2 ? 0 : 1;
$('s-list').innerHTML = Sim.CH.map((c, i) => `<button data-c="${i}"><img src="${faces[i]}" alt=""><span>${c.n}</span></button>`).join('');
$('s-diff').innerHTML = ['Leicht', 'Mittel', 'Schwer'].map((c, i) => `<button data-d="${i}">${c}</button>`).join('');
$('s-mode').innerHTML = ['1 gegen 1', '2 gegen 2'].map((c, i) => `<button data-m="${i + 1}">${c}</button>`).join('');
$('s-rule').innerHTML = [['schnell', 'Schnell'], ['nexus', 'Nexus']].map(c => `<button data-r="${c[0]}">${c[1]}</button>`).join('');
$('s-tour').innerHTML = ['Einzelspiel', 'Ranked', 'Ranked Best of 3', 'Ranked Best of 5'].map((c, i) => `<button data-t="${i}">${c}</button>`).join('');
$('s-list').onclick = e => { const b = e.target.closest('button'); if (!b || L.r) return; if (usedMine().includes(+b.dataset.c)) return message('Nicht verfügbar', Sim.CH[+b.dataset.c].n + ' wurde in dieser Ranked-Serie schon von deinem Team gespielt oder gewählt.'); cfg.champ = +b.dataset.c; save(); view.spin = 0; view.stage(cfg.champ); const q = mySeat(); if (q) q.c = cfg.champ; drawSel(true); net && tick(true); };
$('s-diff').onclick = e => { const b = e.target.closest('button'); if (b) { cfg.diff = +b.dataset.d; save(); drawSel(); } };
$('s-mode').onclick = e => { const b = e.target.closest('button'); if (b && owner()) { const m = +b.dataset.m; if (m === 1 && L.seats.filter(s => s.k !== 'bot').length > 2) return message('Zu viele Spieler', 'Ihr seid mehr als zwei. Im 1 gegen 1 ist nur Platz für einen Gast.'); cfg.mode = m; save(); fitSeats(); tourReset(); drawSel(); } };
$('s-tour').onclick = e => { const b = e.target.closest('button'); if (b && owner()) { const n = +b.dataset.t; if (n === (T.on ? T.b : 0)) return; T.on = n > 0; if (n) T.b = n; tourReset(); drawSel(true); net && tick(true); } };
$('s-rule').onclick = e => { const b = e.target.closest('button'); if (b && owner()) { cfg.rule = b.dataset.r; save(); drawSel(); } };
$('s-seats').onclick = e => { const b = e.target.closest('button'); if (!b) return; const i = +b.dataset.i; if (running()) return message('Ranked läuft', 'Während einer Serie bleiben die Teams gleich.'); if (owner()) moveSeat(mySeat(), i); else { L.want = i; L.ws++; tick(true); } drawSel(); };
{ const el = $('select'); let px = null; const free = e => !e.target.closest('button,input,article,aside,header,footer');
  el.addEventListener('pointerdown', e => { if (e.button === 0 && free(e)) { px = e.clientX; el.setPointerCapture(e.pointerId); el.classList.add('turn'); e.preventDefault(); } });
  el.addEventListener('pointermove', e => { if (px != null) { view.spin = (view.spin || 0) + (e.clientX - px) * .012; px = e.clientX; } });
  const up = () => { px = null; el.classList.remove('turn'); }; el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  el.addEventListener('wheel', e => { if (free(e)) view.stZoom = Sim.clamp((view.stZoom || 1) * (e.deltaY > 0 ? 1.08 : .925), .62, 1.3); }, { passive: true }); }
$('s-back').onclick = () => { drop(); show('menu'); };
$('s-ready').onclick = () => { if (owner()) return tryStart(); L.r = L.r ? 0 : 1; drawSel(); tick(true); };
const mySeat = () => L.seats.find(s => s.k === 'me'), bot = () => ({ k: 'bot', n: 'Computer', c: 0, r: 1 });
function fitSeats() { const n = cfg.mode * 2, H = L.seats.filter(s => s.k !== 'bot'), o = Array.from({ length: n }, bot); for (const h of H) { const i = L.seats.indexOf(h); if (i < n && o[i].k === 'bot') o[i] = h; else { const f = o.findIndex(s => s.k === 'bot'); if (f >= 0) o[f] = h; } } L.seats = o; if (net) net.max = n - 1; }
/* Turnier: Best of 1, 3 oder 5 (T.b = noetige Siege 1, 2, 3). Was ein Team gespielt hat, ist für das ganze Team gesperrt. s = Siege je Team, x = gesperrte Champions je Team.
   Ranked-Punkte gibt es für den Seriensieg gegen Menschen, je klarer desto mehr. Sie bleiben in den Einstellungen auf diesem PC. */
const T = { on: false, b: 3, s: [0, 0], x: [[], []], id: Date.now() }, POINTS = { 1: [6], 2: [18, 12], 3: [30, 20, 15] };
const tourDone = (s, b) => Math.max(...s) >= b, running = () => { const V = now_(); return !!(V && V.t && V.t.on && (V.t.s[0] || V.t.s[1]) && !tourDone(V.t.s, V.t.on)); };
function tourReset() { T.s = [0, 0]; T.x = [[], []]; T.id = Math.max(Date.now(), T.id + 1); for (const q of L.seats) q.used = []; }
let rankHtml = '', vsBots = false;
/* In der Auswahl: gegen Computer zählt der Bot-Rang, gegen Menschen der Ranked-Rang */
const showSelRank = () => { const h = vsBots ? 'b' + (cfg.bp || 0) : 'r' + (cfg.tp || 0); if (h !== rankHtml) { rankHtml = h; $('s-rank').innerHTML = vsBots ? Rank.botCard(cfg.bp || 0) : Rank.card(cfg.tp || 0); } };
const showTp = () => { cfg.tm = Math.max(cfg.tm || 0, cfg.tp || 0); $('m-tp').innerHTML = Rank.card(cfg.tp || 0); showSelRank(); }; showTp();
/* Skins je Champion. Außer Standard muss jeder über einen Rang freigeschaltet werden (einmal erreicht bleibt frei). */
const SKINS = ['Standard', 'Frost', 'Schatten', 'Gold'];
const NEED = [null, { key: 'bm', min: 40, txt: 'Bot-Rang Tüftler (40 BP)' }, { key: 'tm', min: 30, txt: 'Ranked-Rang Tau (30 RP)' }, { key: 'bm', min: 100, txt: 'Bot-Rang Schraubenbrecher (100 BP)' }];
const skinOpen = k => !NEED[k] || (cfg[NEED[k].key] || 0) >= NEED[k].min, skinOf = c => { const k = (cfg.skins || {})[c] || 0; return skinOpen(k) ? k : 0; };
const newSkins = before => SKINS.filter((_, k) => !before[k] && skinOpen(k)).map(n => ' · ' + n + '-Skin freigeschaltet!').join('');
view.skinFn = skinOf;
let skinHtml = '';
function drawSkins() { const k = skinOf(cfg.champ), h = SKINS.map((n, i) => `<button data-k="${i}" aria-pressed="${i === k}" class="sk${i}${skinOpen(i) ? '' : ' lock'}" title="${skinOpen(i) ? n : 'Ab ' + NEED[i].txt}"><i></i>${n}</button>`).join(''); if (h !== skinHtml) $('s-skin').innerHTML = skinHtml = h; }
$('s-skin').onclick = e => { const b = e.target.closest('button'); if (!b || L.r) return; const k = +b.dataset.k; if (!skinOpen(k)) return message('Noch gesperrt', SKINS[k] + ' schaltest du mit dem ' + NEED[k].txt + ' frei. ' + (NEED[k].key === 'bm' ? 'Bot-Punkte gibt es für Siege gegen schwere Computergegner.' : 'Ranked-Punkte gibt es für gewonnene Ranked-Spiele gegen Menschen.')); (cfg.skins = cfg.skins || {})[cfg.champ] = k; save(); drawSkins(); view.stage(cfg.champ); const q = mySeat(); if (q) q.sk = k; net && tick(true); };
/* Bot-Rang: nur wenn alle Gegner Computer auf Schwer sind */
function botAward(S) { if (G.botDone) return; G.botDone = true; $('e-bot').innerHTML = ''; const foeHuman = hudTp.some((t, i) => t != null && tmOf(i, G.n) !== G.tm); if (foeHuman) return;
  if (G.diff !== 2) { $('e-bot').innerHTML = '<p>Bot-Punkte gibt es nur gegen schwere Computergegner.</p>' + Rank.botCard(cfg.bp || 0); return; }
  const won = S.o === G.tm, old = cfg.bp || 0, oldRank = Rank.botOf(old), open = SKINS.map((_, k) => skinOpen(k)), c = G.picks[G.me];
  cfg.bp = Math.max(0, old + (won ? (G.rule === 'nexus' ? 20 : 10) : -3)); cfg.bm = Math.max(cfg.bm || 0, cfg.bp);
  if (won) { cfg.bw = (cfg.bw || 0) + 1; cfg.bs = (cfg.bs || 0) + 1; cfg.bb = Math.max(cfg.bb || 0, cfg.bs); (cfg.bc = cfg.bc || {})[c] = (cfg.bc[c] || 0) + 1; } else { cfg.bl = (cfg.bl || 0) + 1; cfg.bs = 0; }
  save(); showBot(); const r = Rank.botOf(cfg.bp), d = cfg.bp - old;
  $('e-bot').innerHTML = `<p class="gain">${d < 0 ? '−' : '+'}${Math.abs(d)} Bot-Punkte · ${r.name} (${cfg.bp})${r.i > oldRank.i ? ' · Aufgestiegen!' : ''}${newSkins(open)}</p>` + Rank.botCard(cfg.bp); }
function showBot() { const r = Rank.botOf(cfg.bp || 0); $('m-bot').innerHTML = `${Rank.botSvg(r.i)}<span>Bot-Rang <b>${r.name}</b></span><strong>${cfg.bp || 0}</strong>`; }
showBot();
/* Alle Raenge: Klick auf die eigene Rang-Karte, zwei Reiter */
function showRanks(tab = 0) { const bot = tab === 1, tp = bot ? cfg.bp || 0 : cfg.tp || 0, me = bot ? Rank.botOf(tp) : Rank.of(tp), list = bot ? Rank.B : Rank.R;
  const rows = (bot ? [5, 4, 3, 2, 1, 0] : [5, 4, 3, 2, 1, 0, 6]).map(i => { const [name, min] = list[i], range = !bot && i === 6 ? 'unter 0' : i === 5 ? 'ab ' + min : min + ' bis ' + (list[i + 1][1] - 1), mine = i === me.i, p = me.next === null ? 100 : tp < 0 ? Math.max(4, 100 + tp) : (tp - me.min) / (me.next - me.min) * 100;
    return `<div class="${bot ? 'bt' + i : 'rk' + i}${mine ? ' me' : ''}">${bot ? Rank.botSvg(i) : Rank.svg(i === 6 ? -1 : min)}<b>${name}${mine ? '<em>◀ Du bist hier</em>' : ''}</b><span>${range} ${bot ? 'BP' : 'RP'}</span>${mine ? `<small>${tp} ${bot ? 'BP' : 'RP'}${me.next === null ? '' : ' · noch ' + (me.next - tp) + ' bis ' + me.nextName}</small><u><i style="width:${p}%"></i></u>` : ''}</div>`; }).join('');
  const best = Object.entries(cfg.bc || {}).sort((a, b) => b[1] - a[1]).slice(0, 3);
  $('rk-b').innerHTML = (bot ? `<section id="rk-st">${[[cfg.bw || 0, 'Siege'], [cfg.bl || 0, 'Niederlagen'], [cfg.bs || 0, 'Serie'], [cfg.bb || 0, 'Beste Serie']].map(([v, n]) => `<p><b>${v}</b>${n}</p>`).join('')}</section>${best.length ? `<section id="rk-ch">${best.map(([c, w], i) => `<p><em>${i + 1}.</em><img src="${faces[c]}" alt="">${Sim.CH[c].n}<small>${w} ${w > 1 ? 'Siege' : 'Sieg'}</small></p>`).join('')}</section>` : ''}` : '') + rows;
  $('rk-n').textContent = bot ? 'Nur gegen Computergegner auf Schwer: Sieg +10 (Nexus +20), Niederlage −3. Skins: Frost ab 40, Gold ab 100 BP (Schatten ab 30 RP im Ranked).' : 'Ranked-Punkte (RP) zählen nur gegen Menschen. Der Sieger bekommt und der Verlierer verliert: Ranked 6, Best of 3 12 bis 18, Best of 5 15 bis 30, je klarer, desto mehr. Unter 0 landest du in der Elohell.';
  document.querySelectorAll('#rk-tabs button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.r === tab));
  $('ranks').hidden = false; const box = $('ranks'); box.scrollTop = 0; if (!bot) box.querySelector('.me').scrollIntoView({ block: 'nearest' }); }
$('rk-tabs').onclick = e => { const b = e.target.closest('button'); if (b) showRanks(+b.dataset.r); };
$('m-bot').onclick = () => showRanks(1);
document.addEventListener('click', e => { if (e.target.closest('#m-tp, #s-rank, #e-tp .rankcard, #e-bot .rankcard')) { Snd.init(); Snd.play('click', .7); showRanks(e.target.closest('.rankcard.bot') ? 1 : 0); } });
/* Gesperrt für mich: alles, was mein Team schon gespielt hat, und was ein bereiter Mitspieler gerade gewählt hat */
const usedMine = () => { const V = now_(); if (!V || !V.t || !V.t.on || !V.s[V.you]) return []; const mine = tmOf(V.you, V.s.length), mates = V.s.filter((s, i) => i !== V.you && tmOf(i, V.s.length) === mine && s.k && s.r).map(s => s.c); return (tourDone(V.t.s, V.t.on) ? [] : V.t.x[mine]).concat(mates); };
const taken = i => { const t = tmOf(i, L.seats.length), c = L.seats[i].c; return (!tourDone(T.s, T.b) && T.x[t].includes(c)) || L.seats.some((q, j) => j !== i && q.k !== 'bot' && q.r && tmOf(j, L.seats.length) === t && q.c === c); };
/* Ist der gewählte Champion gesperrt, den nächsten freien nehmen */
function freeChamp() { const u = usedMine(); if (!u.includes(cfg.champ)) return; cfg.champ = Sim.CH.findIndex((_, i) => !u.includes(i)); save(); const q = mySeat(); if (q) q.c = cfg.champ; if (screen === 'select') view.stage(cfg.champ); net && tick(true); }
function moveSeat(s, i) { const j = L.seats.indexOf(s); if (j < 0 || !L.seats[i] || L.seats[i].k !== 'bot') return; L.seats[j] = L.seats[i]; L.seats[i] = s; }
function openLobby() { L.r = 0; L.auto = false; clearChat(); if (owner()) { L.seats = [{ k: 'me', n: myName(), c: cfg.champ, r: 1 }]; fitSeats(); T.on = false; tourReset(); } $('wait').hidden = $('msg').hidden = true; show('select'); drawSel(true); }
/* Sicht eines Platzes auf die Lobby */
const viewFor = me => ({ m: cfg.mode, u: cfg.rule, you: me, t: { on: T.on ? T.b : 0, s: T.s.slice(), x: T.x.map(a => a.slice()), id: T.id }, s: L.seats.map((s, i) => ({ p: s.k === 'me' ? cfg.tp || 0 : s.tp || 0, b: s.k === 'me' ? cfg.bp || 0 : s.bp || 0, h: (s.used || []).slice(), k: s.k === 'bot' ? 0 : 1, n: s.n, r: s.r ? 1 : 0, c: s.k !== 'bot' && tmOf(i, L.seats.length) === tmOf(me, L.seats.length) ? s.c : -1, o: s.k === 'me' ? 1 : 0 })) });
const now_ = () => owner() ? viewFor(L.seats.indexOf(mySeat())) : L.view;
const GOAL = (u, m) => u === 'nexus' ? 'Ziel: den gegnerischen Nexus zerstören' : m > 1 ? 'Ziel: 5 Kills, erster Turm oder 120 Minions' : 'Ziel: erster Kill, erster Turm oder 60 Minions';
let champK = -1;
let hudTp = [];
function drawSel(all) {
  if (screen !== 'select') return; const V = now_(), own = owner(), c = Sim.CH[cfg.champ];
  drawSkins();
  if (all || champK !== cfg.champ) { champK = cfg.champ; $('s-champ').innerHTML = `<div><h2>${c.n}</h2><p class="rl">${c.t[0].toUpperCase() + c.t.slice(1)}. ${c.role}, ${['', 'leicht zu spielen', 'mittelschwer', 'anspruchsvoll'][c.diff]}</p></div>` + [[-1, 'Passiv', { n: c.p[0], d: c.p[1], v: c.p[2], x: c.p[3] }], ...c.a.map((a, i) => [i, KEYS[i], a])].map(([i, k, a]) => `<div class="al">${Ico.ab(cfg.champ, i)}<p><b>${k}: ${a.n}</b>${ui.shift ? vals(a.v, a.x, null, true).replaceAll('<br>', ' ') || '<br>' + a.d : '<br>' + a.d}</p></div>`).join('') + (ui.shift ? '' : '<p class="sh"><kbd>Umschalt</kbd> halten zeigt die genauen Werte</p>'); $('s-champ').classList.toggle('full', !!ui.shift); }
  const press = (q, f) => document.querySelectorAll(q + ' button').forEach(b => b.setAttribute('aria-pressed', f(b))); press('#s-list', b => +b.dataset.c === cfg.champ); press('#s-diff', b => +b.dataset.d === cfg.diff);
  $('s-code').hidden = !(L.on && own); if (L.on && own) $('s-code').querySelector('b').textContent = net.code; $('s-diff').hidden = !own; if (V) { freeChamp(); if (champK !== cfg.champ) return drawSel(true); } const used = usedMine(); document.querySelectorAll('#s-list button').forEach(b => b.classList.toggle('used', used.includes(+b.dataset.c))); if (!V) { $('s-info').textContent = 'Verbinde …'; $('s-seats').textContent = ''; return; }
  press('#s-mode', b => +b.dataset.m === V.m); press('#s-rule', b => b.dataset.r === V.u); press('#s-tour', b => +b.dataset.t === V.t.on); document.querySelectorAll('#s-mode button,#s-rule button,#s-tour button').forEach(b => b.disabled = !own);
  const n = V.s.length; vsBots = V.s.every((s, i) => tmOf(i, n) === tmOf(V.you, n) || !s.k); showSelRank();
  /* Im Ranked spielen Computergegner immer auf Schwer */
  document.querySelectorAll('#s-diff button').forEach(b => { const d = +b.dataset.d; b.disabled = !!V.t.on && d !== 2; b.title = b.disabled ? 'Im Ranked spielen Bots immer auf Schwer' : ''; b.setAttribute('aria-pressed', d === (V.t.on ? 2 : cfg.diff)); });
  const card = (s, i) => { const t = tmOf(i, n), me = i === V.you, cl = `st t${t}${me ? ' me' : ''}${s.k && s.r ? ' ok' : ''}`, im = s.c >= 0 ? `<img src="${faces[num(me ? cfg.champ : s.c, 0, maxC)]}" alt="">` : `<i>${s.k ? '?' : 'PC'}</i>`, st = !s.k ? (n > 2 || L.on ? 'Freier Platz: klicken zum Wechseln' : 'Zufälliger Champion') : me ? 'Das bist du' : s.r ? (s.o ? 'Gastgeber' : 'Bereit') : 'Wählt noch'; const br = Rank.botOf(s.b || 0), rk = !s.k ? '' : vsBots ? `<em class="rk" title="Bot-Rang ${br.name}">${Rank.botSvg(br.i)}<strong>${s.b || 0}</strong></em>` : s.k ? `<em class="rk rk${Rank.of(s.p).i}" title="${Rank.of(s.p).name}">${Rank.svg(s.p)}<strong>${s.p}</strong></em>` : ''; const h = `${im}<span><b>${esc(s.n)}</b><small>${st}</small>${V.t.on && s.h.length ? `<span class="hist">${s.h.map(c => `<img src="${faces[c]}" alt="" title="${Sim.CH[c].n}">`).join('')}</span>` : ''}</span>${rk}`; const free = !s.k && (n > 2 || L.on); return s.k ? `<div class="${cl}">${h}</div>` : `<button class="${cl}${free ? ' free' : ''}" data-i="${i}">${h}</button>`; };
  const other = V.s.findIndex((s, i) => !s.k && tmOf(i, n) !== tmOf(V.you, n)), sw = n > 2 && other >= 0 ? `<button class="swap" data-i="${other}">⇄ Ins Team ${tmOf(V.you, n) ? 'Blau' : 'Rot'} wechseln</button>` : '';
  const html = `<h3 class="t0">Team Blau</h3>${V.s.slice(0, n / 2).map(card).join('')}<h3 class="t1">Team Rot</h3>${V.s.slice(n / 2).map((s, i) => card(s, i + n / 2)).join('')}${sw}`; if ($('s-seats')._h !== html) { $('s-seats')._h = html; $('s-seats').innerHTML = html; }
  const g = V.s.filter(s => s.k && !s.o), wait = g.filter(s => !s.r).map(s => s.n); $('s-info').textContent = V.t.on ? (tourDone(V.t.s, V.t.on) ? 'Ranked entschieden, das nächste Spiel beginnt neu' : `Ranked, Spiel ${V.t.s[0] + V.t.s[1] + 1}: Blau ${V.t.s[0]} zu ${V.t.s[1]} Rot`) : GOAL(V.u, V.m);
  const b = $('s-ready'); if (own) { b.textContent = !L.on ? 'Partie starten' : !g.length ? 'Warte auf Freunde …' : wait.length ? 'Warte auf ' + wait.join(', ') : 'Partie starten'; b.disabled = L.on && (!g.length || wait.length > 0); } else { b.disabled = false; b.textContent = L.r ? 'Doch noch ändern' : 'Bereit'; }
}
function tryStart() {
  const g = L.seats.filter(s => s.k === 'p'); if (L.on && (!g.length || g.some(s => !s.r))) return false; if (T.on && tourDone(T.s, T.b)) tourReset(); if (T.on && L.seats.some((s, i) => s.k !== 'bot' && taken(i))) return false; const n = L.seats.length, used = new Set(L.seats.filter(s => s.k !== 'bot').map(s => s.c));
  const free = Sim.CH.map((_, i) => i).filter(i => !used.has(i)).sort(() => Math.random() - .5), PC = ['Computer', 'Computer 2', 'Computer 3']; let q = 0; L.pk = L.seats.map((s, i) => { if (s.k !== 'bot') return s.c; const j = free.findIndex(c => !(T.on && T.x[tmOf(i, n)].includes(c))); return j >= 0 ? free.splice(j, 1)[0] : Math.floor(Math.random() * Sim.CH.length); }); L.nm = L.seats.map(s => s.k === 'bot' ? PC[q++] : s.n); const bots = L.seats.map((s, i) => s.k === 'bot' ? i : -1).filter(i => i >= 0);
  L.seats.forEach((s, i) => { s.ix = i; if (s.k === 'p') s.r = 0; }); L.gid++; L.auto = false; L.sk = L.seats.map(s => s.k === 'bot' ? 0 : s.k === 'me' ? skinOf(s.c) : s.sk || 0); begin({ mode: L.on ? 'host' : 'bot', skins: L.sk, diff: T.on ? 2 : cfg.diff, picks: L.pk, names: L.nm, me: L.seats.indexOf(mySeat()), rule: cfg.rule, bots }); return true;
}

/* ---------- Online-Ablauf ---------- */
function drop() { if (net) { net.close(); net = null; } G = null; L.r = 0; L.gid = 0; L.view = null; L.seen = 0; L.out = []; L.log = []; clearChat(); L.want = null; L.auto = false; L.rtt = 0; $('msg').hidden = true; }
function wire() {
  const N = net; N.cb.state = (s, m) => { if (N !== net) return; if (s === 'wait' && screen === 'menu') openLobby(); if (s === 'on' && screen === 'menu') openLobby(); if (s === 'fail') { $('wait').hidden = true; drop(); show('menu'); message('Keine Verbindung', m); } };
  N.cb.data = (d, s) => { if (N === net) N.isHost ? fromGuest(d, s) : fromHost(d); };
}
const clean = p => ({ n: String(p.n || 'Gast').slice(0, 14), c: num(p.c, 0, maxC), sk: num(p.sk, 0, 3), r: p.r ? 1 : 0 });
function fromGuest(d, s) {
  if (d.v !== VER && !d.bye) { net.send({ v: VER, L: {} }, s); net.kick(s); return; } let q = L.seats.find(x => x.s === s);
  if (d.bye) { net.kick(s); if (!q) return; const i = L.seats.indexOf(q), n = q.n; L.seats[i] = bot(); if (G && G.over < 0 && screen === 'hud') { if (L.seats.some(x => x.k === 'p')) { G.bots[q.ix] = new Sim.Bot(G.g, q.ix, T.on ? 2 : 1); news(n + ' ist gegangen', 'Der Computer übernimmt'); } else { G = null; openLobbyKeep(); message('Partie beendet', n + ' hat das Spiel verlassen.'); } } drawSel(); if (screen === 'end') endInfo(); return; }
  if (!q) { const i = L.seats.findIndex(x => x.k === 'bot'); if (i < 0 || (G && screen === 'hud')) { if (i < 0) { net.send({ full: 1 }, s); net.kick(s); } return; } q = L.seats[i] = { k: 'p', s, n: 'Gast', c: 0, r: 0, ws: 0 }; Snd.play('emo', .8); }
  const now = performance.now(); s.echo = d.lt; s.echoAt = now; if (d.me) Object.assign(q, clean(d.me)); if (d.me) q.tp = num(d.me.tp, -999999, 999999); if (d.me) q.bp = num(d.me.bp, 0, 999999); if (T.on && q.r && taken(L.seats.indexOf(q))) q.r = 0; if (Array.isArray(d.c)) for (const m of d.c.slice(0, 8)) if (Array.isArray(m) && m[0] > (q.chat || 0)) { q.chat = m[0]; say(L.seats.indexOf(q), m[1], m[2]); } if (d.ws > q.ws) { q.ws = d.ws; if (screen === 'select' && !running()) moveSeat(q, num(d.want, 0, 3)); }
  if (G && Array.isArray(d.q) && d.g === L.gid) { const h = G.g.heroes[q.ix]; if (h) for (const c of d.q.slice(0, 40)) if (Array.isArray(c) && c[0] > h.ack) { h.ack = c[0]; G.g.cmd(q.ix, c); } }
  if (screen === 'select') drawSel(); if (screen === 'end') { endInfo(); if (L.auto) tryStart(); }
}
function openLobbyKeep() { L.auto = false; show('select'); drawSel(true); }
function fromHost(d) {
  if (d.bye) { const inG = G && G.over < 0; drop(); show('menu'); message(inG ? 'Partie beendet' : 'Raum geschlossen', 'Der Gastgeber hat das Spiel verlassen.'); return; }
  if (d.v !== VER) { drop(); show('menu'); message('Verschiedene Versionen', 'Ihr braucht alle Nebelsteg ' + VER + '. Startet beide das Spiel neu, dann lädt es das Update.'); return; }
  const now = performance.now(); if (d.L && Array.isArray(d.L.s) && [2, 4].includes(d.L.s.length)) { L.view = { m: d.L.m === 2 ? 2 : 1, u: d.L.u === 'nexus' ? 'nexus' : 'schnell', you: num(d.L.you, 0, 3), t: { on: d.L.t ? num(d.L.t.on, 0, 3) : 0, id: +(d.L.t && d.L.t.id) || 0, s: [0, 1].map(i => num(d.L.t && d.L.t.s && d.L.t.s[i], 0, 3)), x: [0, 1].map(i => ((d.L.t && d.L.t.x && d.L.t.x[i]) || []).slice(0, 10).map(c => num(c, 0, maxC))) }, s: d.L.s.map(s => ({ p: num(s.p, -999999, 999999), h: (Array.isArray(s.h) ? s.h : []).slice(0, 5).map(c => num(c, 0, maxC)), k: s.k ? 1 : 0, n: String(s.n || '').slice(0, 14), r: s.r ? 1 : 0, c: num(s.c, -1, maxC), o: s.o ? 1 : 0 })) }; if (screen === 'select') drawSel(); if (screen === 'end') endInfo(); }
  if (Array.isArray(d.c)) for (const m of d.c.slice(0, 12)) if (Array.isArray(m) && m[0] > (L.seen || 0)) { L.seen = m[0]; chatLine(String(m[1]).slice(0, 14), num(m[2], 0, 1), !!m[3], String(m[4]).slice(0, 120)); }
  if (d.lt) { const r = now - d.lt - (d.h || 0); L.rtt = L.rtt ? L.rtt + (r - L.rtt) * .15 : r; }
  if (d.g > L.gid && Array.isArray(d.pk) && [2, 4].includes(d.pk.length)) { L.gid = d.g; L.r = 0; begin({ mode: 'guest', skins: d.pk.map((_, i) => num(d.sk && d.sk[i], 0, 3)), diff: num(d.df, 0, 2), picks: d.pk.map(v => num(v, 0, maxC)), names: d.pk.map((_, i) => String(d.nm && d.nm[i] || 'Spieler').slice(0, 14)), tps: d.pk.map((_, i) => d.tp && d.tp[i] != null ? num(d.tp[i], -999999, 999999) : null), me: num(d.ix, 0, d.pk.length - 1), rule: d.u === 'nexus' ? 'nexus' : 'schnell' }); }
  if (d.S && G && G.mode === 'guest' && d.g === L.gid && G.buf.push(d.S, now)) { G.obs = obstacles(d.S); G.pred.snap(d.S, G.me, Math.max(0, L.rtt || 60), now, G.obs); G.q = G.q.filter(c => c[0] > d.S.U[G.me].ack); }
}
/* Regelmäßig den ganzen Stand senden */
function tick(force) {
  if (!net) return; const now = performance.now(); if (!force && now - L.sent < (G && G.mode === 'guest' ? 45 : 120)) return; L.sent = now;
  if (net.isHost) { if (!G) for (const s of net.S.slice()) if (now - s.last > 20000) fromGuest({ bye: 1 }, s); sendAll(); } else net.send({ v: VER, me: { n: myName(), c: cfg.champ, sk: skinOf(cfg.champ), r: L.r, tp: cfg.tp || 0, bp: cfg.bp || 0 }, want: L.want, ws: L.ws, g: L.gid, lt: now, q: G ? G.q : undefined, c: L.out.filter(m => now - m[3] < 4000) });
}
function sendAll(S) { const now = performance.now(); for (const q of L.seats) if (q.s) { const m = { v: VER, g: L.gid, lt: q.s.echo, h: now - (q.s.echoAt || now) }; if (!S || S.t % 15 === 0) m.L = viewFor(L.seats.indexOf(q)); { const i = L.seats.indexOf(q), c = L.log.filter(e => now - e.at < 4000 && (e.all || e.team === tmOf(i, L.seats.length))); if (c.length) m.c = c.map(e => [e.id, e.name, e.team, e.all ? 1 : 0, e.text]); } if (L.gid && q.ix != null) { m.pk = L.pk; m.sk = L.sk; m.df = T.on ? 2 : cfg.diff; m.nm = L.nm; m.tp = L.tp; m.ix = q.ix; m.u = G ? G.rule : cfg.rule; } if (S && q.ix != null) m.S = S; net.send(m, q.s); } }

/* Lebenszeichen auch dann, wenn das Bild gerade stockt oder das Fenster im Hintergrund ist */
setInterval(() => { if (net && !G) tick(); }, 500);

/* ---------- Chat ----------
   Enter: an das Team, Umschalt+Enter: an alle. Der Gastgeber prüft und verteilt, jede Nachricht wird ein paar Sekunden lang mitgeschickt. */
Object.assign(L, { out: [], log: [], seen: 0 });
let chatAll = false, chatId = Date.now();
const chatBox = $('chat'), chatIn = $('chat-in'), chatOpen = () => !chatBox.classList.contains('closed');
function chatLine(name, team, all, text) { const p = document.createElement('p'), b = document.createElement('b'); b.textContent = (all ? '[Alle] ' : '[Team] ') + name + ': '; b.className = 't' + team; p.append(b, document.createTextNode(text)); const log = $('chat-log'); log.append(p); while (log.children.length > 30) log.firstChild.remove(); log.scrollTop = 1e6; setTimeout(() => p.classList.add('old'), 9000); }
function clearChat() { const l = document.getElementById('chat-log'); if (l) l.textContent = ''; closeChat(); }
/* Gastgeber: eine Nachricht vom Platz i annehmen */
function say(i, all, text) {
  const q = L.seats[i]; text = String(text || '').replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, ' ').trim().slice(0, 120); if (!q || !text) return;
  const now = performance.now(); q.said = (q.said || []).filter(t => now - t < 3000); if (q.said.length >= 6) return; q.said.push(now);
  const e = { id: ++chatId, at: now, name: q.n, team: tmOf(i, L.seats.length), all: !!all, text }; L.log.push(e); if (L.log.length > 12) L.log.shift();
  const me = L.seats.indexOf(mySeat()); if (e.all || e.team === tmOf(me, L.seats.length)) chatLine(e.name, e.team, e.all, e.text);
}
function openChat(all) { if (screen === 'menu' || !chatOpenable()) return; chatAll = all; chatBox.classList.remove('closed'); $('chat-to').textContent = all ? 'Alle' : 'Team'; held = null; ui.aim = null; ui.space = ui.range = ui.tab = rdn = false; $('tab').hidden = true; tipHide(); chatIn.value = ''; chatIn.focus(); $('chat-log').scrollTop = 1e6; }
function closeChat() { const c = document.getElementById('chat'); if (c) { c.classList.add('closed'); document.getElementById('chat-in').blur(); } }
const chatOpenable = () => !['wait', 'msg', 'set', 'help', 'esc'].some(k => !$(k).hidden);
function sendChat() {
  let text = chatIn.value.trim(), all = chatAll; if (/^\/all /i.test(text)) { all = true; text = text.slice(5); } closeChat(); if (!text) return;
  if (owner()) { say(L.seats.indexOf(mySeat()), all, text); net && tick(true); } else { L.out.push([++chatId, all ? 1 : 0, text.slice(0, 120), performance.now()]); if (L.out.length > 8) L.out.shift(); tick(true); }
}
chatIn.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); if (!e.repeat) sendChat(); } else if (e.key === 'Escape') closeChat(); else if (e.key === 'Tab') { e.preventDefault(); chatAll = !chatAll; $('chat-to').textContent = chatAll ? 'Alle' : 'Team'; } });
addEventListener('keydown', e => { if (e.key !== 'Enter' || e.repeat || screen === 'menu' || e.target === chatIn || (e.target.matches && e.target.matches('input,select'))) return; e.preventDefault(); openChat(e.shiftKey); });

/* ---------- Partie ---------- */
const M = Sim.MAP, STR = []; for (const s of [-1, 1]) STR.push({ x: s * M.t1, z: 3.4 * s, r: 1.15 }, { x: s * M.t2, z: -3.4 * s, r: 1.15 }, { x: s * M.nexus, z: 0, r: 2.1 }); const obstacles = S => STR.filter((o, i) => S.s[i] > 0);
function begin(o) {
  G = Object.assign({ buf: new Buf(), acc: 0, over: -1, q: [], seq: 1, pred: new Pred() }, o); if (o.mode !== 'guest') { G.g = new Sim.Game(o.picks, o.names, 1 + Math.random() * 2e9 | 0, Sim.RULES[o.rule](o.picks.length)); G.bots = {}; for (const i of o.bots) G.bots[i] = new Sim.Bot(G.g, i, o.diff); G.buf.push(G.g.snap()); }
  G.n = o.picks.length; G.tm = tmOf(o.me, G.n); G.duo = G.n > 2; G.R = Sim.RULES[o.rule](G.n); G.mate = G.duo ? o.me ^ 1 : -1;
  closeChat(); hudTp = o.tps || (L.tp = L.on ? L.seats.map(q => q.k === 'bot' ? null : q.k === 'me' ? cfg.tp || 0 : q.tp || 0) : []); ui.names = o.names; ui.aim = null; ui.tgt = 0; ui.peek = null; ui.range = false; view.skins = o.skins || []; view.start(o.picks, o.me); view.zoom = .96; buildHud(); for (const k of ['msg', 'wait', 'set', 'help', 'notes']) $(k).hidden = true; show('hud'); news('Los geht’s', GOAL(o.rule, G.duo ? 2 : 1)); setTimeout(() => { if (G && screen === 'hud' && G.over < 0 && cur && !cur.U[G.me].items.length) $('shop').hidden = false; C.bg = null; }, 900); Snd.play('horn', .8);
}
function cmd(...a) {
  if (!G || G.over >= 0) return; if (G.mode === 'guest') { const c = [G.seq++, ...a]; G.q.push(c); if (G.q.length > 40) G.q.shift(); G.pred.cmd(c, performance.now()); tick(true); } else G.g.cmd(G.me, [0, ...a]);
}
function leave() { drop(); show('menu'); }
$('e-leave').onclick = leave; $('e-menu').onclick = leave;
$('e-lobby').onclick = () => { G = null; L.r = 0; if (owner() && T.on && tourDone(T.s, T.b)) tourReset(); openLobbyKeep(); net && tick(true); };
$('e-again').onclick = () => { if (!L.on) return tryStart(); if (owner()) { if (!tryStart()) { L.auto = true; endInfo(); } } else { L.r = 1; tick(true); endInfo(); } };
function tourEnd() { const V = now_(), t = V && V.t, on = !!(t && t.on), done = on && tourDone(t.s, t.on); $('e-tour').textContent = on && G ? (done ? (t.s[G.tm] >= t.on ? 'Ranked gewonnen' : 'Ranked verloren') : 'Ranked-Stand') + ' ' + t.s[G.tm] + ' : ' + t.s[1 - G.tm] : ''; $('e-again').hidden = on; const pe = $('e-tp'); pe.innerHTML = '';
  if (done && G) { const won = t.s[G.tm] >= t.on, lost = t.s[won ? 1 - G.tm : G.tm], humans = V.s.some((s, i) => tmOf(i, V.s.length) !== G.tm && s.k);
    if (humans && cfg.tlast !== t.id) { cfg.tlast = t.id; cfg.tgain = (won ? 1 : -1) * ((POINTS[t.on] || [])[lost] || 0); cfg.tp = (cfg.tp || 0) + cfg.tgain; save(); showTp(); net && tick(true); }
    const now = Rank.of(cfg.tp), old = Rank.of(cfg.tp - cfg.tgain), moved = humans && now.i !== old.i; pe.innerHTML = !humans ? '' : (`<p class="gain">${cfg.tgain > 0 ? '+' : '−'}${Math.abs(cfg.tgain)} Ranked-Punkte${moved ? (cfg.tgain > 0 ? ' · Aufgestiegen zu ' + now.name + '!' : now.i === 6 ? ' · Willkommen in der Elohell' : ' · Abgestiegen zu ' + now.name) : ''}</p>`) + Rank.card(cfg.tp || 0); } $('e-lobby').textContent = !on ? 'Lobby' : done ? 'Neues Ranked' : 'Nächstes Spiel wählen'; }
function endInfo() { tourEnd(); const V = L.on ? now_() : null, w = V ? V.s.filter((s, i) => s.k && !s.o && !s.r && i !== V.you).map(s => s.n) : [], rd = V ? V.s.filter((s, i) => s.k && !s.o && s.r && i !== V.you).map(s => s.n) : []; $('e-again').disabled = L.on && !!(owner() ? L.auto : L.r); $('e-w').textContent = !L.on ? '' : owner() ? (L.auto ? 'Warte auf ' + (w.join(', ') || 'die anderen') + ' …' : rd.length ? rd.join(', ') + (rd.length > 1 ? ' sind' : ' ist') + ' bereit für eine Revanche.' : '') : L.r ? 'Bereit. Der Gastgeber startet die Revanche.' : ''; }
function finish(S) {
  if (G.mode !== 'guest' && !G.counted && T.on) { G.counted = true; T.s[S.o]++; L.seats.forEach((q, i) => { (q.used = q.used || []).push(L.pk[i]); T.x[tmOf(i, L.seats.length)].push(L.pk[i]); }); }
  botAward(S);
  if (!G.noted) { G.noted = true; Notes.record(G.picks, G.me, S.o, S.U, i => tmOf(i, G.n), hudTp.some((t, i) => t != null && tmOf(i, G.n) !== G.tm)); }
  const won = S.o === G.tm, t = S.t / 30, w = S.y[0], du = G.duo, foe = G.names[1 - G.me] || ''; $('e-t').textContent = won ? 'Sieg' : 'Niederlage'; $('end').classList.toggle('won', won);
  $('e-s').textContent = ({ blood: won ? 'Erstes Blut: Du hast ' + foe + ' besiegt' : 'Erstes Blut: ' + foe + ' hat dich besiegt', kills: (won ? 'Euer' : 'Das andere') + ' Team hat zuerst ' + G.R.k + ' Kills geschafft', tower: won ? (du ? 'Ihr habt' : 'Du hast') + ' den ersten Turm zerstört' : (du ? 'Euer' : 'Dein') + ' Turm ist als Erster gefallen', cs: (won ? (du ? 'Ihr habt' : 'Du hast') : du ? 'Das andere Team hat' : foe + ' hat') + ' zuerst ' + G.R.c + ' Minions geschafft', nexus: won ? 'Der gegnerische Nexus ist gefallen' : (du ? 'Euer' : 'Dein') + ' Nexus ist gefallen' })[w] + '. Dauer: ' + clock(t) + ' Minuten.';
  $('e-tab').innerHTML = S.U.map((u, i) => `<div class="t${tmOf(i, G.n) === G.tm ? 0 : 1}"><img src="${faces[G.picks[i]]}" alt=""><b>${esc(G.names[i])}</b><span>Stufe ${u.lvl}</span><span>${u.k} / ${u.d} / ${u.as} <small>K/D/A</small></span><span>${u.cs} Minions</span></div>`).join(''); $('e-recap').innerHTML = G.rc && S.t - G.rc.tick < 240 ? G.rc.html : ''; dmgChart(S.U); $('e-again').textContent = L.on ? 'Revanche' : 'Noch einmal'; L.auto = false; show('end'); endInfo(); view.lock = true; Snd.play(won ? 'win' : 'lose', 1);
}
/* Schaden an Champions: Balkenlänge im Verhältnis zum Höchstwert, Prozent vom Gesamtschaden aller */
function dmgChart(U) {
  const max = Math.max(1, ...U.map(u => u.dd)), sum = U.reduce((a, u) => a + u.dd, 0) || 1;
  $('e-dmg').innerHTML = '<h3>Schaden an Champions</h3>' + U.map((u, i) => [u.dd, i]).sort((a, b) => b[0] - a[0]).map(([d, i]) => `<div class="t${tmOf(i, G.n) === G.tm ? 0 : 1}${d === max && d > 0 ? ' top' : ''}"><img src="${faces[G.picks[i]]}" alt=""><b>${esc(G.names[i])}</b><u><i style="width:${(d / max * 100).toFixed(1)}%"></i></u><span>${d.toLocaleString('de-DE')}</span><em>${Math.round(d / sum * 100)} %</em></div>`).join('');
}
const clock = t => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0');

/* ---------- Spielanzeige ---------- */
const C = {}; const put = (k, v) => { if (C[k] !== v) { C[k] = v; $(k).textContent = v; } }, wid = (k, v) => { v = v.toFixed(1) + '%'; if (C[k] !== v) { C[k] = v; $(k).style.width = v; } };
function buildHud() {
  $('feed').textContent = ''; $('recap').hidden = true; G.rc = null; G.hits = []; G.casts = [];
  for (const k in C) delete C[k]; const c = G.picks[G.me]; $('pt-i').src = faces[c]; $('abs').innerHTML = `<div class="ab pa" data-s="-1">${Ico.ab(c, -1)}<em id="ph"></em></div>` + [0, 1, 2, 3, 4, 5].map(i => `<button class="ab${i > 3 ? ' sp' : ''}" data-s="${i}">${Ico.ab(c, i)}<u></u><em></em><kbd>${KEYS[i]}</kbd></button>`).join('');
  { const nm = t => G.names.filter((_, i) => tmOf(i, G.n) === t).join(' & '); const who = t => G.names.map((n, i) => tmOf(i, G.n) !== t ? null : (!hudTp.some((v, j) => v != null && tmOf(j, G.n) !== G.tm) ? (i === G.me ? `<span class="rk" title="Bot-Rang ${Rank.botOf(cfg.bp || 0).name}">${Rank.botSvg(Rank.botOf(cfg.bp || 0).i)}</span>` : '') : hudTp[i] == null ? '' : `<span class="rk" title="${Rank.of(hudTp[i]).name}, ${hudTp[i]} RP">${Rank.svg(hudTp[i])}</span>`) + esc(n)).filter(Boolean).join(' &amp; '); $('t-me').innerHTML = who(G.tm); $('t-en').innerHTML = who(1 - G.tm); $('t-lab').textContent = G.R.k === 1 ? 'Minions von 60' : G.R.k ? 'Kills von ' + G.R.k : 'Kills'; } $('ally').hidden = !G.duo; if (G.duo) $('ally').innerHTML = `<span><img src="${faces[G.picks[G.mate]]}" alt=""><em id="al-t"></em></span><b><span>${esc(G.names[G.mate])}</span><span class="r" id="al-r">R</span></b><u><i id="al-h"></i></u><u class="m"><i id="al-m"></i></u>`; $('shop-l').innerHTML = ['Zum Start (nur einer)', 'Teile', 'Fertige Gegenstände'].map((h, t) => `<h3>${h}</h3>` + Sim.ITEMS.map((it, i) => it.t !== t ? '' : `<button data-i="${i}"${it.u ? ' class="eff"' : ''}>${Ico.it(i)}<b>${it.n}</b><span>${it.c}</span><small>${it.d}</small>${it.from ? `<i>${it.from.map(f => `<s data-f="${f}">${Ico.it(f)}</s>`).join('')}</i>` : ''}</button>`).join('')).join(''); G.sb = [...document.querySelectorAll('#shop-l button')].map(b => ({ b, i: +b.dataset.i, p: b.querySelector('span'), f: [...b.querySelectorAll('s')] })); G.ab = [...document.querySelectorAll('#abs button')].map(b => ({ b, u: b.querySelector('u'), e: b.querySelector('em') })); G.rd = []; qcUi(); $('tab').hidden = true;
}
const tips = (el, html) => { const t = $('tip'); t.innerHTML = html; t.hidden = false; const r = el.getBoundingClientRect(), q = t.getBoundingClientRect(), z = parseFloat(getComputedStyle(document.body).getPropertyValue('--zt')) || 1; t.style.left = Math.max(8, Math.min(innerWidth - q.width - 8, r.left + r.width / 2 - q.width / 2)) / z + 'px'; t.style.top = Math.max(8, r.top - q.height - 12) / z + 'px'; };
/* Werte einer Fähigkeit: normal nur das Ergebnis, mit Umschalt die ganze Rechnung */
const SC = { ad: ['deines Angriffs', 'a'], ap: ['deiner Magie', 'm'], maxhp: ['deines maximalen Lebens', 'h'] }, N1 = v => (Math.round(v * 10) / 10).toLocaleString('de-DE');
const statOf = u => ({ lvl: u ? u.lvl : 1, ad: u ? u.st[0] : 0, ap: u ? u.st[1] : 0, maxhp: u ? u.maxhp : 0 });
function vals(v, x, u, full) { const o = statOf(u); return (v || []).map(q => { const ks = Object.keys(q[4]), t = u ? Math.round(Sim.val(q, o)) : null, art = { p: ' <i>(körperlich)</i>', m: ' <i>(Magie)</i>', s: '', h: '' }[q[1]]; if (!full) return t == null ? '' : `<span class="vl"><span>${q[0]}${art}</span><b class="c${q[1]}">${t}</b></span>`; const b = q[2] + q[3] * (o.lvl - 1), pt = []; if (q[2] || q[3]) pt.push(`<em>${N1(b)}</em> Grundwert${q[3] ? ` (+${N1(q[3])} pro Stufe)` : ''}`); for (const k of ks) pt.push(`<em class="s${SC[k][1]}">${N1(q[4][k] * 100)} %</em> ${SC[k][0]}${u ? ` = <em class="s${SC[k][1]}">${N1(q[4][k] * o[k])}</em>` : ''}`); return `<span class="vl"><span>${q[0]}${art}</span>${t == null ? '' : `<b class="c${q[1]}">${t}</b>`}</span><span class="fm">${pt.join('<br>+ ')}</span>`; }).join('') + (full && x ? `<span class="fx">${x}</span>` : ''); }
const SH = '<span class="sh"><kbd>Umschalt</kbd> halten für die genaue Rechnung</span>', dmgNote = v => (v || []).some(q => q[1] === 'p' || q[1] === 'm') ? '<span class="fx">Davon gehen noch Rüstung oder Magieschutz des Ziels ab.</span>' : '';
function abTip(s) { const c = G.picks[G.me], u = cur && cur.U[G.me], f = ui.shift; if (s < 0) { const p = Sim.CH[c].p; return `<b>${p[0]}</b><small>Passiv, wirkt von allein</small>${p[1]}${vals(p[2], p[3], u, f)}${f || !(p[2].length || p[3]) ? '' : SH}`; } const a = Sim.abil(c, s), l = u ? u.lvl : 1, h = u ? u.st[6] : 0, cd = s < 4 ? a.cd * 100 / (100 + h) * (1 - .018 * (l - 1)) : a.cd; return `<b>${a.n}</b><small>${s < 4 ? a.mp + ' Mana, ' : ''}${N1(cd)} Sekunden Abklingzeit${s === 3 ? ', ab Stufe ' + Sim.ULT_LVL : ''}</small>${a.d}${vals(a.v, a.x, u, f)}${f ? dmgNote(a.v) + (s < 4 ? `<span class="fx">Abklingzeit: ${N1(a.cd)} s Grundwert, −1,8 % pro Stufe${h ? `, ${h} Fähigkeitstempo verkürzt um ${Math.round(h / (100 + h) * 100)} %` : ''}.</span>` : '') : SH}`; }
const tipShow = (el, fn, side) => { tipOn = { el, fn, side }; tipDraw(); }, tipHide = () => { tipOn = null; $('tip').hidden = true; };
function tipDraw() { if (!tipOn || !tipOn.el.isConnected) return; tips(tipOn.el, tipOn.fn()); if (tipOn.side) { const t = $('tip'), r = $('shop').getBoundingClientRect(), b = tipOn.el.getBoundingClientRect(), q = t.getBoundingClientRect(), z = parseFloat(getComputedStyle(document.body).getPropertyValue('--zt')) || 1; t.style.left = Math.min(innerWidth - q.width - 8, r.right + 10) / z + 'px'; t.style.top = Math.max(8, Math.min(innerHeight - q.height - 8, b.top - 10)) / z + 'px'; } }
function setShift(on) { if (!!ui.shift === on) return; ui.shift = on; if (tipOn && !$('tip').hidden) tipDraw(); if (screen === 'select') drawSel(true); }
addEventListener('keydown', e => { if (e.key === 'Shift') setShift(true); }, true); addEventListener('keyup', e => { if (e.key === 'Shift') setShift(false); }, true); addEventListener('blur', () => setShift(false));
/* Gegenstand: jede Zeile einzeln, Erklärung der Werte, Bauplan */
function itTip(i, sell) { const I = Sim.ITEMS, it = I[i], u = cur && cur.U[G.me], pr = u ? Sim.price(u.items, i).c : it.c, up = I.map((q, k) => k).filter(k => (I[k].from || []).includes(i)), rest = it.from ? it.c - it.from.reduce((a, f) => a + I[f].c, 0) : 0, n = u ? u.items.filter(q => q === i).length : 0; return `<b>${it.n}</b><small>${sell ? `Klick verkauft für ${Math.round(it.c * .6)} Gold` : pr < it.c ? `${pr} Gold mit deinen Teilen (sonst ${it.c})` : it.c + ' Gold'}${n > 1 ? `, du hast ${n} Stück` : ''}</small>${it.l.map(l => `<span class="li">${l}</span>`).join('')}${it.x ? `<span class="fx big">${it.x}</span>` : ''}${it.nt.map(t => `<span class="fx">${t}</span>`).join('')}${it.u ? '<span class="fx">Der Spezialeffekt wirkt nur einmal, auch wenn du den Gegenstand doppelt hast.</span>' : ''}${it.from ? `<span class="fx">Bauplan: ${it.from.map(f => `${I[f].n} (${I[f].c})`).join(' + ')}${rest ? ` + ${rest} Gold` : ''}</span>` : ''}${up.length ? `<span class="fx">Wird gebraucht für: ${up.map(k => I[k].n).join(', ')}</span>` : ''}<span class="fx">${it.t === 0 && !it.pot ? 'Nur ein Startgegenstand gleichzeitig.' : it.boot ? 'Nur ein Paar Stiefel gleichzeitig.' : it.pot ? '' : 'Mehrfach kaufbar, alle Werte zählen zusammen.'}</span>`; }
$('abs').onmouseover = e => { const b = e.target.closest('.ab'); if (!b || !G) return; const s = +b.dataset.s; if (s >= 0) ui.aim = s; tipShow(b, () => abTip(s)); }; $('abs').onmouseout = () => { tipHide(); ui.aim = null; };
$('shop-l').onmouseover = e => { const b = e.target.closest('button'); if (b && G) tipShow(b, () => itTip(+b.dataset.i), 1); }; $('shop-l').onmouseout = tipHide;
$('abs').onclick = e => { const b = e.target.closest('button'); if (b && cur) { const s = +b.dataset.s, u = cur.U[G.me], f = Sim.abil(G.picks[G.me], s).k === 'self' ? u : view.foe(cur, u.x, u.z), t = !f ? { x: u.x + Math.cos(u.a) * 6, z: u.z + Math.sin(u.a) * 6 } : f; cast(s, t.x, t.z); } };
$('its').onmouseover = e => { const b = e.target.closest('button'); if (b) tipShow(b, () => itTip(+b.dataset.t, 1)); }; $('its').onmouseout = tipHide; $('its').onclick = e => { const b = e.target.closest('button'); if (b) { cmd('sell', +b.dataset.i); $('tip').hidden = true; } };
const tabTip = i => { const it = Sim.ITEMS[i]; return `<b>${it.n}</b><small>${it.c} Gold</small>${it.l.map(l => `<span class="li">${l}</span>`).join('')}${it.x ? `<span class="fx big">${it.x}</span>` : ''}`; };
$('tab').onmouseover = e => { const b = e.target.closest('i[data-t]'); if (b) tipShow(b, () => tabTip(+b.dataset.t)); else tipHide(); }; $('tab').onmouseleave = tipHide;
const toggleShop = () => { $('shop').hidden = !$('shop').hidden; tipHide(); C.bg = null; }; const drink = () => { if (!cur) return; const u = cur.U[G.me]; if (u.f & 1) return; if (!u.pots) return hint('Kein Heiltrank dabei'); if (u.pot > 0) return hint('Der Trank wirkt noch'); if (u.hp >= u.maxhp) return hint('Dein Leben ist voll'); cmd('pot'); }; $('pot').onclick = drink; $('gold').onclick = toggleShop; $('shop-l').onclick = e => { const b = e.target.closest('button'); if (!b || !cur) return; const i = +b.dataset.i, u = cur.U[G.me], no = 0; buyItem(u, i); };
$('rec').onclick = () => { if (cur && G.ri != null) buyItem(cur.U[G.me], G.ri); }; $('rec').onmouseover = () => { if (G && G.ri != null) tipShow($('rec'), () => itTip(G.ri)); }; $('rec').onmouseout = tipHide;
/* Was ein Klick kauft: den Gegenstand selbst, sonst so viele fehlende Teile wie das Gold hergibt */
function buyPlan(u, i) {
  if (!Sim.cantBuy(u.items, u.gold, u.pots, i)) return [i];
  let items = u.items.slice(), gold = u.gold; const out = [], have = items.slice();
  const walk = f => { if (!Sim.cantBuy(items, gold, u.pots, f)) { const p = Sim.price(items, f); gold -= p.c; items = items.filter((_, k) => !p.use.includes(k)); items.push(f); out.push(f); return; } parts(f); };
  const parts = w => { for (const f of Sim.ITEMS[w].from || []) { const k = have.indexOf(f); if (k >= 0) { have.splice(k, 1); continue; } walk(f); } };
  parts(i); return out;
}
function buyItem(u, i) { const list = buyPlan(u, i); if (!list.length) return hint(Sim.cantBuy(u.items, u.gold, u.pots, i)); for (const q of list) cmd('buy', q); Snd.play('buy', .9); }
let nT, hT; function news(a, b = '') { const n = $('news'); n.textContent = a; if (b) { const s = document.createElement('small'); s.textContent = b; n.append(s); } n.classList.add('on'); clearTimeout(nT); nT = setTimeout(() => n.classList.remove('on'), 3200); } function hint(t) { $('hint').textContent = t; $('hint').classList.add('on'); clearTimeout(hT); hT = setTimeout(() => $('hint').classList.remove('on'), 1400); Snd.play('no', .5); }
/* Todesrückblick: Schaden am eigenen Champion der letzten 10 Sekunden, nach Verursacher */
view.onCast = e => { if (!G) return; const t = e[6]; (G.casts = G.casts || []).push([t, e[2], e[3]]); while (G.casts.length && G.casts[0][0] < t - 300) G.casts.shift(); };
view.onHit = e => { if (!G || e[2] !== G.me + 1) return; const t = e[6]; (G.hits = G.hits || []).push([t, e[3], e[4], e[7] || 0, e[8]]); while (G.hits.length && G.hits[0][0] < t - 300) G.hits.shift(); };
/* Todesrueckblick: je Gegner jede Quelle mit Treffern und Schaden, dazu eingesetzte Faehigkeiten ohne Schaden */
function recapSrc(src, k) {
  const c = src ? G.picks[src - 1] : 0, n = +k;
  if (src && k !== '' && n >= 0) { const a = Sim.abil(c, n); return [Ico.ab(c, n), a.n, KEYS[n]]; }
  if (src && k === 'P') return [Ico.ab(c, -1), Sim.CH[c].p[0], 'Passiv'];
  return ['', { A: 'Normale Angriffe', I: 'Gegenstände', B: 'Brand', G: 'Geschütz', T: 'Turm', M: 'Minions', F: 'Basis', P: 'Sonstiges' }[k] || 'Sonstiges', ''];
}
function recap(tick) {
  const by = new Map(); let sum = 0, mag = 0;
  for (const [t, a, mt, src, k] of G.hits || []) {
    if (t < tick - 300) continue;
    let q = by.get(src); if (!q) by.set(src, q = { sum: 0, k: new Map() });
    let r = q.k.get(k); if (!r) q.k.set(k, r = { n: 0, a: 0, m: 0 });
    r.n++; r.a += a; q.sum += a; sum += a; if (mt) { r.m += a; mag += a; }
  }
  const casts = (G.casts || []).filter(c => c[0] >= tick - 300); G.hits = []; if (!sum) return;
  const top = Math.max(...[...by.values()].flatMap(q => [...q.k.values()].map(r => r.a)));
  const html = `<h4>Todesrückblick<b>${sum} Schaden</b></h4>` + [...by].sort((a, b) => b[1].sum - a[1].sum).map(([src, q]) => {
    const head = src ? `<img src="${faces[G.picks[src - 1]]}" alt=""><span>${esc(G.names[src - 1])}<small>${Sim.CH[G.picks[src - 1]].n}</small></span>` : '<i></i><span>Minions und Türme</span>';
    const rows = [...q.k].sort((a, b) => b[1].a - a[1].a).map(([k, r]) => { const [ic, name, key] = recapSrc(src, k), m = r.m / r.a; return `<div class="rl"><em>${ic}</em><span>${key ? `<kbd>${key}</kbd>` : ''}${name}${r.n > 1 ? ` <small>×${r.n}</small>` : ''}</span><b class="${m > .5 ? 'mg' : 'ph'}">${r.a}</b><u><s class="ph" style="width:${((r.a - r.m) / top * 100).toFixed(1)}%"></s><s class="mg" style="width:${(r.m / top * 100).toFixed(1)}%"></s></u></div>`; }).join('');
    const extra = src ? [...new Set(casts.filter(c => c[1] === src && !q.k.has(c[2])).map(c => c[2]))] : [];
    return `<section><header>${head}<b>${q.sum}</b></header>${rows}${extra.length ? `<p>Außerdem benutzt ${extra.map(k => { const [ic, name] = recapSrc(src, k); return `<em title="${name}">${ic}</em>${name}`; }).join(' ')}</p>` : ''}</section>`;
  }).join('') + `<footer><span class="ph">${Math.round((sum - mag) / sum * 100)} % körperlich</span><span class="mg">${Math.round(mag / sum * 100)} % Magie</span></footer>`;
  G.rc = { html, tick }; $('recap').innerHTML = html; $('recap').hidden = false;
}
function feed(e) {
  const d = document.createElement('div'), img = id => id ? `<img class="t${tmOf(id - 1, G.n) === G.tm ? 0 : 1}" src="${faces[G.picks[id - 1]]}" alt="">` : '<i></i>';
  d.innerHTML = img(e[2]) + '<svg viewBox="0 0 16 16"><path d="M3 8h9M9 4l4 4-4 4" fill="none" stroke="currentColor" stroke-width="2"/></svg>' + img(e[3]); $('feed').append(d); while ($('feed').children.length > 4) $('feed').firstChild.remove(); setTimeout(() => d.remove(), 6000);
}
view.onNews = e => { const me = G.me + 1; if (e[1] === 'kill') { feed(e); if (e[3] === me) recap(e[6]); } if (e[1] === 'tower') { const o = e[2] === G.tm; news(o ? (G.duo ? 'Euer' : 'Dein') + ' Turm ist gefallen' : 'Gegnerischer Turm zerstört', o ? '' : (G.duo ? '250 Gold für jeden' : '350 Gold')); Snd.play(o ? 'killed' : 'kill', .8); return; } const mine = e[2] === me, dead = e[3] === me, K = G.names[e[2] - 1], D = G.names[e[3] - 1], good = tmOf(e[3] - 1, G.n) !== G.tm; news(e[2] === 0 ? (dead ? 'Du bist gefallen' : D + ' ist gefallen') : mine ? 'Du hast ' + D + ' besiegt' : dead ? K + ' hat dich besiegt' : K + ' hat ' + D + ' besiegt', e[5] ? 'Shutdown! ' + e[5] + ' Gold extra' : e[4] === 1 ? 'Erstes Blut' : e[4] > 2 ? e[4] + ' Kills in Folge' : ''); Snd.play(good ? 'kill' : 'killed', .9); };
function hud(S) {
  const u = S.U[G.me], sum = t => S.U.reduce((a, h, i) => a + (tmOf(i, G.n) === t ? h[G.R.k === 1 ? 'cs' : 'k'] : 0), 0); put('t-k', sum(G.tm)); put('t-d', sum(1 - G.tm)); if (G.duo) { const a = S.U[G.mate], d = a.f & 1, rr = a.lvl >= Sim.ULT_LVL && a.cd[3] <= 0; wid('al-h', a.hp / a.maxhp * 100); wid('al-m', a.mp / a.maxmp * 100); put('al-t', d ? Math.ceil(a.resp) : ''); if (C.ad !== d) { C.ad = d; $('ally').classList.toggle('dead', !!d); } if (C.ar !== rr) { C.ar = rr; $('al-r').classList.toggle('on', rr); } } { const vk = u.f & 1 ? '' : u.f & 16 ? 'on inv' : u.f & 4096 ? 'on bush' : ''; if (C.vk !== vk) { C.vk = vk; $('veil').className = vk; } if (G.picks[G.me] > 4 && C.heat !== u.heat) { C.heat = u.heat; $('ph').textContent = u.heat || ''; } if (ui.tab) tabUi(S); } { const L_ = S.U.map((h, i) => i !== G.me && h.f & 1 ? `<span class="t${tmOf(i, G.n) === G.tm ? 0 : 1}"><img src="${faces[G.picks[i]]}" alt=""><b>${Math.ceil(h.resp)}</b></span>` : '').join(''); if (C.dl !== L_) { C.dl = L_; $('deads').innerHTML = L_; } } put('t-time', clock(S.t / 30)); put('pt-l', u.lvl); const T = Math.max(u.maxhp, u.hp + u.sh); wid('hp-f', u.hp / T * 100); wid('hp-g', u.hp / T * 100); const lo = u.hp / u.maxhp; view.low = u.f & 1 ? 0 : Math.max(0, 1 - lo / .3) * .8; if (C.lo !== (lo < .25 ? 2 : lo < .5 ? 1 : 0)) { C.lo = lo < .25 ? 2 : lo < .5 ? 1 : 0; const b = $('hp-f').parentNode; b.classList.toggle('low', C.lo === 2); b.classList.toggle('mid', C.lo === 1); } if (C.tk !== T) { C.tk = T; $('hp-k').style.setProperty('--k', 10000 / T + '%'); } wid('hp-s', (u.hp + u.sh) / T * 100); wid('mp-f', u.mp / u.maxmp * 100); put('hp-t', Math.ceil(u.hp) + ' / ' + u.maxhp + (u.sh > 0 ? ' (+' + Math.round(u.sh) + ')' : '')); put('mp-t', Math.floor(u.mp) + ' / ' + u.maxmp); put('gold-t', u.gold); put('shop-g', u.gold + ' Gold');
  if (C.xp !== u.xp) { C.xp = u.xp; $('pt-x').style.strokeDasharray = u.xp + ' 100'; } const dead = u.f & 1; if (C.dead !== dead) { C.dead = dead; $('pt').classList.toggle('dead', !!dead); } put('pt-r', dead ? Math.ceil(u.resp) : ''); if (!dead && !$('recap').hidden && G.rc && S.t - G.rc.tick > (G.rc.back || (G.rc.back = S.t - G.rc.tick + 180))) $('recap').hidden = true;
  G.ab.forEach((a, i) => { const A = Sim.abil(G.picks[G.me], i), cd = u.cd[i] / 10, lock = i === 3 && u.lvl < Sim.ULT_LVL, oom = u.mp < A.mp, key = lock ? 'L' : cd > 0 ? cd.toFixed(1) : oom ? 'M' : 'R'; if (G.rd[i] === key) return; if (key === 'R' && G.rd[i] && G.rd[i] !== 'M') { a.b.classList.remove('pop1'); void a.b.offsetWidth; a.b.classList.add('pop1'); } G.rd[i] = key; if (cd > 0 && !(G.mx && G.mx[i] >= cd)) (G.mx = G.mx || [])[i] = cd; if (!(cd > 0) && G.mx) G.mx[i] = 0; a.u.style.setProperty('--p', cd > 0 ? (100 - cd / G.mx[i] * 100) + '%' : '100%'); a.e.textContent = lock ? '5' : cd > 0 ? (cd > 1 ? Math.ceil(cd) : cd.toFixed(1)) : ''; a.b.className = 'ab' + (cfg.qc[i] && i < 5 ? ' qk' : '') + (i > 3 ? ' sp' : '') + (lock ? ' no' : cd > 0 ? '' : oom ? ' oom' : ' rd') + (key === 'R' && a.b.classList.contains('pop1') ? ' pop1' : ''); });
  const ik = u.items.join(); if (C.ik !== ik) { C.ik = ik; $('its').innerHTML = [0, 1, 2, 3, 4, 5].map(i => u.items[i] == null ? '<div></div>' : `<button data-i="${i}" data-t="${u.items[i]}" aria-label="${Sim.ITEMS[u.items[i]].n}">${Ico.it(u.items[i])}</button>`).join(''); }
  // Empfehlung: nächster fertiger Gegenstand des Champions und seine fehlenden Teile
  const bk = ik + '|' + u.pots; if (C.bk !== bk) { C.bk = bk; const own = u.items.slice(), B = Sim.CH[G.picks[G.me]]; G.goal = B.build.find(w => { const q = own.indexOf(w); if (q >= 0) own.splice(q, 1); return q < 0; }); G.rec = new Set(!u.items.length ? [B.start, Sim.POT] : G.goal == null ? [] : [G.goal, ...(Sim.ITEMS[G.goal].from || []).filter((f, i, a) => a.filter(q => q === f).length > u.items.filter(q => q === f).length)]); C.bg = null; $('pot').hidden = !u.pots; $('pot').innerHTML = Ico.it(Sim.POT) + '<b>' + u.pots + '</b><kbd>G</kbd>'; }
  const bg = bk + Math.floor(u.gold / 10); if (C.bg !== bg) { C.bg = bg; const can = [...G.rec].some(i => i !== Sim.POT && !Sim.cantBuy(u.items, u.gold, u.pots, i)); $('gold').classList.toggle('can', can);
    { const ri = !u.items.length ? Sim.CH[G.picks[G.me]].start : G.goal ?? null, b = $('rec'); if (ri !== G.ri || !b.firstChild.firstChild) { G.ri = ri; b.firstChild.innerHTML = ri == null ? '' : Ico.it(ri); } b.hidden = ri == null; if (ri != null) { b.children[1].textContent = Sim.price(u.items, ri).c; b.classList.toggle('can', !!buyPlan(u, ri).length); b.setAttribute('aria-label', 'Empfohlen: ' + Sim.ITEMS[ri].n); } } if (!$('shop').hidden || G.sbk !== bk) { G.sbk = bk; for (const s of G.sb) { const p = Sim.price(u.items, s.i); s.p.textContent = p.c; s.p.classList.toggle('cheap', p.c < Sim.ITEMS[s.i].c); s.b.classList.toggle('tip1', G.rec.has(s.i)); s.b.classList.toggle('poor', !!Sim.cantBuy(u.items, u.gold, u.pots, s.i)); const have = p.use.map(q => u.items[q]); s.f.forEach(e => { const q = have.indexOf(+e.dataset.f); e.classList.toggle('own', q >= 0); if (q >= 0) have.splice(q, 1); }); } } }
  const sk = u.st.join() + u.ms; if (C.sk !== sk) { C.sk = sk; $('stt').classList.toggle('many', !!(u.st[6] || u.st[7] || u.st[8] || u.st[9] || u.st[10])); $('stt').innerHTML = [['Angriff', u.st[0]], ['Magie', u.st[1]], ['Rüstung', u.st[2]], ['Magieschutz', u.st[3]], ['Tempo', (u.st[4] / 100).toFixed(2).replace('.', ',')], ['Laufen', Math.round(u.ms * 85)], ...[['Fähigkeitstempo', u.st[6]], ['Lebensraub', u.st[10] && u.st[10] + ' %'], ['Rüst.-Durchdr.', u.st[7] || u.st[9] ? [u.st[7] && u.st[7] + ' %', u.st[9]].filter(Boolean).join(' + ') : 0], ['Magie-Durchdr.', u.st[8] && u.st[8] + ' %']].filter(a => a[1])].map(a => `<dt>${a[0]}</dt><dd>${a[1]}</dd>`).join(''); }
  put('ping', Math.round(fps) + ' Bilder/s' + (G.mode === 'guest' && L.rtt ? ', ' + Math.round(Math.max(1, L.rtt)) + ' ms' : '')); if (dead && !G.dm) { G.dm = 1; ui.aim = null; } if (!dead) G.dm = 0;
}
function tabUi(S) { const k = S.U.map(u => [u.items, u.cs, u.lvl, u.k, u.d, u.as, u.bo, u.f & 1 ? Math.ceil(u.resp) : 0].join()).join('|'); if (C.tab === k) return; C.tab = k; $('tab').innerHTML = S.U.map((_, i) => i).sort((a, b) => (tmOf(a, G.n) === G.tm) - (tmOf(b, G.n) === G.tm) || a - b).map(i => { const u = S.U[i]; return `<div class="${tmOf(i, G.n) === G.tm ? '' : 'f'}"><em class="pf"><img src="${faces[G.picks[i]]}" alt="">${u.f & 1 ? `<u>${Math.ceil(u.resp)}</u>` : ''}</em><span><b>${esc(G.names[i])}</b><small>${Sim.CH[G.picks[i]].n}, Stufe ${u.lvl}</small></span><span class="i">${[0, 1, 2, 3, 4, 5].map(q => u.items[q] == null ? '<i></i>' : `<i data-t="${u.items[q]}">${Ico.it(u.items[q])}</i>`).join('')}</span><span class="c">${u.cs}<small>Minions</small></span><span class="c">${u.k}/${u.d}/${u.as}<small>K/D/A</small></span><span class="c bo">${u.bo || ''}<small>${u.bo ? 'Kopfgeld' : ''}</small></span></div>`; }).join(''); }
const mc = $('map').getContext('2d'); function minimap(S) { const c = mc, sd = G.tm ? -1 : 1, X = x => 260 + x * sd * 4.6, Z = z => 58 + z * sd * 4.6; c.clearRect(0, 0, 520, 116); c.fillStyle = '#a58f88'; c.beginPath(); for (let x = -53; x <= 53; x++) c.lineTo(X(x), Z(Sim.halfW(x))); for (let x = 53; x >= -53; x--) c.lineTo(X(x), Z(-Sim.halfW(x))); c.fill(); c.fillStyle = '#6d8f4c'; for (const b of M.bushes) { c.beginPath(); c.ellipse(X(b.x), Z(b.z), b.rx * 4.6, b.rz * 4.6, 0, 0, 7); c.fill(); } S.R.forEach((r, i) => { if (r) { c.fillStyle = '#4fae5a'; c.beginPath(); c.arc(X(M.relics[i].x), Z(M.relics[i].z), 5, 0, 7); c.fill(); } }); const col = t => t === G.tm ? '#2f86e0' : '#e0402f'; STR.forEach((o, i) => { if (S.s[i] <= 0) return; c.fillStyle = col(i / 3 | 0); const r = i % 3 === 2 ? 13 : 9; c.fillRect(X(o.x) - r, Z(o.z) - r, r * 2, r * 2); c.strokeStyle = '#33202f'; c.lineWidth = 2; c.strokeRect(X(o.x) - r, Z(o.z) - r, r * 2, r * 2); }); for (const m of S.M) { c.fillStyle = col(m.team); c.beginPath(); c.arc(X(m.x), Z(m.z), 4.5, 0, 7); c.fill(); } S.U.forEach((u, i) => { if (u.f & 1 || (tmOf(i, G.n) !== G.tm && u.f & 4096)) return; c.save(); c.beginPath(); c.arc(X(u.x), Z(u.z), 14, 0, 7); c.fillStyle = col(tmOf(i, G.n)); c.fill(); c.lineWidth = 4; c.strokeStyle = i === G.me ? '#fff3e2' : col(tmOf(i, G.n)); c.stroke(); c.clip(); if (img[G.picks[i]].complete) c.drawImage(img[G.picks[i]], X(u.x) - 13, Z(u.z) - 13, 26, 26); c.restore(); }); c.strokeStyle = '#fff3e2'; c.lineWidth = 2.5; c.beginPath(); for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { const g = view.ground(a * innerWidth, b * innerHeight); c.lineTo(X(g.x), Z(g.z)); } c.closePath(); c.stroke(); }
const img = faces.map(f => { const i = new Image(); i.src = f; return i; });
let mdn = false; $('map').onpointerdown = e => { mdn = true; mapGo(e); e.stopPropagation(); }; $('map').onpointermove = e => mdn && mapGo(e); function mapGo(e) { const r = $('map').getBoundingClientRect(), sd = G.tm ? -1 : 1, x = ((e.clientX - r.left) / r.width * 520 - 260) / 4.6 * sd, z = ((e.clientY - r.top) / r.height * 116 - 58) / 4.6 * sd; if (e.buttons & 2) cmd('m', +x.toFixed(2), +z.toFixed(2)); else if (view.lock) ui.peek = { x: Sim.clamp(x, -52, 52), z: Sim.clamp(z, -8, 8) }; else { view.focus.set(Sim.clamp(x, -52, 52), 0, Sim.clamp(z, -8, 8)); } }

/* ---------- Steuerung ---------- */
let cur = null, rdn = false, rlast = 0, held = null; const r2 = v => +v.toFixed(2);
function cast(s, x, z) { if (!cur || G.over >= 0) return; const u = cur.U[G.me], A = Sim.abil(G.picks[G.me], s); if (u.f & 1) return; if (s === 3 && u.lvl < Sim.ULT_LVL) return hint(A.n + ' gibt es ab Stufe ' + Sim.ULT_LVL); if (u.cd[s] > 3) return hint(A.n + ' lädt noch'); if (u.mp < A.mp) return hint('Nicht genug Mana'); if (A.k === 'air' && !cur.U.some((q, i) => tmOf(i, G.n) !== G.tm && q.f & 128)) return hint('Kein Champion ist in der Luft'); if (A.ai === 'pull' && !cur.U.some(q => q.qu) && u.cd[s] <= 0 && !(G.mode !== 'guest' && A.ok(G.g, G.g.heroes[G.me])) && G.mode !== 'guest') return hint('In keinem Gegner stecken Stacheln'); if (A.k === 'target') { if (!view.foe(cur, u.x, u.z)) return hint('Kein Ziel in Sicht'); const e = view.foe(cur, u.x, u.z); if (Math.hypot(e.x - u.x, e.z - u.z) > A.r + 1) return hint('Zu weit weg'); } cmd('c', s, r2(x), r2(z)); }
function order(click) { if (!cur) return; const g = ui.mouse, id = view.pick(cur, ui.mx, ui.my); if (id && click) { G.tgt = ui.tgt = id; view.tgId = -1; cmd('a', id); const e = id < 5 ? cur.U[id - 1] : id < 11 ? STR[id - 5] : cur.M.find(m => m.id === id); if (e) view.mark(e.x, e.z, 1); } else if (!id || !click) { if (!click && G.tgt) return; G.tgt = ui.tgt = 0; cmd('m', r2(g.x), r2(g.z)); if (click) view.mark(g.x, g.z); } }
const live = () => screen === 'hud' && G && !anyPop();
addEventListener('contextmenu', e => e.preventDefault());
/* Mauszeiger. Normalfall: der echte Windows-Zeiger mit eigenem Bild. Er läuft unabhängig von der Bildrate und kann nicht hängen.
   Nur wenn die Empfindlichkeit nicht 100 % ist (oder das Festhalten im Fenster anders nicht geht), wird die Maus eingefangen und der Zeiger selbst gezeichnet. */
const cv = $('gl'), curEl = $('cur'); let vm = false, want = false, lt = 0, hovEl = null, downEl = null, clipOk = null, lastMv = 0;
const curSvg = (s, a, b) => `<svg xmlns='http://www.w3.org/2000/svg' width='${s}' height='${s}' viewBox='0 0 32 32'><path d='M2 2L30 14 18 18.500 13.500 30z' fill='${a}' stroke='#1c0a16' stroke-width='3' stroke-linejoin='round'/><path d='M6.500 6.500L22 13.300 15.200 15.900 12.700 22.500z' fill='${b}'/></svg>`, uri = s => 'url("data:image/svg+xml,' + encodeURIComponent(s) + '")';
function curCss() { const s = cfg.cur, st = document.body.style, k = Math.round(s / 16), a = uri(curSvg(s, '#fff6dc', '#ff9d1e')), b = uri(curSvg(s, '#ffe1d8', '#ff1f1f')); st.setProperty('--cur', `${a} ${k} ${k},auto`); st.setProperty('--curf', `${b} ${k} ${k},auto`); curEl.style.width = curEl.style.height = s + 'px'; curEl.style.setProperty('--a', a); curEl.style.setProperty('--b', b); } curCss();
const track = e => { if (!vm) { ui.mx = e.clientX; ui.my = e.clientY; } };
const place = () => { const k = cfg.cur / 16; curEl.style.transform = `translate(${ui.mx - k}px,${ui.my - k}px)`; };
const needLock = () => cfg.sens !== 100 || (cfg.hold && clipOk === false);
function lockMouse() { if (vm || !want || !needLock()) return; if (app && app.lock) return app.lock(); try { const p = cv.requestPointerLock(); p && p.catch && p.catch(() => { }); } catch (e) { } }
/* Fenstergrenzen: die App hält den Windows-Zeiger im Spielfenster (nur nötig bei mehreren Bildschirmen) */
function clip(on) { if (!app || !app.clip) { clipOk = null; return; } Promise.resolve(app.clip(on)).then(v => { if (on) clipOk = v; }, () => { if (on) clipOk = false; }); }
const wantLock = () => { const w = screen === 'hud' && !anyPop() && document.hasFocus(), t = performance.now(); if (w === want) { if (w && t - lt > 700) { lt = t; if (needLock()) { if (!vm && app) lockMouse(); } else if (cfg.hold) clip(true); } return; } want = w; lt = t; if (w) { if (cfg.hold && cfg.sens === 100) clip(true); lockMouse(); } else { clip(false); if (vm) document.exitPointerLock(); } };
document.addEventListener('pointerlockchange', () => { const on = document.pointerLockElement === cv; if (on === vm) return; vm = on; curEl.hidden = !on; if (on) { place(); if (!want) document.exitPointerLock(); } else { hover(null); rdn = false; if (want && screen === 'hud' && G && G.over < 0 && document.hasFocus()) { want = false; if (!$('shop').hidden) { $('shop').hidden = true; tipHide(); } else openEsc(); } want = false; } });
/* Maus schütteln: ein heller Ring zeigt, wo der Zeiger ist */
let shX = 0, shD = 0, shN = 0, shT = 0; function shake() { const t = performance.now(), dx = ui.mx - shX; if (Math.abs(dx) < 28) return; const d = Math.sign(dx); shX = ui.mx; if (t - shT > 260) shN = 0; if (d !== shD) { shD = d; shN++; shT = t; if (shN > 4) { shN = 0; ui.find = 1; } } }
const over = () => { const e = document.elementFromPoint(ui.mx, ui.my); return e && e !== cv && e !== document.body && e !== document.documentElement ? e : null; };
function hover(e) { const b = e && e.closest('button,.ab,i[data-t]'); if (b === hovEl) return; const fire = (el, t) => el.dispatchEvent(new MouseEvent(t, { bubbles: true })); if (hovEl) { hovEl.classList.remove('hov'); if (hovEl.isConnected) fire(hovEl, 'mouseout'); } hovEl = b || null; if (b) { b.classList.add('hov'); fire(b, 'mouseover'); } }
addEventListener('pointermove', e => { if (vm) { const s = cfg.sens / 100, mv = Math.hypot(e.movementX, e.movementY); if (mv > 260 && mv > lastMv * 6) { lastMv = mv / 6; return; } lastMv = mv; /* einzelne Sprünge des Treibers verwerfen */ ui.mx = Sim.clamp(ui.mx + e.movementX * s, 0, innerWidth - 1); ui.my = Sim.clamp(ui.my + e.movementY * s, 0, innerHeight - 1); place(); shake(); const o = over(); hover(o); if (mdn) mapGo({ clientX: ui.mx, clientY: ui.my, buttons: e.buttons }); } else { track(e); shake(); } });
function openEsc() { $('esc-p').textContent = L.on ? 'Online läuft die Partie weiter.' : 'Das Spiel ist angehalten.'; $('esc').hidden = false; }
$('gl').addEventListener('pointerdown', e => { track(e); if (!live()) return; if (vm) { const o = over(); if (o) { if (o.closest('#map')) { mdn = true; mapGo({ clientX: ui.mx, clientY: ui.my, buttons: e.buttons }); return; } if (o.closest('button,.pop,#bar')) { downEl = e.button === 0 ? o.closest('button') : null; return; } } } else if (needLock()) { want = true; lockMouse(); } ui.mouse = view.ground(ui.mx, ui.my); if (e.button === 2 || e.pointerType === 'touch') { if (held != null) { held = null; ui.aim = null; } G.tgt = 0; rdn = true; rlast = performance.now(); order(true); } else if (e.button === 0) { if (held != null) { const s = held; held = null; ui.aim = null; s === 9 ? amove() : cast(s, ui.mouse.x, ui.mouse.z); } } });
addEventListener('pointerup', () => { rdn = false; mdn = false; ui.peek = null; if (vm && downEl) { const o = over(), b = downEl; downEl = null; if (o && o.closest('button') === b) b.click(); } }); addEventListener('blur', () => { clip(false); want = false; rdn = false; ui.space = false; ui.range = ui.tab = false; tipHide(); ui.peek = null; $('tab').hidden = true; held = null; ui.aim = null; });
addEventListener('wheel', e => { const po = vm ? over() : e.target; if (vm && po && po.closest('#shop')) $('shop').scrollTop += e.deltaY; else if (screen === 'hud' && !(po && po.closest('.pop'))) view.zoom = Sim.clamp(view.zoom * (e.deltaY > 0 ? 1.08 : .926), .62, 1.28); }, { passive: true });
function amove() { const g = ui.mouse; ui.tgt = 0; cmd('A', r2(g.x), r2(g.z)); view.mark(g.x, g.z, 1); }
addEventListener('keydown', e => {
  if (e.key === 'F11') { e.preventDefault(); if (!e.repeat) full(); return; } if (e.target.matches('input,select')) return; if (e.key === 'Tab') { e.preventDefault(); if (screen === 'hud' && G && cur && !ui.tab) { ui.tab = true; C.tab = null; tabUi(cur); $('tab').hidden = false; } return; }
  if (e.key === 'Escape') { if (held != null) { held = null; ui.aim = null; return; } for (const k of ['friends', 'ranks', 'notes', 'help', 'set', 'shop', 'esc']) if (!$(k).hidden) { $(k).hidden = true; tipHide(); return; } if (screen === 'hud') openEsc(); return; }
  if (e.ctrlKey && (e.code === 'Digit3' || e.code === 'Numpad3')) { e.preventDefault(); if (live() && !e.repeat) { held = null; ui.aim = null; cmd('dance'); } return; }
  if (!live() || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return; const k = e.key.toUpperCase(), s = KEYS.indexOf(k); ui.mouse = view.ground(ui.mx, ui.my);
  if (s >= 0) { const A = Sim.abil(G.picks[G.me], s); if (A.k === 'self' || cfg.qc[s]) cast(s, ui.mouse.x, ui.mouse.z); else { held = s; ui.aim = s; } } else if (k === 'A') { amove(); } else if (k === 'S') { ui.tgt = G.tgt = 0; cmd('s'); } else if (k === 'C') ui.range = true; else if (k === 'P' || k === 'B') toggleShop(); else if (k === 'G') drink(); else if (k === 'Z' || k === 'Y') { view.lock = !view.lock; hint(view.lock ? 'Kamera folgt dir' : 'Kamera frei: Maus an den Rand oder Minimap anklicken'); } else if (k === ' ') { ui.space = true; e.preventDefault(); } else if (k >= '1' && k <= '4') cmd('emo', k - 1);
});
addEventListener('keyup', e => { if (e.key === 'Tab') { ui.tab = false; $('tab').hidden = true; tipHide(); } if (e.key.toUpperCase() === 'C') ui.range = false; const s = KEYS.indexOf(e.key.toUpperCase()); if (e.key === ' ') ui.space = false; if (s >= 0 && held === s) { held = null; ui.aim = null; if (live()) { ui.mouse = view.ground(ui.mx, ui.my); cast(s, ui.mouse.x, ui.mouse.z); } } });
const fit = () => { view.resize(); const w = innerWidth, z = Math.min(view.ui, w / 880), b = document.body; b.style.setProperty('--z', z); b.style.setProperty('--zt', Math.max(1, z)); b.classList.toggle('tight', w / z < 1680); b.classList.toggle('nost', w / z < 1240); }; addEventListener('resize', fit); fit();

/* ---------- Bildschleife ---------- */
let prev = performance.now(), slow = 0, calm = 0, raised = false, stall = null, fps = 60;
function tickGame(now, dt) {
  if (G.mode !== 'guest') {
    let off = null; if (G.mode === 'host') { if (!G.t0) G.t0 = now; for (const q of L.seats) if (q.s) { const ok = net.live(q.s), i = q.ix; if (ok) { q.off = 0; if (q.sub) { q.sub = false; delete G.bots[i]; news(q.n + ' ist zurück'); } } else if (!q.sub && now - G.t0 > 5000) { q.off = q.off || now; if (now - q.off > 12000) { q.sub = true; G.bots[i] = new Sim.Bot(G.g, i, T.on ? 2 : 1); news(q.n + ' ist weg', 'Der Computer übernimmt, bis die Verbindung wieder steht'); } else off = q; } } }
    const pause = G.mode === 'bot' ? anyPop() && G.over < 0 : !!off; if (!pause) { G.acc = Math.min(G.acc + dt, .25); while (G.acc >= Sim.DT) { G.acc -= Sim.DT; for (const i in G.bots) G.bots[i].step(); G.g.step(); const S = G.g.snap(); if (G.mode === 'host') { L.sent = performance.now(); sendAll(S); } G.buf.push(S); } } else if (G.mode === 'host') tick();
    lost(off && off.n); return G.buf.sample(G.g.tick - 1 + G.acc / Sim.DT);
  }
  tick(); lost(net.live() ? null : 'dem Gastgeber'); if (!G.buf.a.length) return null; const S = G.buf.at(now); if (S && G.obs) G.pred.frame(S.U, G.me, dt, G.obs); return S;
}
function lost(v) { v = v || null; if (v === stall) return; stall = v; if (v) message('Verbindung unterbrochen', 'Die Verbindung zu ' + v + ' ist weg. Das Spiel verbindet neu …', [['Partie verlassen', leave]]); else $('msg').hidden = true; }
function frame(now) {
  requestAnimationFrame(frame); let dt = Math.min((now - prev) / 1000, .1); prev = now; if (!(dt > 0) || window.__steg) return; wantLock(); const N = performance.now(); fps += (1 / dt - fps) * .05;
  if (G && (screen === 'hud' || screen === 'end')) {
    const S = tickGame(N, dt); if (!S || !G) return; cur = S; if (live()) { ui.mouse = view.ground(ui.mx, ui.my); const m = 14; ui.edge = view.lock ? null : [ui.mx < m ? -1 : ui.mx > innerWidth - m ? 1 : 0, ui.my < m ? 1 : ui.my > innerHeight - m ? -1 : 0]; if (rdn && N - rlast > 110) { rlast = N; order(false); } const foe = vm && hovEl ? 0 : view.pick(S, ui.mx, ui.my); ui.hov = foe; if (ui.tgt && !view.where(ui.tgt, S)) ui.tgt = 0; if (foe !== G.hov) { G.hov = foe; document.body.classList.toggle('foe', !!foe); curEl.classList.toggle('foe', !!foe); } } else { ui.edge = null; }
    view.update(S, dt, ui); if (screen === 'hud') { hud(S); minimap(S); if (S.o >= 0) { G.over = S.o; G.end = (G.end || 0) + dt; if (G.end > 3.2) finish(S); } }
  } else { tick(); view.menuFrame(dt, true); }
  // läuft es zu langsam, wird die Auflösung von selbst gesenkt
  if (G && G.born == null) G.born = N; if (G && N - G.born < 5000) return;
  calm = dt > .019 ? 0 : calm + dt; if (calm > 20 && view.scale < [.6, .8, 1][view.quality] && !raised) { raised = true; calm = 0; view.scale = Math.min([.6, .8, 1][view.quality], view.scale / .85); view.resize(); }
  slow = slow * .97 + (dt > .024 ? 1 : 0) * .03; if (slow > .75 && view.scale <= .6 && !view.noPost && !window.__test) { view.noPost = true; slow = .2; } if (slow > .75 && view.scale > .55 && document.hasFocus() && !window.__test) { view.scale *= .85; view.resize(); slow = .2; }
}
Friends.init({ cfg, save, faces, esc, skins: SKINS,
  profile: () => ({ n: myName(), tp: cfg.tp || 0, bp: cfg.bp || 0, bw: cfg.bw || 0, bl: cfg.bl || 0, c: cfg.champ, sk: skinOf(cfg.champ), st: screen === 'hud' || screen === 'end' ? 'game' : screen === 'select' ? 'lobby' : 'menu', room: screen === 'select' && L.on && net && net.isHost && net.code ? net.code : '' }),
  join: c => { if (G && screen === 'hud') return; $('code').value = c; $('f-join').requestSubmit(); } });
/* Gimmick: im Hauptmenü heimlich "gabriel" tippen */
let egg = '';
addEventListener('keydown', e => {
  if (screen !== 'menu' || e.target.tagName === 'INPUT' || e.key.length !== 1) return;
  egg = (egg + e.key.toLowerCase()).slice(-7);
  if (egg !== 'gabriel' || $('egg')) return;
  const d = document.createElement('div'); d.id = 'egg';
  d.innerHTML = Array.from({ length: 45 }, () => `<i style="left:${Math.random() * 96}%;animation-delay:${(Math.random() * 2.2).toFixed(2)}s;font-size:${28 + Math.random() * 36 | 0}px">🦆</i>`).join('') + '<b>Gabriel ist offiziell der größte Noob im Nebel</b>';
  document.body.appendChild(d); Snd.init(); Snd.play('click', .7); setTimeout(() => d.remove(), 5500);
});
/* Zweites Spiel: läuft in einem eigenen Rahmen über dem Menü, Nebelsteg pausiert so lange */
function stegAuf() { if (window.__steg) return; const f = document.createElement('iframe'); f.src = 'stegnebel/index.html'; f.title = 'Stegnebel'; f.allow = 'autoplay; fullscreen'; f.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;border:0;z-index:9999;background:#13211f'; f.onload = () => f.contentWindow.focus(); document.body.append(f); window.__steg = f; if (Snd.on) Snd.c.suspend(); }
addEventListener('message', e => { if (e.data === 'stegnebel-zu' && window.__steg && e.source === window.__steg.contentWindow) { window.__steg.remove(); window.__steg = null; prev = performance.now(); if (Snd.on) Snd.c.resume(); } });
$('b-steg').onclick = stegAuf;
window.NB = { get G() { return G; }, get cur() { return cur; }, view, L, cmd, cast, begin, tryStart, finish, ui, get net() { return net; } };
show('menu'); requestAnimationFrame(t => { prev = t; frame(t); $('load').style.opacity = 0; setTimeout(() => $('load').remove(), 600); });
}

/* Animationstest: V in der Championauswahl schaltet Bjarnes Meshy-Bewegungen an und aus. */
try { window.MESHY_ANIM = localStorage.getItem('nb_meshy') !== '0'; } catch (e) { window.MESHY_ANIM = true; }
addEventListener('keydown', e => { if (e.code !== 'KeyV' || document.getElementById('select').hidden || e.target.matches('input,select')) return; window.MESHY_ANIM = !window.MESHY_ANIM; try { localStorage.setItem('nb_meshy', MESHY_ANIM ? '1' : '0'); } catch (err) {} const c = NB.view.shown; NB.view.shown = -1; NB.view.stage(c); });
