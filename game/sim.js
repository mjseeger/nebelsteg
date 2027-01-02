/* Nebelsteg – Spiellogik. Läuft nur beim Gastgeber (oder lokal gegen den Bot), 30 Schritte pro Sekunde.
   Maße: 1 Einheit = etwa eine halbe Heldenhöhe. Die Lane läuft entlang der x-Achse, Team 0 startet bei x < 0. */
(function (root) {
'use strict';
const TPS = 30, DT = 1 / TPS;
const D = Math.hypot, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const MAP = { hx: 53, lane: 7, base: 10, spawn: 49, nexus: 43, t1: 15, t2: 31,
  bushes: [{ x: -5.5, z: -5.6, rx: 2.9, rz: 1.35 }, { x: 5.5, z: 5.6, rx: 2.9, rz: 1.35 }],
  relics: [{ x: -11, z: 5.4 }, { x: 11, z: -5.4 }, { x: -24, z: -5.4 }, { x: 24, z: 5.4 }] };
const halfW = x => { const a = Math.abs(x); return a < 36 ? MAP.lane : a > 40 ? MAP.base : MAP.lane + (a - 36) / 4 * (MAP.base - MAP.lane); };
const inBush = (x, z) => MAP.bushes.findIndex(b => ((x - b.x) / b.rx) ** 2 + ((z - b.z) / b.rz) ** 2 < 1);

/* ---------- Gegenstände ----------
   t: 0 Start (nur einer), 1 Teil, 2 fertig. from = Teile, ihr Preis wird beim Bauen angerechnet. */
const ITEMS = [
  { n: 'Kämpferklinge', t: 0, c: 450, ad: 8, hp: 80, ls: .03 },
  { n: 'Zauberring', t: 0, c: 400, ap: 16, hp: 70, mpr: 3 },
  { n: 'Wächterschild', t: 0, c: 450, hp: 120, hpr: 3, ar: 6 },
  { n: 'Heiltrank', t: 0, c: 50, pot: 1, x: 'Heilt 8 Sekunden lang 12 Leben pro Sekunde, dazu 1 pro Stufe (Stufe 1: 104, Stufe 10: 176). Höchstens drei dabei, trinken mit G.' },
  { n: 'Langschwert', t: 1, c: 350, ad: 12 },
  { n: 'Dolch', t: 1, c: 300, as: .14 },
  { n: 'Zauberbuch', t: 1, c: 400, ap: 22 },
  { n: 'Rubin', t: 1, c: 400, hp: 160 },
  { n: 'Kettenhemd', t: 1, c: 350, ar: 16 },
  { n: 'Magiestoff', t: 1, c: 350, mr: 18 },
  { n: 'Vampirzahn', t: 1, c: 450, ad: 6, ls: .05 },
  { n: 'Saphir', t: 1, c: 300, haste: 8, mpr: 2 },
  { n: 'Stiefel', t: 1, c: 300, ms: .28, boot: 1 },
  { n: 'Glutklinge', t: 2, u: 'glut', en: 'Glut', x: 'Jeder dritte Angriff macht 30 + 25 % deines Angriffs extra.', c: 1200, from: [4, 4], ad: 35 },
  { n: 'Sturmdolch', t: 2, u: 'swift', en: 'Aufwind', x: 'Jeder Angriff gibt dir 1,5 Sekunden lang 16 % Lauftempo.', c: 1100, from: [5, 5], as: .38, ms: .15 },
  { n: 'Blutsichel', t: 2, u: 'over', en: 'Blutschild', x: 'Lebensraub über volles Leben wird zum Schild (bis 12 % deines Lebens).', c: 1500, from: [10, 4], ad: 27, ls: .12 },
  { n: 'Titanenhammer', t: 2, u: 'cleave', en: 'Spalten', x: 'Angriffe treffen auch Gegner neben dem Ziel (45 % Angriff, im Fernkampf 25 %).', c: 1700, from: [4, 7], ad: 40, hp: 290 },
  { n: 'Nachtsäbel', t: 2, u: 'spell', en: 'Zauberklinge', x: 'Nach einer Fähigkeit macht dein nächster Angriff 60 % Angriff extra (alle 4 Sekunden).', c: 1500, from: [4, 11], ad: 36, haste: 15 },
  { n: 'Runenstab', t: 2, u: 'echo', en: 'Echo', x: 'Trifft eine Fähigkeit einen Champion, verkürzen sich Q, W und E um 1,5 Sekunden (alle 5 Sekunden).', c: 1250, from: [6, 11], ap: 50, haste: 12, mpr: 3 },
  { n: 'Sternenkern', t: 2, u: 'amp', en: 'Überladung', x: 'Deine gesamte Magie ist um 18 % erhöht.', c: 2000, from: [6, 6], ap: 100 },
  { n: 'Seelenkelch', t: 2, u: 'drain', en: 'Seelenzehrer', x: 'Fähigkeitsschaden gegen Champions heilt dich um 12 % davon.', c: 1350, from: [6, 9], ap: 42, mr: 26, haste: 8, mpr: 3 },
  { n: 'Eisenherz', t: 2, u: 'lifeline', en: 'Letzter Wall', x: 'Fällst du unter 35 % Leben, bekommst du 4 Sekunden einen Schild von 22 % deines Lebens (alle 40 Sekunden).', c: 1250, from: [7, 8], hp: 400, ar: 32 },
  { n: 'Nebelmantel', t: 2, u: 'ward', en: 'Nebelhaut', x: 'Der erste Magietreffer eines Champions alle 12 Sekunden macht 35 % weniger Schaden.', c: 1250, from: [7, 9], hp: 320, mr: 42 },
  { n: 'Dornenpanzer', t: 2, c: 1300, from: [8, 8], ar: 50, thorn: 1, x: 'Dornen: Wer dich mit einem normalen Angriff trifft, nimmt 10 Magieschaden + 12 % deiner Rüstung. Jeder weitere Dornenpanzer zählt voll dazu.' },
  { n: 'Zwielichtklinge', t: 2, c: 1750, from: [5, 6], as: .3, ap: 48, onhit: 1, x: 'Zwielicht: Deine normalen Angriffe machen zusätzlich 14 Magieschaden + 14 % deiner Magie. Jede weitere Zwielichtklinge zählt voll dazu.' },
  { n: 'Windstiefel', t: 2, u: 'run', en: 'Rückenwind', x: '6 Sekunden ohne Kampf: noch einmal deutlich schneller.', c: 850, from: [12], ms: .58, boot: 1 },
  { n: 'Wetzstein', t: 1, c: 400, ad: 6, pen: .1 },
  { n: 'Nebelglas', t: 1, c: 400, ap: 10, mpen: .1 },
  { n: 'Panzerbrecher', t: 2, u: 'giant', en: 'Riesentöter', x: 'Angriffe gegen Ziele mit mehr Leben als du machen 12 % mehr Schaden.', c: 1650, from: [26, 4], ad: 32, pen: .35 },
  { n: 'Schleierspalter', t: 2, u: 'high', en: 'Durchbruch', x: 'Fähigkeiten gegen Champions über 60 % Leben machen 10 % mehr Schaden.', c: 1700, from: [27, 6], ap: 52, mpen: .35 },
  { n: 'Meuchlerdolch', t: 2, u: 'ambush', en: 'Hinterhalt', x: 'Hast du 5 Sekunden keinen Champion getroffen, macht der nächste Angriff 45 + 25 % Angriff extra und verlangsamt.', c: 1450, from: [26, 11], ad: 30, penf: 14, haste: 10 },
  { n: 'Frostzepter', t: 2, c: 1700, from: [6, 7], ap: 55, hp: 220, u: 'chill', en: 'Frost', x: 'Fähigkeiten verlangsamen Champions 1 Sekunde um 25 %.' },
  { n: 'Henkersaxt', t: 2, c: 1550, from: [4, 26], ad: 36, haste: 8, u: 'low', en: 'Urteil', x: 'Gegen Champions unter 40 % Leben machst du 15 % mehr Schaden.' },
  { n: 'Jagdbogen', t: 2, c: 1350, from: [5, 4], ad: 18, as: .28, u: 'double', en: 'Doppelschuss', x: 'Jeder dritte Angriff trifft ein zweites Mal mit 60 % Angriff.' },
  { n: 'Lebensquelle', t: 2, c: 1350, from: [7, 11], hp: 330, hpr: 4, haste: 12, u: 'vital', en: 'Quell', x: 'Heilungen und Schilde, die du bekommst, sind 20 % stärker.' },
  { n: 'Magierschuhe', t: 2, c: 900, from: [12], ms: .36, mpen: .14, boot: 1 },
  { n: 'Kampfstiefel', t: 2, c: 900, from: [12], ms: .36, ar: 18, mr: 14, boot: 1 }
];
/* Beschreibung direkt aus den Werten, damit Text und Wirkung nie auseinanderlaufen */
const pc = v => Math.round(v * 100), STAT = [['ad', v => '+' + v + ' Angriff'], ['ap', v => '+' + v + ' Magie'], ['as', v => '+' + pc(v) + ' % Angriffstempo'], ['hp', v => '+' + v + ' Leben'], ['ar', v => '+' + v + ' Rüstung'], ['mr', v => '+' + v + ' Magieschutz'], ['haste', v => '+' + v + ' Fähigkeitstempo'], ['ls', v => pc(v) + ' % Lebensraub'], ['pen', v => pc(v) + ' % Rüstungsdurchdringung'], ['penf', v => v + ' feste Rüstungsdurchdringung'], ['mpen', v => pc(v) + ' % Magiedurchdringung'], ['ms', v => '+' + Math.round(v * 85) + ' Lauftempo'], ['mpr', v => '+' + v + ' Mana pro Sekunde'], ['hpr', v => '+' + v + ' Leben pro Sekunde']];
const NOTE = { haste: 'Fähigkeitstempo verkürzt Abklingzeiten: 10 bedeutet 9 % kürzer, 50 bedeutet 33 %, 100 bedeutet 50 %.', ls: 'Lebensraub heilt dich um diesen Anteil des Schadens deiner normalen Angriffe.', pen: 'Dieser Anteil der gegnerischen Rüstung zählt bei deinem körperlichen Schaden nicht.', penf: 'Zieht nach der prozentualen Durchdringung so viele Punkte von der gegnerischen Rüstung ab (nie unter 0).', mpen: 'Dieser Anteil des gegnerischen Magieschutzes zählt bei deinem Magieschaden nicht.' };
for (const it of ITEMS) { it.l = STAT.filter(q => it[q[0]]).map(q => q[1](it[q[0]])); it.nt = Object.keys(NOTE).filter(k => it[k]).map(k => NOTE[k]); it.d = it.l.join(', ') || 'Heilt 104 Leben und mehr über 8 Sekunden'; if (it.thorn) it.d += ', Dornen'; if (it.onhit) it.d += ', Zwielicht'; if (it.en) it.d += '. ' + it.en; }
const POT = 3;
/* Preis nach Abzug vorhandener Teile; use = Plätze, die verbraucht werden */
function price(items, i) { const it = ITEMS[i], use = []; let c = it.c; for (const f of it.from || []) { const q = items.findIndex((v, k) => v === f && !use.includes(k)); if (q >= 0) { use.push(q); c -= ITEMS[f].c; } } return { c, use }; }
/* '' = kaufbar, sonst der Grund */
function cantBuy(items, gold, pots, i) {
  const it = ITEMS[i]; if (!it) return 'Unbekannt'; const p = price(items, i), rest = items.filter((_, k) => !p.use.includes(k));
  if (it.pot) return pots > 2 ? 'Mehr als drei Tränke gehen nicht' : gold < it.c ? 'Dafür fehlen ' + (it.c - gold) + ' Gold' : '';
  if (it.t === 0 && rest.some(q => ITEMS[q].t === 0)) return 'Du hast schon einen Startgegenstand'; if (it.boot && rest.some(q => ITEMS[q].boot)) return 'Du trägst schon Stiefel'; if (rest.length > 5) return 'Deine sechs Plätze sind voll'; return gold < p.c ? 'Dafür fehlen ' + (p.c - gold) + ' Gold' : '';
}

/* ---------- Champions ----------
   v: Werte einer Fähigkeit [Name, Art (p körperlich, m Magie, s Schild, h Leben), Stufe 1, je Stufe, Anteile]. x: feste Zusatzangaben. */
const lv = (b, p, l) => b + p * (l - 1);
const val = (q, u) => { let a = lv(q[2], q[3], u.lvl); for (const k in q[4]) a += q[4][k] * u[k]; return a; }, X = (A, u, i) => val(A.v[i], u);
const CH = [
  { n: 'Brakk', t: 'der Felswächter', role: 'Tank, Nahkampf', diff: 1, melee: 1, color: '#d98a4b',
    s: { hp: [635, 115], ad: [57, 4], ar: [33, 5.2], mr: [34, 2], as: [.64, .02], ms: 4.05, range: 1.5, mp: [300, 45], reg: 3 }, start: 2, build: [25, 21, 22, 16, 23, 21],
    p: ['Felsenhaut', 'Nach 8 Sekunden ohne Schaden bildet sich ein Schild.', [['Schild', 's', 0, 0, { maxhp: .1 }]], ''],
    a: [
      { n: 'Kettengriff', d: 'Wirft eine Kette. Der erste getroffene Gegner wird zu dir gezogen. Triffst du einen Champion, ist Erschütterung sofort wieder bereit.', v: [['Schaden', 'm', 75, 18, { ap: .6 }]], x: 'Betäubt 0,55 Sekunden.', cd: 12, mp: 50, r: 9.5, w: .6, k: 'line', ct: .22, ai: 'hook',
        fire(g, u, x, z) { g.shot(u, 6, x, z, { sp: 17, range: 9.5, w: .6, dmg: X(this, u, 0), mt: 1, hit: t => { if (t.type === 'str') return; g.stun(t, .55); if (t.type === 'hero') u.cd[2] = 0; const a = Math.atan2(t.z - u.z, t.x - u.x); g.dash(t, u.x + Math.cos(a) * 1.7, u.z + Math.sin(a) * 1.7, 20, 1); } }); } },
      { n: 'Steinpanzer', d: 'Du erhältst einen Schild und läufst kurz schneller.', v: [['Schild', 's', 55, 16, { maxhp: .05, ap: .4 }]], x: 'Schild hält 3 Sekunden, 28 % Lauftempo für 2,2 Sekunden.', cd: 13, mp: 50, r: 0, w: 1.4, k: 'self', ct: 0, ai: 'shield',
        fire(g, u) { g.shield(u, X(this, u, 0), 3); u.hasteT = g.t + 2.2; u.hasteA = .28; u.wT = g.t + 3; } },
      { n: 'Erschütterung', d: 'Schlägt auf den Boden: Schaden rundum und starke Verlangsamung. Während Steinpanzer wirkt, schleudert sie zusätzlich hoch.', v: [['Schaden', 'm', 48, 14, { ad: .4, ap: .5, maxhp: .015 }]], x: 'Verlangsamt um 35 % für 1,4 Sekunden. Mit Steinpanzer: 0,5 Sekunden in der Luft.', cd: 7, mp: 45, r: 0, w: 3.5, k: 'self', ct: .18, ai: 'near',
        fire(g, u) { g.fx('slam', u.x, u.z, 3.5); g.area(u, u.x, u.z, 3.5, X(this, u, 0), 1, t => { g.slow(t, .35, 1.4); if (u.wT > g.t) g.stun(t, .5, 1); }); } },
      { n: 'Bergsturz', d: 'Springt ins Zielgebiet und schleudert alle Gegner dort in die Luft.', v: [['Schaden', 'm', 150, 34, { ap: .7, maxhp: .04 }]], x: 'Schleudert 1 Sekunde hoch.', cd: 70, mp: 100, r: 9, w: 3.2, k: 'circle', ct: .15, ai: 'ult',
        fire(g, u, x, z) { const d = Math.max(.3, D(x - u.x, z - u.z) / 15); g.zone(u, 5, x, z, 3.2, d, 0); g.dash(u, x, z, 15, 2, () => { g.fx('quake', u.x, u.z, 3.2); g.area(u, u.x, u.z, 3.2, X(this, u, 0), 1, t => g.stun(t, 1, 1)); }); } }
    ] },
  { n: 'Fenna', t: 'die Windläuferin', role: 'Schützin, Fernkampf', diff: 1, color: '#3a96a0',
    s: { hp: [555, 84], ad: [59, 3], ar: [26, 3.8], mr: [30, 1], as: [.7, .03], ms: 4.15, range: 6, mp: [300, 40], reg: 3 }, proj: 3, start: 0, build: [25, 33, 14, 28, 15, 13],
    p: ['Vierter Pfeil', 'Jeder vierte Angriff trifft 60 % härter. Böensprung lädt ihn sofort.', [], ''],
    a: [
      { n: 'Splitterpfeil', d: 'Durchbohrt alle Gegner in einer Linie. Triffst du einen Champion, lädt Böensprung schneller.', v: [['Schaden', 'p', 48, 14, { ad: .85 }]], x: 'Jeder weitere Gegner nimmt 15 % weniger. Böensprung lädt 2 Sekunden schneller.', cd: 7, mp: 45, r: 10.5, w: .55, k: 'line', pc: 1, ct: .22, ai: 'poke',
        fire(g, u, x, z) { g.shot(u, 7, x, z, { sp: 21, range: 10.5, w: .55, pierce: 1, dmg: X(this, u, 0), mt: 0, hit: t => { if (t.type === 'hero') u.cd[2] = Math.max(0, u.cd[2] - 2); } }); } },
      { n: 'Windlauf', d: 'Vier Sekunden lang schneller schießen und laufen.', x: '45 % Angriffstempo und 20 % Lauftempo für 4 Sekunden.', cd: 14, mp: 50, r: 0, w: 1.4, k: 'self', ct: 0, ai: 'buff',
        fire(g, u) { u.asT = g.t + 4; u.asA = .45; u.hasteT = g.t + 4; u.hasteA = .2; u.wT = g.t + 4; } },
      { n: 'Böensprung', d: 'Springt zum Mauszeiger. Der nächste Angriff ist ein Vierter Pfeil, trifft härter und verlangsamt.', v: [['Zusatzschaden', 'p', 15, 5, {}]], x: 'Verlangsamt um 35 % für 1,5 Sekunden.', cd: 13, mp: 45, r: 4.2, w: .7, k: 'dash', ct: 0, ai: 'escape',
        fire(g, u, x, z) { g.fx('gust', u.x, u.z, 1.2); g.dash(u, x, z, 17, 0); u.hits = 3; u.emp = 1; u.empS = g.tag; u.empT = g.t + 5; u.atkCd = Math.min(u.atkCd, .1); } },
      { n: 'Sturmpfeil', d: 'Fliegt über die ganze Karte und betäubt den ersten Champion. Weiter Flug betäubt länger.', v: [['Schaden', 'm', 190, 42, { ad: .9 }]], x: 'Betäubt 0,8 bis 1,8 Sekunden.', cd: 70, mp: 100, r: 100, w: 1.1, k: 'line', pc: 1, ct: .35, ai: 'ult',
        fire(g, u, x, z) { const sx = u.x, sz = u.z; g.shot(u, 8, x, z, { sp: 19, range: 100, w: 1.1, heroOnly: 1, dmg: X(this, u, 0), mt: 1, hit: t => { g.fx('storm', t.x, t.z, 2.6); g.stun(t, clamp(D(t.x - sx, t.z - sz) / 14, .8, 1.8)); } }); } }
    ] },
  { n: 'Ignara', t: 'die Glutruferin', role: 'Magierin, Fernkampf', diff: 2, color: '#f2663b',
    s: { hp: [675, 81], ad: [59, 2.7], ar: [31, 3.5], mr: [30, 1], as: [.62, .015], ms: 4.05, range: 5.6, mp: [420, 60], reg: 6 }, proj: 4, start: 1, build: [18, 35, 19, 29, 31, 22],
    p: ['Nachbrennen', 'Fähigkeiten setzen Champions 3 Sekunden in Brand.', [], 'Der Brand macht über 3 Sekunden 2,75 % des maximalen Lebens als Magieschaden, dazu 7,5 + 2,5 pro Stufe + 7,5 % Magie.'],
    a: [
      { n: 'Glutkugel', d: 'Explodiert beim ersten Treffer und verletzt alle in der Nähe.', v: [['Schaden', 'm', 100, 20, { ap: .69 }]], cd: 5, mp: 45, r: 9, w: .6, k: 'line', ct: .22, ai: 'poke',
        fire(g, u, x, z) { g.shot(u, 9, x, z, { sp: 15, range: 9, w: .6, boom: 1.8, bfx: 'fire', dmg: X(this, u, 0), mt: 1, hit: t => g.burn(u, t) }); } },
      { n: 'Flammensäule', d: 'Nach kurzer Verzögerung schießt im Zielkreis Feuer aus dem Boden. Brennende Champions trifft sie härter.', v: [['Schaden', 'm', 104, 21, { ap: .7 }]], x: 'Brennende Champions nehmen 30 % mehr und werden 1 Sekunde um 40 % verlangsamt.', cd: 9, mp: 65, r: 8, w: 2.2, k: 'circle', ct: .2, ai: 'poke',
        fire(g, u, x, z) { g.zone(u, 1, x, z, 2.2, .65, 0, { end: o => { g.fx('pillar', x, z, 2.2); g.area(u, x, z, 2.2, X(this, u, 0), 1, t => { if (t.type === 'hero' && t.burnT > g.t) { g.slow(t, .4, 1); g.dmg(u, t, .3 * X(this, u, 0), 1); } if (!t.dead) g.burn(u, t); }); } }); } },
      { n: 'Glutfessel', d: 'Hält den ersten getroffenen Gegner am Boden fest.', v: [['Schaden', 'm', 55, 15, { ap: .4 }]], x: 'Hält 1,25 Sekunden fest.', cd: 12, mp: 60, r: 8.5, w: .65, k: 'line', ct: .22, ai: 'cc',
        fire(g, u, x, z) { g.shot(u, 10, x, z, { sp: 13.5, range: 8.5, w: .65, dmg: X(this, u, 0), mt: 1, hit: t => { g.root(t, 1.25); g.burn(u, t); } }); } },
      { n: 'Meteor', d: 'Ruft einen Meteor herab. Der Boden brennt danach weiter.', v: [['Einschlag', 'm', 215, 38, { ap: .85 }], ['Brennender Boden, je halbe Sekunde', 'm', 16, 4, { ap: .08 }]], x: 'Verlangsamt um 35 % für 1,5 Sekunden. Der Boden brennt 3 Sekunden.', cd: 75, mp: 100, r: 11, w: 3.6, k: 'circle', ct: .3, ai: 'ult',
        fire(g, u, x, z) { g.zone(u, 2, x, z, 3.6, 1.05, 0, { end: () => { g.fx('meteor', x, z, 3.6); g.area(u, x, z, 3.6, X(this, u, 0), 1, t => { g.burn(u, t); g.slow(t, .35, 1.5); }); g.zone(u, 6, x, z, 3.2, 0, 3, { tick: .5, on: () => g.area(u, x, z, 3.2, X(this, u, 1), 1) }); } }); } }
    ] },
  { n: 'Nox', t: 'die Nachtklinge', role: 'Assassine, Nahkampf', diff: 3, melee: 1, color: '#9a6bd6',
    s: { hp: [645, 125], ad: [62, 5.3], ar: [30, 5.8], mr: [31, 3.4], as: [.7, .03], ms: 4.35, range: 1.5, mp: [300, 40], reg: 3.4 }, start: 0, build: [25, 30, 32, 28, 13, 22],
    p: ['Blutspur', 'Angriffe in den Rücken eines Champions treffen härter, ebenso Angriffe gegen Champions unter 40 % Leben. Bist du an einem Kill beteiligt, ist Schattenschritt sofort bereit und Todesurteil lädt schneller.', [], 'In den Rücken 20 % mehr, unter 40 % Leben 25 % mehr. Ein Kill halbiert die restliche Abklingzeit von Todesurteil.'],
    a: [
      { n: 'Schattendolch', d: 'Wirft einen großen Dolch, der beim ersten Treffer zerbirst und alle in der Nähe verletzt und verlangsamt.', v: [['Schaden', 'p', 72, 20, { ad: 1 }]], x: 'Verlangsamt um 35 % für 1,5 Sekunden.', cd: 6, mp: 35, r: 8.5, w: .95, k: 'line', ct: .15, ai: 'poke',
        fire(g, u, x, z) { g.shot(u, 11, x, z, { sp: 20, range: 8.5, w: .95, dmg: X(this, u, 0), mt: 0, boom: 2.1, bfx: 'shade', hit: t => g.slow(t, .35, 1.5) }); } },
      { n: 'Schattenschritt', d: 'Gleitet durch Gegner hindurch. Trifft er einen Champion, lädt er schneller wieder auf.', v: [['Schaden', 'p', 62, 18, { ad: .75 }]], x: 'Trifft er einen Champion, lädt er 4 Sekunden schneller.', cd: 11, mp: 45, r: 5.2, w: .9, k: 'dash', ct: 0, ai: 'gap',
        fire(g, u, x, z) { const sx = u.x, sz = u.z; g.fx('shade', sx, sz, 1); g.dash(u, x, z, 21, 0, () => { const seg = g.enemies(u).filter(t => t.type !== 'str' && segD(t.x, t.z, sx, sz, u.x, u.z) < 1 + t.r); let h = 0; for (const t of seg) { g.dmg(u, t, X(this, u, 0), 0); if (t.type === 'hero') h = 1; } if (h) u.cd[1] = Math.max(0, u.cd[1] - 4); }); } },
      { n: 'Nebelschleier', d: 'Kurz unsichtbar und schneller. Der nächste Angriff trifft härter.', v: [['Zusatzschaden', 'p', 70, 15, {}]], x: '2 Sekunden unsichtbar, 32 % Lauftempo.', cd: 16, mp: 55, r: 0, w: 1.4, k: 'self', ct: 0, ai: 'gapbuff',
        fire(g, u) { g.fx('smoke', u.x, u.z, 1.6); u.invT = g.t + 2; u.hasteT = g.t + 2; u.hasteA = .32; u.emp = 2; u.empS = g.tag; u.empT = g.t + 5; } },
      { n: 'Todesurteil', d: 'Springt hinter einen Champion. Je weniger Leben er hat, desto mehr Schaden.', v: [['Schaden', 'p', 130, 38, { ad: .85 }]], x: 'Dazu 28 % des Lebens, das dem Ziel fehlt.', cd: 65, mp: 100, r: 7, w: .8, k: 'target', ct: .1, ai: 'exec',
        fire(g, u, x, z, t) { if (!t || t.dead) return; const a = Math.atan2(t.z - u.z, t.x - u.x); g.fx('shade', u.x, u.z, 1); g.dash(u, t.x + Math.cos(a) * 1.2, t.z + Math.sin(a) * 1.2, 32, 0, () => { if (t.dead) return; g.fx('exec', t.x, t.z, 1.8); g.dmg(u, t, X(this, u, 0) + .28 * (t.maxhp - t.hp), 0); }); } }
    ] },
  { n: 'Pip', t: 'der Tüftlerfrosch', role: 'Erfinder, Fernkampf', diff: 2, color: '#e3c13d',
    s: { hp: [685, 88], ad: [62, 3.1], ar: [32, 4], mr: [30, 1.2], as: [.66, .02], ms: 4.05, range: 5.4, mp: [380, 55], reg: 5 }, proj: 5, start: 1, build: [18, 35, 19, 29, 31, 21],
    p: ['Schrottsammler', 'Jeder in der Nähe gefallene Gegner-Minion bringt 5 Gold extra.', [], ''],
    a: [
      { n: 'Schraubrakete', d: 'Explodiert beim ersten Treffer. Triffst du einen Champion, schießen deine Geschütze schneller auf ihn.', v: [['Schaden', 'm', 82, 18, { ap: .64 }]], x: 'Geschütze schießen 3 Sekunden lang 60 % schneller.', cd: 6, mp: 45, r: 10, w: .55, k: 'line', ct: .2, ai: 'poke',
        fire(g, u, x, z) { g.shot(u, 12, x, z, { sp: 16.5, range: 10, w: .55, boom: 1.7, bfx: 'boom', dmg: X(this, u, 0), mt: 1, hit: t => { if (t.type === 'hero') for (const p of g.units) if (p.type === 'pet' && p.own === u.id) p.asT = g.t + 3; } }); } },
      { n: 'Mini-Geschütz', d: 'Stellt ein Geschütz auf, das 14 Sekunden mitkämpft (höchstens zwei). Es greift Champions erst an, wenn du sie getroffen hast oder sie ihm zu nahe kommen.', v: [['Schaden je Schuss', 'p', 21, 3.2, { ap: .15 }], ['Leben des Geschützes', 'h', 170, 38, { ap: .3 }]], x: 'Schießt 1,3-mal pro Sekunde. Zu nahe heißt: näher als 3.', cd: 11, mp: 60, r: 4.5, w: .8, k: 'circle', ct: .15, ai: 'pet',
        fire(g, u, x, z) { const mine = g.units.filter(p => p.type === 'pet' && p.own === u.id && !p.dead); if (mine.length > 1) mine[0].hp = 0, g.die(mine[0]); g.addPet(u, x, z); } },
      { n: 'Klebebombe', d: 'Nach kurzer Verzögerung betäubt sie alle Gegner im Kreis.', v: [['Schaden', 'm', 55, 15, { ap: .4 }]], x: 'Betäubt 0,95 Sekunden.', cd: 14, mp: 60, r: 7.5, w: 2, k: 'circle', ct: .2, ai: 'cc',
        fire(g, u, x, z) { g.zone(u, 4, x, z, 2, .7, 0, { end: () => { g.fx('goo', x, z, 2); g.area(u, x, z, 2, X(this, u, 0), 1, t => g.stun(t, .95)); } }); } },
      { n: 'Raketenhagel', d: 'Zehn Raketen regnen auf ein großes Gebiet.', v: [['Schaden je Rakete', 'm', 58, 13, { ap: .24 }]], x: 'Verlangsamt um 30 % für 1 Sekunde.', cd: 70, mp: 100, r: 10, w: 4, k: 'circle', ct: .3, ai: 'ult',
        fire(g, u, x, z) { for (let i = 0; i < 10; i++) { const a = g.rnd() * 6.283, r = i ? Math.sqrt(g.rnd()) * 3.2 : 0, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; g.zone(u, 3, px, pz, 1.6, .55 + i * .22, 0, { end: () => { g.fx('boom', px, pz, 1.6); g.area(u, px, pz, 1.6, X(this, u, 0), 1, t => g.slow(t, .3, 1)); } }); } } }
    ] },
  { n: 'Borrik', t: 'der Widderschmied', role: 'Kämpfer, Nahkampf', diff: 2, melee: 1, color: '#5a9a58',
    s: { hp: [745, 133], ad: [70, 4.9], ar: [35, 4.6], mr: [33, 2.2], as: [.66, .025], ms: 4.15, range: 1.6, mp: [300, 45], reg: 3.4 }, start: 0, build: [36, 16, 21, 32, 15, 22],
    p: ['Kampfhitze', 'Je länger du gegen den gegnerischen Champion kämpfst, desto mehr Angriff und Rüstung bekommst du (bis zu 8 Stufen). Jede Stufe lässt Nachschlag dich mehr heilen.', [], 'Je Stufe 3 % Angriff und 2 Rüstung (+0,25 pro Champion-Stufe). Alle 0,7 Sekunden Kampf eine Stufe.'],
    a: [
      { n: 'Nachschlag', d: 'Du kannst sofort noch einmal angreifen. Der Schlag trifft härter und verletzt alle rund ums Ziel.', v: [['Zusatzschaden', 'p', 46, 12, { ad: .45 }]], x: 'Alle rund ums Ziel nehmen dazu noch 30 % deines Angriffs. Triffst du einen Champion, heilst du je Stufe Kampfhitze 0,8 % deines Lebens.', cd: 7, mp: 35, r: 0, w: 2.3, k: 'self', ct: 0, ai: 'reset',
        fire(g, u) { u.atkCd = 0; u.wind = 0; u.emp = 3; u.empS = g.tag; u.empT = g.t + 4; g.fx('charge', u.x, u.z, 1); } },
      { n: 'Rammstoß', d: 'Stürmt vor, schiebt den ersten getroffenen Champion mit und betäubt ihn. Minions werden umgerannt.', v: [['Schaden', 'p', 65, 17, { ad: .5, maxhp: .04 }]], x: 'Betäubt den Champion 0,75 Sekunden.', cd: 11.5, mp: 55, r: 5.6, w: .95, k: 'line', ct: .22, dash: 1, ai: 'gap',
        fire(g, u, x, z) {
          const a = Math.atan2(z - u.z, x - u.x), cx = Math.cos(a), cz = Math.sin(a), hit = new Set(), dm = X(this, u, 0); let c = null; u.face = a; g.fx('ram', u.x, u.z, 1.2);
          g.dash(u, u.x + cx * 5.6, u.z + cz * 5.6, 15.5, 0, () => { if (c && !c.dead) { g.stun(c, .75); g.fx('slam', c.x, c.z, 1.8); } });
          if (u.dash) u.dash.tick = () => { for (const t of g.enemies(u)) { if (t.type === 'str' || hit.has(t.id) || D(t.x - u.x - cx * .5, t.z - u.z - cz * .5) > u.r + t.r + .45) continue; if (t.type === 'hero' && c) continue; hit.add(t.id); g.dmg(u, t, dm, 0); g.fx('hit', t.x, t.z, .6, u.id); if (t.dead) continue; if (t.type === 'hero') { c = t; g.stun(t, .3); } else { const q = (t.x - u.x) * cz - (t.z - u.z) * cx > 0 ? 1 : -1; g.stun(t, .5); g.dash(t, t.x + cz * q * 1.3 + cx * .6, t.z - cx * q * 1.3 + cz * .6, 12, 1); } } if (c && !c.dead) { c.dash = null; c.stunT = Math.max(c.stunT, g.t + .15); c.x = u.x + cx * 1.3; c.z = u.z + cz * 1.3; g.bound(c); } };
        } },
      { n: 'Bebenhammer', d: 'Schlägt den Hammer in den Boden. Der Riss verlangsamt und bricht nach einer Sekunde noch einmal auf.', v: [['Schaden je Schlag', 'p', 45, 12, { ad: .55 }]], x: 'Verlangsamt um 35 %.', cd: 8, mp: 45, r: 5, w: 1.15, k: 'line', pc: 1, ct: .26, ai: 'poke',
        fire(g, u, x, z) { const a = u.face, X0 = u.x, Z0 = u.z, b = (d, f) => g.rect(u, X0, Z0, a, 5, 1.15, d, f), d1 = X(this, u, 0); g.fx('crack', X0 + Math.cos(a) * 2.6, Z0 + Math.sin(a) * 2.6, 2.4); b(d1, t => g.slow(t, .35, 1)); g.zone(u, 7, X0, Z0, 1.15, 1, 0, { a, len: 5, tick: .2, soak: () => b(0, t => g.slow(t, .35, .5)), end: () => { for (const q of [1, 2.6, 4.2]) g.fx('slam', X0 + Math.cos(a) * q, Z0 + Math.sin(a) * q, 1.3); b(d1); } }); } },
      { n: 'Schmiedesturm', d: 'Sechs Sekunden lang kreisen glühende Hämmer um dich und verletzen alle in der Nähe. Deine Kampfhitze ist sofort voll.', v: [['Schaden je halbe Sekunde', 'm', 32, 8, { ad: .18, ap: .15 }]], cd: 70, mp: 100, r: 0, w: 3.7, k: 'self', ct: .15, ai: 'aura',
        fire(g, u) { g.fx('charge', u.x, u.z, 3); u.heat = 8; u.fightT = g.t; g.zone(u, 8, u.x, u.z, 3.7, 0, 6, { tick: .5, fol: 1, on: () => g.area(u, u.x, u.z, 3.7, X(this, u, 0), 1) }); } }
    ] },
  { n: 'Arik', t: 'der Sturmfalke', role: 'Klingentänzer, Nahkampf', diff: 3, melee: 1, color: '#d9b25c',
    s: { hp: [710, 124], ad: [68, 4.6], ar: [34, 4.7], mr: [31, 1.8], as: [.72, .032], ms: 4.25, range: 1.8, mp: [300, 40], reg: 5 }, start: 0, build: [14, 25, 15, 28, 16, 22],
    p: ['Windhaut', 'Laufen sammelt Wind. Ist genug beisammen, fängt ein Schild den nächsten Treffer eines Champions ab.', [['Schild', 's', 75, 15, {}]], 'Hält 1,6 Sekunden.'],
    a: [
      { n: 'Windstich', d: 'Schneller Stich nach vorn. Nach zwei Treffern wird der dritte zu einer Windhose, der weit fliegt, Gegner hochschleudert und Gleitflug auf sie sofort wieder erlaubt.', v: [['Schaden', 'p', 48, 14, { ad: 1 }]], x: 'Die Windhose schleudert 0,8 Sekunden hoch. Mehr Angriffstempo verkürzt die Abklingzeit bis auf 1,5 Sekunden.', cd: 4, mp: 8, r: 5, w: .7, k: 'line', pc: 1, ct: .14, ai: 'poke',
        fire(g, u, x, z) { const a = u.face, dm = X(this, u, 0); u.cd[0] = Math.max(1.5, 4 * .72 / u.as); if (u.qs >= 2 && g.t < u.qsT) { u.qs = 0; g.shot(u, 15, x, z, { sp: 14, range: 9.5, w: 1, pierce: 1, dmg: dm, mt: 0, hit: t => { g.stun(t, .8, 1); delete u.mark[t.id]; } }); return; } let h = 0; g.rect(u, u.x, u.z, a, 5, .7, dm, () => { h = 1; }); g.fx('stab', u.x + Math.cos(a) * 2.5, u.z + Math.sin(a) * 2.5, 2.5, Math.round(a * 100)); if (h || g.rectHit) { u.qs = g.t < u.qsT ? Math.min(2, u.qs + 1) : 1; u.qsT = g.t + 7; } } },
      { n: 'Böenwall', d: 'Eine Wand aus Wind treibt vorwärts und verschluckt gegnerische Geschosse (nicht die der Türme).', x: 'Die Wand steht 3,6 Sekunden.', cd: 20, mp: 30, r: 3, w: 2.6, k: 'wall', ct: 0, ai: 'wall',
        fire(g, u, x, z) { const a = u.face; g.zone(u, 9, u.x + Math.cos(a) * 1.7, u.z + Math.sin(a) * 1.7, 1, 0, 3.6, { a, len: 5.2, wall: 2.6 }); } },
      { n: 'Gleitflug', d: 'Gleitet durch einen Gegner hindurch, auch durch Minions. Jeder Gegner geht nur alle 6 Sekunden.', v: [['Schaden', 'm', 40, 11, { ad: .3 }]], x: 'Jeder Sprung in Folge macht 12 % mehr, bis zu 48 %.', cd: .5, mp: 6, r: 4.6, w: .8, k: 'unit', dash: 1, ct: 0, ai: 'hop',
        fire(g, u, x, z, t) { const a = Math.atan2(t.z - u.z, t.x - u.x); u.mark[t.id] = g.t + 6; u.hop = g.t < u.hopT ? Math.min(4, u.hop + 1) : 0; u.hopT = g.t + 5; g.fx('gust', u.x, u.z, 1); g.dash(u, u.x + Math.cos(a) * 5, u.z + Math.sin(a) * 5, 19, 0); g.dmg(u, t, (X(this, u, 0)) * (1 + .12 * u.hop), 1); } },
      { n: 'Sturmtanz', d: 'Nur gegen Champions, die gerade in der Luft sind: Arik springt zu ihnen, hält sie oben und schlägt zu.', v: [['Schaden', 'p', 170, 42, { ad: 1.05 }]], x: 'Hält 0,85 Sekunden in der Luft.', cd: 55, mp: 40, r: 11, w: 3, k: 'air', ct: 0, ai: 'air',
        fire(g, u, x, z, t) { const a = Math.atan2(u.z - t.z, u.x - t.x), L = g.heroes.filter(h => h.team !== u.team && !h.dead && g.t < h.airT && D(h.x - t.x, h.z - t.z) < 3.4); g.fx('shade2', u.x, u.z, 1); u.x = t.x + Math.cos(a) * 1.3; u.z = t.z + Math.sin(a) * 1.3; g.bound(u); u.tele = g.tick; u.face = a + Math.PI; u.dash = null; u.flow = 100; for (const h of L) g.stun(h, .85, 1); g.fx('dance', t.x, t.z, 2.4); g.zone(u, 11, t.x, t.z, .1, .75, 0, { end: () => { for (const h of L) if (!h.dead) { g.dmg(u, h, X(this, u, 0), 0); g.fx('exec', h.x, h.z, 2); } } }); } }
    ] },
  { n: 'Fynn', t: 'der Zeitdieb', role: 'Assassine mit Magie, Nahkampf', diff: 3, melee: 1, color: '#3fc7b4',
    s: { hp: [760, 132], ad: [70, 4.2], ar: [35, 4.7], mr: [33, 2.1], as: [.68, .025], ms: 4.25, range: 1.5, mp: [360, 50], reg: 5 }, start: 1, build: [18, 25, 24, 29, 19, 22],
    p: ['Dritter Schlag', 'Jeder dritte Treffer auf denselben Gegner macht Extraschaden und dich kurz schneller.', [['Schaden', 'm', 40, 13, { ap: .6 }]], '30 % Lauftempo für 2 Sekunden.'],
    a: [
      { n: 'Zeitrad', d: 'Wirft ein Zahnrad, das verlangsamt und zu dir zurückkehrt. Auf dem Rückweg trifft es noch einmal. Lauf so, dass es dabei einen Champion trifft: Dann lädt Phasensprung schneller.', v: [['Hinweg', 'm', 66, 17, { ap: .42 }], ['Rückweg', 'm', 58, 19, { ap: .58 }]], x: 'Verlangsamt um 28 % für 1,2 Sekunden. Rückweg-Treffer: Phasensprung lädt 3 Sekunden schneller.', cd: 8.5, mp: 45, r: 8, w: .75, k: 'line', pc: 1, ct: .25, ai: 'poke',
        fire(g, u, x, z) { const f = X(this, u, 0), b = X(this, u, 1); g.shot(u, 16, x, z, { sp: 9, range: 8, w: .75, pierce: 1, ret: b, retSp: 11.5, dmg: f, mt: 1, hit: t => g.slow(t, .28, 1.2), hitB: t => { g.slow(t, .28, 1.2); if (t.type === 'hero') u.cd[2] = Math.max(0, u.cd[2] - 3); } }); } },
      { n: 'Zeitblase', d: 'Nach kurzer Zeit entsteht eine Blase, die verlangsamt. Betrittst du sie, betäubt sie alle Gegner darin und schützt dich.', v: [['Schaden', 'm', 45, 13, { ap: .45 }], ['Schild', 's', 80, 18, { ap: .6 }]], x: 'Betäubt 1,35 Sekunden, verlangsamt vorher um 42 %.', cd: 18, mp: 60, r: 9, w: 2.8, k: 'circle', ct: .2, ai: 'cc',
        fire(g, u, x, z) { const A = this; g.zone(u, 10, x, z, 2.8, 1.05, 2.4, { tick: .1, on() { const zz = this; if (zz.pop) return; for (const t of g.enemies(u)) if (t.type !== 'str' && D(t.x - x, t.z - z) < 2.8 + t.r * .5) g.slow(t, .42, .3); if (!u.dead && D(u.x - x, u.z - z) < 2.9) { zz.pop = 1; zz.stop = g.t; g.fx('bubble', x, z, 2.8); g.area(u, x, z, 2.8, X(A, u, 0), 1, t => g.stun(t, 1.35)); g.shield(u, X(A, u, 1), 2.5); } } }); } },
      { n: 'Phasensprung', d: 'Kurzer Sprung. Dein nächster Angriff springt zum Ziel und trifft härter.', v: [['Zusatzschaden', 'm', 70, 17, { ap: .55 }]], x: 'Der Angriff springt bis zu 6,5 weit zum Ziel (äußerer Kreis).', cd: 9, mp: 40, r: 3.6, w: .7, k: 'dash', ct: 0, ai: 'gap',
        fire(g, u, x, z) { g.fx('blink2', u.x, u.z, 1); g.dash(u, x, z, 18, 0); u.emp = 4; u.empS = g.tag; u.empT = g.t + 3.5; } },
      { n: 'Rückspulen', d: 'Springt dorthin zurück, wo du vor 4 Sekunden warst (blaues Abbild). Heilt dich und reißt eine Explosion auf.', v: [['Heilung', 'h', 80, 26, { ap: .35 }], ['Schaden', 'm', 170, 44, { ap: 1 }]], x: 'Heilt dazu 40 % des Lebens, das du in den 4 Sekunden verloren hast.', cd: 70, mp: 100, r: 0, w: 3.4, k: 'self', ct: 0, ai: 'rewind',
        fire(g, u) { const h = u.hist[0] || [u.x, u.z, u.hp]; g.fx('blink2', u.x, u.z, 1.4); u.x = h[0]; u.z = h[1]; g.bound(u); u.dash = null; u.tele = g.tick; g.heal(u, X(this, u, 0) + .4 * Math.max(0, h[2] - u.hp)); g.fx('rewind', u.x, u.z, 3.4); g.area(u, u.x, u.z, 3.4, X(this, u, 1), 1); } }
    ] },
  { n: 'Korro', t: 'der Riffritter', role: 'Tank und Störer, Nahkampf', diff: 2, melee: 1, color: '#d9503a',
    s: { hp: [620, 104], ad: [56, 3.7], ar: [33, 4.7], mr: [32, 2], as: [.63, .02], ms: 4.05, range: 1.7, mp: [320, 45], reg: 3.4 }, start: 2, build: [36, 34, 22, 23, 16, 21],
    p: ['Hartschale', 'Jede Fähigkeit härtet deinen Panzer 5 Sekunden lang, bis zu 3 Schichten. Mit 3 Schichten heilt dich jede Fähigkeit.', [], 'Je Schicht 7 Rüstung und Magieschutz (+0,8 pro Champion-Stufe). Heilt 4 % deines Lebens.'],
    a: [
      { n: 'Scherenwurf', d: 'Packt den nächsten Gegner vor dir und wirft ihn hinter dich. Champions werden zuerst gegriffen. Hast du einen erwischt, lädt Brandungswelle schneller.', v: [['Schaden', 'm', 68, 18, { ap: .55 }]], x: 'Schleudert 0,8 Sekunden hoch. Brandungswelle lädt 4 Sekunden schneller.', cd: 10, mp: 50, r: 3.4, w: .95, k: 'line', pc: 1, ct: .22, ai: 'grab',
        fire(g, u) { const c = Math.cos(u.face), s = Math.sin(u.face), L = g.enemies(u).filter(t => { if (t.type === 'str') return false; const dx = t.x - u.x, dz = t.z - u.z, f = dx * c + dz * s; return f > -.2 && f < 3.4 + t.r && Math.abs(dz * c - dx * s) < .95 + t.r * .7; }).sort((a, b) => (a.type !== 'hero') - (b.type !== 'hero') || D(a.x - u.x, a.z - u.z) - D(b.x - u.x, b.z - u.z)), t = L[0]; g.fx('snap', u.x + c * 1.9, u.z + s * 1.9, 1.4); if (!t) return; g.dmg(u, t, X(this, u, 0), 1); if (t.dead) return; g.stun(t, .8, 1); if (t.type === 'hero') u.cd[2] = Math.max(0, u.cd[2] - 4); g.dash(t, u.x - c * 2.7, u.z - s * 2.7, 13, 1); } },
      { n: 'Panzerschale', d: 'Du ziehst dich in deine Schale zurück und nimmst weniger Schaden. Danach platzt sie auf und trifft alle um dich.', v: [['Schaden', 'm', 42, 12, { ap: .35, maxhp: .025 }]], x: '30 % weniger Schaden für 2,5 Sekunden. Die Hälfte des geschluckten Schadens kommt beim Platzen dazu.', cd: 14, mp: 55, r: 0, w: 3.2, k: 'self', ct: 0, ai: 'shield',
        fire(g, u) { u.wT = u.grd = g.t + 2.5; u.soak = 0; g.fx('charge', u.x, u.z, 1); g.zone(u, 14, u.x, u.z, 3.2, 2.5, 0, { fol: 1, end: () => { g.fx('burstshell', u.x, u.z, 3.2); g.area(u, u.x, u.z, 3.2, X(this, u, 0) + .5 * u.soak, 1, t => g.slow(t, .3, 1)); u.soak = 0; } }); } },
      { n: 'Brandungswelle', d: 'Eine Welle rollt nach vorn, schiebt alle Gegner mit und verlangsamt sie.', v: [['Schaden', 'm', 72, 19, { ap: .65 }]], x: 'Verlangsamt um 35 % für 1,2 Sekunden.', cd: 8, mp: 50, r: 7.5, w: 1.3, k: 'line', pc: 1, ct: .22, ai: 'poke',
        fire(g, u, x, z) { const c = Math.cos(u.face), s = Math.sin(u.face); g.shot(u, 17, x, z, { sp: 11, range: 7.5, w: 1.3, pierce: 1, dmg: X(this, u, 0), mt: 1, hit: t => { g.slow(t, .35, 1.2); g.dash(t, t.x + c * 2.2, t.z + s * 2.2, 11, 1); } }); } },
      { n: 'Strudel', d: 'Ein Strudel zieht alle Gegner zur Mitte und schleudert sie am Ende hoch.', v: [['Schaden je halbe Sekunde', 'm', 21, 6, { ap: .12 }], ['Schaden am Ende', 'm', 80, 22, { ap: .45 }]], x: 'Zieht 2,5 Sekunden, schleudert 0,8 Sekunden hoch.', cd: 75, mp: 100, r: 8, w: 3.9, k: 'circle', ct: .25, ai: 'ult',
        fire(g, u, x, z) { const A = this; g.zone(u, 13, x, z, 3.9, .5, 2.6, { tick: .1, n: 0, on() { if (this.bang) return; const m = ++this.n; for (const t of g.enemies(u)) { if (t.type === 'str' || t.dash) continue; const dx = x - t.x, dz = z - t.z, d = D(dx, dz); if (d < 4.1 && d > .5) { const q = Math.min(d - .4, .17); t.x += dx / d * q; t.z += dz / d * q; g.bound(t); } } if (m % 5 === 0 && m < 25) g.area(u, x, z, 3.9, X(A, u, 0), 1); if (m >= 25) { this.bang = 1; g.fx('splash', x, z, 3.9); g.area(u, x, z, 3.9, X(A, u, 1), 1, t => g.stun(t, .8, 1)); } } }); } }
    ] },
  { n: 'Nyra', t: 'die Mondmotte', role: 'Magierin und Beschützerin, Fernkampf', diff: 2, color: '#a88be8',
    s: { hp: [612, 74], ad: [56, 2.6], ar: [31, 3.7], mr: [31, 1.2], as: [.64, .018], ms: 4.1, range: 5.6, mp: [430, 60], reg: 6.5 }, proj: 18, start: 1, build: [18, 35, 34, 29, 20, 19],
    p: ['Mondlicht', 'Triffst du einen Champion mit einer Fähigkeit, bekommen du und dein Partner in der Nähe einen Schild (alle 5 Sekunden).', [['Schild', 's', 28, 6, { ap: .1 }]], 'Hält 2,5 Sekunden.'],
    a: [
      { n: 'Mondstrahl', d: 'Nach kurzem Aufleuchten trifft ein Strahl alle Gegner in der Linie. Am äußeren Ende ist er am stärksten.', v: [['Schaden', 'm', 63, 12, { ap: .4 }]], x: 'Weiter als 5 entfernt: 35 % mehr Schaden. Minions nehmen 45 % weniger.', cd: 6.5, mp: 50, r: 8.5, w: .85, k: 'line', pc: 1, ct: .1, ai: 'poke',
        fire(g, u, x, z) { const a = u.face, sx = u.x, sz = u.z; g.zone(u, 12, sx, sz, .85, .45, 0, { a, len: 8.5, end: () => { g.fx('beam', sx, sz, 8.5, Math.round(a * 100)); g.rect(u, sx, sz, a, 8.5, .85, 0, t => { const far = D(t.x - sx, t.z - sz) > 5; if (far && t.type === 'hero') g.fx('silk', t.x, t.z, 1); g.dmg(u, t, X(this, u, 0) * (far ? 1.35 : 1) * (t.type === 'min' ? .55 : 1), 1); }); } }); } },
      { n: 'Seidenschleier', d: 'Mit dem Mauszeiger auf einem gegnerischen Champion: Schaden und Verlangsamung. Sonst: Schild und Tempo für dich und deinen Partner in der Nähe.', v: [['Schild', 's', 56, 11, { ap: .28 }], ['Schaden auf Gegner', 'm', 70, 16, { ap: .45 }]], x: 'Schild hält 3 Sekunden, 22 % Lauftempo für 2 Sekunden. Auf Gegner: Reichweite 8, 40 % langsamer für 1,5 Sekunden.', cd: 13, mp: 60, r: 0, w: 8, k: 'self', ct: 0, ai: 'shield', br: 7,
        fire(g, u, x, z) { const A = this, e = g.heroes.filter(h => h.team !== u.team && !h.dead && !h.hidden && D(h.x - x, h.z - z) < 1.6 && D(h.x - u.x, h.z - u.z) < 8 + h.r).sort((a, b) => D(a.x - x, a.z - z) - D(b.x - x, b.z - z))[0]; if (e) { u.face = Math.atan2(e.z - u.z, e.x - u.x); g.bolt(u, e, 18, 22, 0, () => { g.fx('silk', e.x, e.z, 1.5); g.dmg(u, e, X(A, u, 1), 1); if (!e.dead) g.slow(e, .4, 1.5); }); return; } for (const h of g.heroes) if (h.team === u.team && !h.dead && D(h.x - u.x, h.z - u.z) < 8) { g.shield(h, X(this, u, 0), 3); h.hasteT = g.t + 2; h.hasteA = .22; g.fx('silk', h.x, h.z, 1.5); } } },
      { n: 'Schlafstaub', d: 'Wer nach kurzer Zeit im Kreis steht, schläft ein. Nur Schaden durch Champions weckt auf, dieser Treffer ist aber stärker.', v: [['Schaden', 'm', 44, 12, { ap: .34 }]], x: 'Schlaf bis zu 1,6 Sekunden. Der weckende Treffer macht 25 % mehr Schaden.', cd: 13, mp: 65, r: 8, w: 2.1, k: 'circle', ct: .2, ai: 'cc',
        fire(g, u, x, z) { g.zone(u, 16, x, z, 2.1, .6, 0, { end: () => { g.fx('dust', x, z, 2.1); g.area(u, x, z, 2.1, X(this, u, 0), 1, t => g.sleep(t, 1.6)); } }); } },
      { n: 'Vollmond', d: 'Ein Mond steht über dem Gebiet: Er heilt dich und deinen Partner und verletzt und verlangsamt Gegner.', v: [['Schaden je halbe Sekunde', 'm', 22, 5, { ap: .08 }], ['Heilung je halbe Sekunde', 'h', 9, 2.5, { ap: .04 }]], x: 'Steht 5 Sekunden, verlangsamt um 28 %.', cd: 75, mp: 100, r: 9, w: 4.2, k: 'circle', ct: .25, ai: 'ult',
        fire(g, u, x, z) { g.zone(u, 15, x, z, 4.2, .4, 5, { tick: .5, on: () => { g.area(u, x, z, 4.2, X(this, u, 0), 1, t => g.slow(t, .28, .7)); for (const h of g.heroes) if (h.team === u.team && !h.dead && D(h.x - x, h.z - z) < 4.4) g.heal(h, X(this, u, 1)); } }); } }
    ] },
  { n: 'Zita', t: 'die Igelschützin', role: 'Schützin, Fernkampf', diff: 2, color: '#c23a68',
    s: { hp: [560, 80], ad: [55, 2.8], ar: [27, 3.9], mr: [30, 1], as: [.69, .029], ms: 4.15, range: 5.8, mp: [310, 42], reg: 3.6 }, proj: 19, start: 0, build: [25, 13, 14, 28, 15, 13],
    p: ['Widerhaken', 'Deine Treffer hinterlassen Stacheln im Gegner, bis zu 6. Reiß sie mit E heraus.', [], 'Stacheln bleiben 6 Sekunden stecken.'],
    a: [
      { n: 'Stachelsalve', d: 'Schießt fünf Stacheln im Fächer. Jeder, der trifft, bleibt stecken.', v: [['Schaden je Stachel', 'p', 23, 6, { ad: .27 }]], cd: 8, mp: 50, r: 6.8, w: 1.2, k: 'line', pc: 1, ct: .18, ai: 'poke',
        fire(g, u) { for (let i = -2; i < 3; i++) { const a = u.face + i * .15; g.shot(u, 19, u.x + Math.cos(a) * 5, u.z + Math.sin(a) * 5, { sp: 19, range: 6.8, w: .3, dmg: X(this, u, 0), mt: 0, hit: t => g.quill(t) }); } } },
      { n: 'Rückstoß', d: 'Schuss aus nächster Nähe: wirft Gegner vor dir zurück und dich in die andere Richtung.', v: [['Schaden', 'p', 50, 14, { ad: .55 }]], x: 'Verlangsamt um 35 % für 1,2 Sekunden. Setzt einen Stachel.', cd: 14, mp: 55, r: 3.6, w: 1.5, k: 'line', pc: 1, dash: 1, ct: 0, ai: 'recoil',
        fire(g, u) { const c = Math.cos(u.face), s = Math.sin(u.face), f = u.face; g.fx('blast', u.x + c * 1.4, u.z + s * 1.4, 2, Math.round(f * 100)); g.rect(u, u.x, u.z, f, 3.6, 1.5, X(this, u, 0), t => { g.quill(t); g.slow(t, .35, 1.2); g.dash(t, t.x + c * 1.8, t.z + s * 1.8, 13, 1); }); g.dash(u, u.x - c * 4.2, u.z - s * 4.2, 16, 2, () => { u.face = f; }); } },
      { n: 'Herausreißen', d: 'Reißt alle Stacheln aus den Gegnern in der Nähe. Je mehr stecken, desto mehr Schaden. Ab 4 Stacheln verlangsamt es stark, bei 6 hält es Champions fest.', v: [['Grundschaden', 'p', 20, 6, {}], ['Schaden je Stachel', 'p', 14, 4, { ad: .15 }]], x: 'Ab 4 Stacheln: 40 % langsamer für 1,5 Sekunden. Bei 6: 0,8 Sekunden festgehalten.', cd: 9, mp: 40, r: 0, w: 10, k: 'self', ct: 0, ai: 'pull', ok: (g, u) => g.enemies(u).some(t => t.qu && t.quT > g.t && D(t.x - u.x, t.z - u.z) < 10),
        fire(g, u) { for (const t of g.enemies(u)) { if (!t.qu || t.quT < g.t || t.type === 'str' || D(t.x - u.x, t.z - u.z) >= 10) continue; const n = t.qu; t.qu = 0; g.fx('rip', t.x, t.z, .5 + n * .15, n); g.dmg(u, t, X(this, u, 0) + n * X(this, u, 1), 0); if (n > 3 && !t.dead) g.slow(t, .4, 1.5); if (n > 5 && t.type === 'hero' && !t.dead) g.root(t, .8); } } },
      { n: 'Stachelregen', d: 'Zita rollt sich ein und schießt dreimal Stacheln in alle Richtungen.', v: [['Schaden je Stachel', 'p', 38, 10, { ad: .24 }]], x: 'Dreimal zwölf Stacheln, jeder bleibt stecken.', cd: 70, mp: 100, r: 0, w: 6.5, k: 'self', ct: .15, ai: 'near2',
        fire(g, u) { const A = this; u.wT = g.t + .95; g.zone(u, 17, u.x, u.z, 1, 0, .95, { fol: 1, tick: .32, n: 0, on() { const o = this.n++ * .17; for (let i = 0; i < 12; i++) { const a = i * .5236 + o; g.shot(u, 19, u.x + Math.cos(a) * 5, u.z + Math.sin(a) * 5, { sp: 16, range: 6.5, w: .32, dmg: X(A, u, 0), mt: 0, hit: t => g.quill(t) }); } g.fx('spin', u.x, u.z, 2); } }); } }
    ] },
  { n: 'Morr', t: 'der Leerenwanderer', role: 'Magischer Kämpfer, Nahkampf', diff: 3, melee: 1, color: '#3fd0c0',
    s: { hp: [710, 121], ad: [66, 4], ar: [32, 4.7], mr: [34, 2.2], as: [.66, .025], ms: 4.2, range: 1.6, mp: [420, 55], reg: 6 }, start: 1, build: [18, 35, 31, 29, 19, 22],
    p: ['Leerenhaut', 'Nach jeder Fähigkeit bekommst du einen kleinen Magieschild.', [['Magieschild', 's', 35, 8, { ap: .2 }]], 'Hält 3 Sekunden und schluckt nur Magieschaden.'],
    a: [
      { n: 'Stillekugel', d: 'Eine Kugel fliegt zum gewählten Gegner, bringt Champions zum Schweigen und gibt dir einen Schild.', v: [['Schaden', 'm', 75, 22, { ap: .65 }], ['Schild', 's', 70, 18, { ap: .4 }]], x: 'Stille 1 Sekunde, Schild 2 Sekunden.', cd: 9, mp: 65, r: 6.5, w: .6, k: 'unit', ct: .15, ai: 'poke',
        fire(g, u, x, z, t) { if (!t || t.dead) return; const A = this; g.shield(u, X(A, u, 1), 2); g.bolt(u, t, 18, 18, 0, () => { g.fx('shade', t.x, t.z, 1); g.dmg(u, t, X(A, u, 0), 1); if (!t.dead) g.silence(t, 1); }); } },
      { n: 'Leerenklinge', d: 'Dein nächster Angriff macht zusätzlichen Magieschaden und gibt dir Mana zurück. Gegen Champions lädt Rissschritt schneller.', v: [['Zusatzschaden', 'm', 60, 17, { ap: .6 }]], x: 'Gibt 45 Mana zurück. Rissschritt lädt 1,5 Sekunden schneller.', cd: 6, mp: 0, r: 0, w: 1.6, k: 'self', ct: 0, ai: 'reset',
        fire(g, u) { u.atkCd = 0; u.wind = 0; u.emp = 5; u.empS = g.tag; u.empT = g.t + 4; g.fx('charge', u.x, u.z, 1); } },
      { n: 'Leerenpuls', d: 'Eine breite Druckwelle nach vorn, die stark verlangsamt.', v: [['Schaden', 'm', 85, 22, { ap: .7 }]], x: 'Verlangsamt um 50 % für 1 Sekunde.', cd: 15, mp: 55, r: 5.2, w: 1.8, k: 'line', pc: 1, ct: .2, ai: 'poke',
        fire(g, u) { const a = u.face; g.fx('blast', u.x + Math.cos(a) * 2, u.z + Math.sin(a) * 2, 3.2, Math.round(a * 100)); g.rect(u, u.x, u.z, a, 5.2, 1.8, X(this, u, 0), t => g.slow(t, .5, 1), 1); } },
      { n: 'Rissschritt', d: 'Kurzer Teleport mit Explosion am Ziel. Schnell hintereinander wird er stärker, kostet aber immer mehr Mana. Bist du an einem Kill beteiligt, ist er sofort bereit und wieder billig.', v: [['Schaden', 'm', 85, 22, { ap: .45 }]], x: 'Je Stapel (bis 4, 10 Sekunden) 25 % mehr Schaden und 45 Mana mehr.', cd: 9, mp: 45, r: 5, w: 2.6, k: 'dash', ct: 0, ai: 'gap', cost: (g, u) => 45 * (1 + (g.t < u.rsT ? u.rs : 0)),
        fire(g, u, x, z) { const n = g.t < u.rsT + .001 ? u.rs : 0; u.rs = Math.min(4, n + 1); u.rsT = g.t + 10; g.fx('blink2', u.x, u.z, 1); u.x = x; u.z = z; g.bound(u); u.dash = null; u.tele = g.tick; g.fx('quake', u.x, u.z, 2.6); g.area(u, u.x, u.z, 2.6, X(this, u, 0) * (1 + .25 * n), 1); } }
    ] },
  { n: 'Rasko', t: 'der Schatzdachs', role: 'Glutsammler, Fernkampf', diff: 2, color: '#e8862a',
    s: { hp: [610, 86], ad: [63, 3.5], ar: [30, 4], mr: [30, 1.1], as: [.69, .025], ms: 4.05, range: 5.6, mp: [360, 45], reg: 4.5 }, proj: 4, start: 1, build: [18, 35, 19, 31, 29, 19],
    p: ['Glutsammler', 'Du sammelst Glut: für jeden Minion, den deine Q tötet, und für Fähigkeitstreffer auf Champions. Glut macht deine Q für immer stärker.', [], 'Ab 25 Glut explodiert die Q. Ab 60 größere Explosion und Brand. Ab 100 erledigt sie Champions unter 7 % Leben. Jede Glut gibt 1,2 Schaden.'],
    a: [
      { n: 'Glutschuss', d: 'Ein Glutball. Deine gesammelte Glut erhöht den Schaden und verwandelt ihn.', v: [['Schaden ohne Glut', 'm', 72, 18, { ap: .5, ad: .55 }]], x: 'Dazu 1,2 Schaden je Glut.', cd: 4, mp: 25, r: 8, w: .6, k: 'line', ct: .18, ai: 'poke',
        fire(g, u, x, z) { const n = u.heat, d = X(this, u, 0) + 1.2 * n; g.shot(u, 9, x, z, { sp: 17, range: 7.5, w: .55, q: 1, qp: g.t < u.qbT ? .35 : 0, boom: n >= 60 ? 2.6 : n >= 25 ? 1.8 : 0, bfx: 'fire', dmg: d, mt: 1, hit: t => { if (t.type === 'str') return; if (t.sparkT > g.t) { t.sparkT = 0; u.heat += 3; g.fx('fire', t.x, t.z, 1); g.dmg(u, t, .25 * d, 1); if (t.dead) return; } if (n >= 60) g.burn(u, t); if (n >= 100 && t.type === 'hero' && t.hp < .07 * t.maxhp) { g.fx('exec', t.x, t.z, 1.8); g.die(t, u); } } }); } },
      { n: 'Funkenstoß', d: 'Ein breiter Funkenschwall, der durch alle Gegner geht und sie verlangsamt. Getroffene Champions fangen Funken: Dein nächster Glutschuss auf sie trifft härter und bringt mehr Glut.', v: [['Schaden', 'm', 70, 18, { ap: .6 }]], x: 'Verlangsamt um 30 % für 1,5 Sekunden. Funken halten 4 Sekunden: 25 % mehr Schaden und 3 Glut.', cd: 11, mp: 55, r: 8, w: 1.1, k: 'line', pc: 1, ct: .25, ai: 'poke',
        fire(g, u, x, z) { g.shot(u, 8, x, z, { sp: 13, range: 8, w: 1.1, pierce: 1, dmg: X(this, u, 0), mt: 1, hit: t => { g.slow(t, .3, 1.5); if (t.type === 'hero') t.sparkT = g.t + 4; } }); } },
      { n: 'Aschenflug', d: 'Ein Satz durch die Luft. Danach läufst du kurz schneller und deine Q ist 10 Sekunden lang verstärkt.', x: '35 % Lauftempo für 2 Sekunden. 10 Sekunden lang: Q ignoriert 35 % Magieschutz und lädt doppelt so schnell.', cd: 20, mp: 45, r: 4.2, w: .7, k: 'dash', ct: 0, ai: 'escape',
        fire(g, u, x, z) { g.fx('smoke', u.x, u.z, 1.2); g.dash(u, x, z, 15, 0); u.hasteT = g.t + 2; u.hasteA = .35; u.qbT = g.t + 10; u.cd[0] *= .5; g.fx('charge', u.x, u.z, 1); } },
      { n: 'Feuerwalze', d: 'Eine riesige Walze aus Glut rollt weit über die Lane.', v: [['Schaden', 'm', 180, 42, { ap: .85, ad: .5 }]], x: 'Verlangsamt um 40 % für 1,5 Sekunden. Jeder getroffene Champion bringt Glut.', cd: 75, mp: 100, r: 15, w: 2.4, k: 'line', pc: 1, ct: .4, ai: 'ult',
        fire(g, u, x, z) { g.shot(u, 9, x, z, { sp: 12, range: 15, w: 2.4, pierce: 1, dmg: X(this, u, 0), mt: 1, hit: t => { g.fx('fire', t.x, t.z, 1.6); g.slow(t, .4, 1.5); if (t.type === 'hero') { g.burn(u, t); u.heat += 3; } } }); g.fx('meteor', u.x, u.z, 2); } }
    ] },
  { n: 'Bjarne', t: 'der Bärenritter', role: 'Kämpfer, Nahkampf, ohne Mana', diff: 1, melee: 1, color: '#4a78c8',
    s: { hp: [570, 94], ad: [54, 3.6], ar: [31, 4.2], mr: [32, 1.9], as: [.63, .024], ms: 4.1, range: 1.7, mp: [100, 0], reg: 0 }, start: 0, build: [36, 16, 32, 23, 22, 21],
    p: ['Winterschlaf', 'Nach 7 Sekunden ohne Schaden heilst du schnell. Jeder Minion, den du tötest, härtet dich dauerhaft.', [], '1,8 % Leben pro Sekunde. Je Minion 0,5 Rüstung und Magieschutz, höchstens 30.'],
    a: [
      { n: 'Bärensprint', d: 'Du schüttelst Verlangsamungen ab und läufst schnell. Dein nächster Schlag trifft härter und bringt zum Schweigen. Schaden, den Dickes Fell geschluckt hat, kommt dazu.', v: [['Zusatzschaden', 'p', 25, 12, { ad: .3 }]], x: '32 % Lauftempo für 2,5 Sekunden, Stille 0,9 Sekunden.', cd: 9, mp: 0, r: 0, w: 1.7, k: 'self', ct: 0, ai: 'gapbuff',
        fire(g, u) { u.emp = 6; u.empS = g.tag; u.empT = g.t + 4.5; u.hasteT = g.t + 2.5; u.hasteA = .32; u.slowT = 0; u.atkCd = 0; u.wind = 0; g.fx('charge', u.x, u.z, 1); } },
      { n: 'Dickes Fell', d: 'Du nimmst kurz weniger Schaden und bekommst einen Schild. Was das Fell schluckt, steckt in deinem nächsten Bärensprint-Schlag.', v: [['Schild', 's', 60, 15, { maxhp: .07 }]], x: '30 % weniger Schaden für 2,5 Sekunden.', cd: 16, mp: 0, r: 0, w: 1.7, k: 'self', ct: 0, ai: 'shield',
        fire(g, u) { g.shield(u, X(this, u, 0), 2.5); u.wT = u.grd = g.t + 2.5; u.soak = 0; g.fx('gust', u.x, u.z, 1.4); } },
      { n: 'Klingenwirbel', d: 'Du wirbelst drei Sekunden mit dem Großschwert und kannst dabei laufen.', v: [['Schaden je Drehung', 'p', 19, 6, { ad: .3 }]], x: 'Sieben Drehungen in 3 Sekunden.', cd: 10, mp: 0, r: 0, w: 2.7, k: 'self', ct: 0, ai: 'aura',
        fire(g, u) { const A = this; u.spinT = g.t + 3; g.zone(u, 18, u.x, u.z, 2.7, 0, 3, { fol: 1, tick: .43, on: () => { if (g.t >= u.stunT) g.area(u, u.x, u.z, 2.7, X(A, u, 0), 0); } }); } },
      { n: 'Urteil der Tatze', d: 'Ein gewaltiger Hieb auf einen Champion. Je weniger Leben er hat, desto mehr Schaden.', v: [['Schaden', 'm', 150, 40, {}]], x: 'Dazu 30 % des Lebens, das dem Ziel fehlt.', cd: 70, mp: 0, r: 3.4, w: .8, k: 'target', ct: .35, ai: 'exec',
        fire(g, u, x, z, t) { if (!t || t.dead) return; g.fx('exec', t.x, t.z, 2.2); g.fx('quake', t.x, t.z, 2); g.dmg(u, t, X(this, u, 0) + .3 * (t.maxhp - t.hp), 1); } }
    ] },
  { n: 'Lumi', t: 'die Laternenhexe', role: 'Magierin, Fernkampf mit Nahkampf-Q', diff: 2, color: '#9ccf3a',
    s: { hp: [675, 94], ad: [56, 2.8], ar: [33, 4.4], mr: [32, 1.5], as: [.67, .018], ms: 4.1, range: 5.6, mp: [400, 55], reg: 5.5 }, proj: 20, start: 1, build: [18, 35, 34, 29, 31, 19],
    p: ['Laternenglut', 'Nach jeder Fähigkeit glüht die Laterne: Dein nächster Angriff macht zusätzlichen Magieschaden.', [['Zusatzschaden', 'm', 31, 7, { ap: .3 }]], 'Hält 4 Sekunden.'],
    a: [
      { n: 'Grätenschlag', d: 'Lumi schwingt ihren Fischbesen im Bogen vor sich. Wen außen der Fischkopf erwischt, den trifft es härter und er wird langsamer.', v: [['Schaden', 'm', 92, 22, { ap: .65 }]], x: 'Mit dem Kopf (weiter als 2,2 entfernt): 35 % mehr Schaden und 1 Sekunde um 35 % verlangsamt.', cd: 5.5, mp: 40, r: 3.7, w: 1.9, k: 'line', pc: 1, ct: .18, ai: 'poke',
        fire(g, u) { const f = u.face; g.fx('lumiQ', u.x, u.z, 3.7, Math.round(f * 100)); for (const t of g.enemies(u)) { if (t.type === 'str') continue; const dx = t.x - u.x, dz = t.z - u.z, d = D(dx, dz), w = Math.atan2(dz, dx) - f; if (d > 3.7 + t.r * .7 || d > .8 && Math.cos(w) < .3) continue; const kopf = d > 2.2; g.dmg(u, t, X(this, u, 0) * (kopf ? 1.35 : 1), 1); if (kopf && !t.dead) g.slow(t, .35, 1); } glut(g, u); } },
      { n: 'Laterne heben', d: 'Lumi hebt die Laterne. Drei Irrlichter fliegen zu den nächsten Gegnern, Champions zuerst.', v: [['Schaden je Irrlicht', 'm', 54, 10, { ap: .28 }]], x: 'Treffen mehrere Irrlichter denselben Champion, macht jedes weitere halben Schaden.', cd: 8, mp: 50, r: 0, w: 7, k: 'self', ct: .1, ai: 'near', ok: (g, u) => g.enemies(u).some(t => t.type !== 'str' && !t.hidden && D(t.x - u.x, t.z - u.z) < 7),
        fire(g, u) { const A = this, n = new Map(), Z = g.enemies(u).filter(t => t.type !== 'str' && !t.hidden && D(t.x - u.x, t.z - u.z) < 7).sort((a, b) => (a.type === 'min') - (b.type === 'min') || D(a.x - u.x, a.z - u.z) - D(b.x - u.x, b.z - u.z)); g.fx('lumiW', u.x, u.z, 2); glut(g, u); if (!Z.length) return; for (let i = 0; i < 3; i++) { const t = Z[i % Z.length]; g.bolt(u, t, 20, 11 + i * 1.5, 0, () => { const k = n.get(t) || 0; n.set(t, k + 1); if (!t.dead) g.dmg(u, t, X(A, u, 0) * (k ? .5 : 1), 1); }); } } },
      { n: 'Besenritt', d: 'Lumi saust auf dem Fischbesen los und rammt jeden auf dem Weg.', v: [['Schaden', 'm', 50, 14, { ap: .35 }]], cd: 15, mp: 50, r: 5.6, w: .8, k: 'dash', ct: 0, ai: 'escape',
        fire(g, u, x, z) { const a = Math.atan2(z - u.z, x - u.x), L = D(x - u.x, z - u.z); u.face = a; g.fx('smoke', u.x, u.z, 1.2); g.rect(u, u.x, u.z, a, L, .8, X(this, u, 0), 0, 1); g.dash(u, x, z, 16, 0); glut(g, u); } },
      { n: 'Fisch aus der Tiefe', d: 'Der Fischbesen taucht in den Boden ab und schießt riesig unter dem Ziel hervor. Wer darüber steht, fliegt in die Luft.', v: [['Schaden', 'm', 205, 42, { ap: .8 }]], x: 'Kommt nach 0,8 Sekunden. Schleudert 0,9 Sekunden hoch. Du kannst weiterlaufen.', cd: 75, mp: 100, r: 9, w: 2.7, k: 'circle', ct: .1, ai: 'ult',
        fire(g, u, x, z) { g.fx('lumiR', x, z, 2.7, u.id); glut(g, u); g.zone(u, 20, x, z, 2.7, .8, 0, { end: () => g.area(u, x, z, 2.7, X(this, u, 0), 1, t => g.stun(t, .9, 1)) }); } }
    ] }
];
function glut(g, u) { u.emp = 7; u.empS = 'P'; u.empT = g.t + 4; }
const SPELLS = [
  { n: 'Blitzsprung', d: 'Du springst sofort ein kurzes Stück zum Mauszeiger.', cd: 100, mp: 0, r: 4.5, w: .7, k: 'dash', ct: 0,
    fire(g, u, x, z) { g.fx('blink', u.x, u.z, 1); u.x = x; u.z = z; g.bound(u); u.dash = null; u.tele = g.tick; g.fx('blink', u.x, u.z, 1); } },
  { n: 'Heilung', d: 'Heilt dich sofort und macht dich kurz schneller. Ein Partner im Kreis wird auch geheilt, aber weniger.', v: [['Heilung für dich', 'h', 65, 11, {}], ['Heilung für deinen Partner', 'h', 35, 6, {}]], x: '30 % Lauftempo für 1,6 Sekunden.', cd: 90, mp: 0, r: 0, w: 4.5, k: 'self', ct: 0,
    fire(g, u) { g.heal(u, X(this, u, 0)); g.fx('heal', u.x, u.z, 1.6); for (const h of g.heroes) if (h !== u && h.team === u.team && !h.dead && D(h.x - u.x, h.z - u.z) < 4.5) { g.heal(h, X(this, u, 1)); g.fx('heal', h.x, h.z, 1.6); } u.hasteT = g.t + 1.6; u.hasteA = .3; } }
];
const abil = (c, s) => s < 4 ? CH[c].a[s] : SPELLS[s - 4];
const RELR = 3.2, HOMEW = 10;   // Kreis der Heilkräuter, Wartezeit der Basisheilung
const ULT_LVL = 5, MAXLVL = 14;
const PASSIVE = 3.6, PLATE_END = 480;   // Gold pro Sekunde; bis Minute 8 hat der aeussere Turm Ruestungsplatten
/* Siegregeln: k = Kills, t = Türme, c = Minions (jeweils pro Team, 0 = zählt nicht). Der Nexus zählt immer. */
const RULES = { schnell: n => n > 2 ? { k: 5, t: 1, c: 120 } : { k: 1, t: 1, c: 60 }, nexus: () => ({ k: 0, t: 0, c: 0 }) };
const xpNeed = l => 130 + 75 * l;

function segD(px, pz, ax, az, bx, bz) { const dx = bx - ax, dz = bz - az, l = dx * dx + dz * dz; const t = l ? clamp(((px - ax) * dx + (pz - az) * dz) / l, 0, 1) : 0; return D(px - ax - dx * t, pz - az - dz * t); }

/* Schritt Richtung Ziel, läuft um Türme und Nexus herum. Wird auch für die Bewegungsvorhersage beim Gast benutzt. */
function stepTo(u, tx, tz, dist, obs) {
  let dx = tx - u.x, dz = tz - u.z, d = D(dx, dz);
  if (d <= dist) { u.x = tx; u.z = tz; push(u, obs); return true; }
  dx /= d; dz /= d;
  for (const o of obs) {
    const ox = o.x - u.x, oz = o.z - u.z, R = o.r + u.r + .08, al = ox * dx + oz * dz;
    if (al <= 0 || al > R + 1.6 || al > d + R * .3) continue;
    const pe = ox * dz - oz * dx;                       // seitlicher Abstand zur Laufrichtung
    if (Math.abs(pe) < R) {
      const s = pe >= 0 ? 1 : -1, od = Math.max(D(ox, oz), .01), nx = ox / od, nz = oz / od, k = clamp(1.25 - (od - R) / 1.6, 0, 1);
      const qx = -nz * s, qz = nx * s, sg = qx * dx + qz * dz < -.2 ? -1 : 1;
      dx = dx * (1 - k) + qx * sg * k; dz = dz * (1 - k) + qz * sg * k; const l = D(dx, dz) || 1; dx /= l; dz /= l;
    }
  }
  u.x += dx * dist; u.z += dz * dist; u.face = Math.atan2(dz, dx); push(u, obs); return false;
}
function push(u, obs) {
  for (const o of obs) { const dx = u.x - o.x, dz = u.z - o.z, d = D(dx, dz), R = o.r + u.r; if (d < R) { const n = d || 1; u.x = o.x + (d ? dx / n : 1) * R; u.z = o.z + dz / n * R; } }
  u.x = clamp(u.x, -MAP.hx + u.r, MAP.hx - u.r); const w = halfW(u.x) - u.r; u.z = clamp(u.z, -w, w);
}

/* Ausweichen darf nie schneller sein als Laufen */
function limit(u, x, z, m) { const dx = u.x - x, dz = u.z - z, d = D(dx, dz); if (d > m) { u.x = x + dx / d * m; u.z = z + dz / d * m; } }

class Game {
  constructor(picks, names, seed, rule) {
    this.n = picks.length; this.duo = this.n > 2; this.rule = rule || RULES.schnell(this.n);
    this.tick = 0; this.t = 0; this.id = 20; this.units = []; this.shots = []; this.zones = []; this.ev = []; this.evId = 1; this.over = -1; this.why = null; this.wave = 0; this.nextWave = 14; this.seed = seed || 7; this.first = false;
    this.names = names; this.relics = MAP.relics.map(r => ({ ...r, at: 40 }));
    this.heroes = picks.map((c, i) => this.addHero(i, c, i < this.n / 2 ? 0 : 1));
    for (const s of [-1, 1]) { const tm = s < 0 ? 0 : 1; this.addStr(tm, 0, s * MAP.t1, 3.4 * s, 1.15, 2700); this.addStr(tm, 1, s * MAP.t2, -3.4 * s, 1.15, 3100); this.addStr(tm, 2, s * MAP.nexus, 0, 2.1, 3300); }
    if (this.duo) for (const o of this.strs()) { o.hp = o.maxhp *= 1.35; o.ad *= 1.12; }
    this.obs = this.strs();
  }
  nid() { this.id = this.id >= 8090 ? 20 : this.id + 1; return this.id; }
  rnd() { this.seed = (this.seed * 16807) % 2147483647; return this.seed / 2147483647; }
  strs() { return this.units.filter(u => u.type === 'str' && !u.dead); }
  base(o) { return Object.assign({ id: this.nid(), hp: 1, maxhp: 1, ad: 0, ap: 0, ar: 0, mr: 0, r: .5, face: 0, atkCd: 0, wind: 0, sh: 0, shT: 0, stunT: 0, airT: 0, rootT: 0, slowT: 0, slowA: 0, dash: null, dead: false, hidden: false, seen: 0, hurtBy: {} }, o); }
  addHero(i, c, tm) {
    const u = this.base({ id: i + 1, type: 'hero', team: tm, c, r: .6, lvl: 1, xp: 0, gold: 500, k: 0, d: 0, cs: 0, items: [], cd: [0, 0, 0, 0, 0, 0], order: null, cast: null, an: [0, 0], hasteT: 0, hasteA: 0, asT: 0, asA: 0, invT: 0, emp: 0, empT: 0, wT: 0, burnT: 0, streak: 0, ack: 0, tele: -99, combat: 0, hits: 0, x: 0, z: 0, respawn: 0, idle: 0, mp: 0, heat: 0, fightT: -99, tg: 0, as_: 0, dd: 0, buf: null, pots: 0, potT: 0, qs: 0, qsT: 0, mark: {}, hop: 0, hopT: 0, uq: {}, silT: 0, spinT: 0, rs: 0, rsT: 0, msh: 0, mshT: 0, qbT: 0, blade: 0, flow: 0, hist: [], lx: 0, lz: 0, hurtAt: -99, earn: 0, grd: 0, soak: 0, slp: 0, slpA: 0, qu: 0, quT: 0, crT: 0, moonT: 0 });
    this.units.push(u); this.stats(u); this.spawn(u); return u;
  }
  spawn(u) { u.dead = false; u.x = (u.team ? 1 : -1) * MAP.spawn; u.z = this.duo ? (u.id % 2 ? -1.5 : 1.5) : 0; u.buf = null; u.face = u.team ? Math.PI : 0; u.hp = u.maxhp; u.mp = u.maxmp; u.order = null; u.cast = null; u.dash = null; u.stunT = u.rootT = u.slowT = u.burnT = u.invT = u.airT = 0; if (u.c !== 12 && u.c !== 13) u.heat = 0; u.tg = 0; u.potT = 0; u.flow = 0; u.hist = []; u.hurtAt = -99; u.grd = u.slp = u.qu = 0; u.silT = u.spinT = u.blade = u.rs = u.rsT = u.msh = u.mshT = u.qbT = 0; if (u.c === 11) u.heat = 0; u.lx = u.x; u.lz = u.z; u.tele = this.tick; u.hurtBy = {}; }
  stats(u) {
    const s = CH[u.c].s, l = u.lvl, it = u.items.map(i => ITEMS[i]), sum = k => it.reduce((a, i) => a + (i[k] || 0), 0), old = u.maxhp, om = u.maxmp || 0;
    u.maxhp = lv(...s.hp, l) + sum('hp'); u.maxmp = lv(...s.mp, l); u.ad0 = u.ad = lv(...s.ad, l) + sum('ad'); u.ap = sum('ap'); u.ar0 = u.ar = lv(...s.ar, l) + sum('ar'); u.mr0 = u.mr = lv(...s.mr, l) + sum('mr');
    u.as0 = Math.min(2.4, lv(...s.as, l) * (1 + sum('as'))); u.ms0 = s.ms + sum('ms'); u.range = s.range; u.ls = sum('ls'); u.haste = sum('haste'); u.pen = 1 - it.reduce((a, i) => a * (1 - (i.pen || 0)), 1); u.mpen = 1 - it.reduce((a, i) => a * (1 - (i.mpen || 0)), 1); u.penf = sum('penf'); u.mpr = s.reg + sum('mpr') + l * .25; u.hpr = sum('hpr'); u.thorn = sum('thorn'); u.onhit = sum('onhit'); u.uq = {}; for (const i of it) if (i.u) u.uq[i.u] = 1; if (u.uq.amp) u.ap = Math.round(u.ap * 1.18);
    if (!u.dead && old > 1) { u.hp += Math.max(0, u.maxhp - old); u.mp += Math.max(0, u.maxmp - om); } u.hp = Math.min(u.hp, u.maxhp);
  }
  addStr(tm, k, x, z, r, hp) { this.units.push(this.base({ id: 5 + tm * 3 + k, type: 'str', k, team: tm, x, z, r, hp, maxhp: hp, ar: 45, mr: 45, ad: k === 2 ? 0 : 145 + k * 25, range: 7.6, ramp: 0, aggro: 0, tgt: 0 })); }
  addMinion(tm, k, i) {
    const m = this.t / 60, s = tm ? 1 : -1, lost = this.units.filter(u => u.type === 'str' && u.team !== tm && u.dead).length, f = 1 + lost * .1 + Math.max(0, m - 9) * .05;
    const st = [[430, 27, 13, 1.3, 1.1, 24], [285, 16, 23, 4.8, .75, 18], [760, 68, 40, 6.2, .8, 52]][k];
    this.units.push(this.base({ type: 'min', k, team: tm, x: s * (MAP.nexus - [5.4, 4.2, 3][k]), z: (i % 3 - 1) * 1.15, face: tm ? Math.PI : 0, r: [.45, .43, .72][k], hp: (st[0] + st[1] * .65 * m) * f, maxhp: (st[0] + st[1] * .65 * m) * f, ad: (st[2] + m * .8) * f, range: st[3], as0: st[4], gold: st[5], ms0: 3.35, off: (i % 3 - 1) * 1.15, tgt: 0, think: i % 5, stuck: 0, call: 0, mad: 0, ar: k === 2 ? 20 : 0 }));
  }
  addPet(u, x, z) { const W = CH[4].a[1], hp = X(W, u, 1); this.fx('build', x, z, .9); this.units.push(this.base({ type: 'pet', team: u.team, own: u.id, x, z, r: .5, hp, maxhp: hp, ad: X(W, u, 0), as0: 1.3, range: 5.8, end: this.t + 14, tgt: 0, face: u.face })); }
  get(id) { return this.units.find(u => u.id === id && !u.dead); }
  enemies(u) { return this.units.filter(t => t.team !== u.team && !t.dead); }
  fx(k, x, z, a, b) { this.ev.push([this.evId++, k, Math.round(x * 100), Math.round(z * 100), a ? Math.round(a * 100) : 0, b || 0, this.tick]); }

  /* ---------- Wirkungen ---------- */
  stun(u, d, air) { if (u.type === 'str') return; u.stunT = Math.max(u.stunT, this.t + d); if (air) u.airT = this.t + d; u.cast = null; u.wind = 0; }
  silence(u, d) { if (u.type !== 'hero') return; u.silT = Math.max(u.silT || 0, this.t + d); u.cast = null; this.fx('puff', u.x, u.z, 1.2); }
  sleep(u, d) { if (u.type === 'str') return; this.stun(u, d); u.slp = this.t + d; u.slpA = this.t + .1; }
  quill(t) { if (t.type === 'str' || t.dead) return; t.qu = Math.min(6, (t.quT > this.t ? t.qu || 0 : 0) + 1); t.quT = this.t + 6; }
  gain(h, a) { h.gold += a; h.earn += a; }
  /* Kopfgeld: Serie ohne Tod plus deutlicher Goldvorsprung vor den Gegnern */
  bounty(u) { const f = this.heroes.filter(h => h.team !== u.team), lead = u.earn - f.reduce((a, h) => a + h.earn, 0) / f.length, b = Math.round((Math.max(0, u.streak - 1) * 100 + Math.max(0, lead - 500) * .3) / 10) * 10; return b < 100 ? 0 : Math.min(800, b); }
  root(u, d) { if (u.type !== 'str') { u.rootT = Math.max(u.rootT, this.t + d); if (u.dash && !u.dash.un) u.dash = null; } }
  slow(u, a, d) { if (u.type === 'str') return; if (this.t > u.slowT || a >= u.slowA) { u.slowA = a; u.slowT = this.t + d; } }
  shield(u, a, d) { if (u.uq && u.uq.vital) a *= 1.2; u.sh = Math.max(u.sh, a); u.shT = this.t + d; }
  heal(u, a) { if (u.dead) return; if (u.uq && u.uq.vital) a *= 1.2; const h = Math.min(a, u.maxhp - u.hp); u.hp += h; if (h > 8) this.ev.push([this.evId++, 'h', u.id, Math.round(h), 0, 0, this.tick]); }
  burn(s, t) { if (t.type === 'hero') { t.burnT = this.t + 3; t.burnBy = s; t.burnD = (.022 * t.maxhp + 6 + s.lvl * 2 + .06 * s.ap) / 3; } }
  dash(u, x, z, sp, un, cb) { if (u.type === 'str') return; const o = { x, z, r: u.r }; push(o, un === 2 || !un ? this.obs : []); u.dash = { x: o.x, z: o.z, sp, un, cb, tag: this.tag }; u.wind = 0; }
  shot(u, k, x, z, o) { let a = Math.atan2(z - u.z, x - u.x); if (x === u.x && z === u.z) a = u.face; this.shots.push(Object.assign({ id: this.nid(), k, team: u.team, own: u, x: u.x + Math.cos(a) * .7, z: u.z + Math.sin(a) * .7, a, dx: Math.cos(a), dz: Math.sin(a), go: 0, hits: new Set(), tag: this.tag }, o)); }
  bolt(u, t, k, sp, dmg, on) { this.shots.push({ id: this.nid(), k, team: u.team, own: u, x: u.x + (u.type === 'str' ? 0 : Math.cos(u.face) * .5), z: u.z + (u.type === 'str' ? 0 : Math.sin(u.face) * .5), a: u.face, tg: t, sp, dmg, on, tag: this.tag }); }
  zone(u, k, x, z, r, delay, dur, o) { this.zones.push(Object.assign({ id: this.nid(), k, own: u, team: u.team, x, z, r, t0: this.t, hot: this.t + delay, end: null, stop: this.t + delay + dur, next: this.t + delay, tag: this.tag }, o)); }
  rect(u, x, z, a, L, w, dmg, fn, mt = 0, mf = 1) { this.rectHit = 0; const c = Math.cos(a), s = Math.sin(a); for (const t of this.enemies(u)) { if (t.type === 'str') continue; const dx = t.x - x, dz = t.z - z, f = dx * c + dz * s, q = Math.abs(dz * c - dx * s); if (f > -.3 && f < L + t.r && q < w + t.r * .7) { this.rectHit++; if (dmg) this.dmg(u, t, t.type === 'min' ? dmg * mf : dmg, mt); if (fn && !t.dead) fn(t); } } }
  area(u, x, z, r, dmg, mt, fn) { for (const t of this.enemies(u)) if (t.type !== 'str' && D(t.x - x, t.z - z) < r + t.r * .7) { this.dmg(u, t, dmg, mt); if (fn && !t.dead) fn(t); } }

  dmg(s, t, a, mt, atk) {
    if (t.dead || this.over >= 0) return;
    if (t.type === 'str') {
      if (!this.vuln(t)) return;
      const near = this.units.some(m => m.type === 'min' && m.team !== t.team && !m.dead && D(m.x - t.x, m.z - t.z) < 9);
      if (!near && s.type === 'hero') a *= .35;
    }
    if (t.type === 'str') a *= 1 + Math.max(0, this.t / 60 - 7) * .45;
    if (t.type === 'str' && t.k === 0 && this.t < PLATE_END) a *= .72;
    const ability = !atk && s.type === 'hero' && t.type === 'hero' && !this.noFx;
    if (s.type === 'hero' && t.type === 'hero') { if (s.uq.low && t.hp < .4 * t.maxhp) a *= 1.15; if (ability && s.uq.high && t.hp > .6 * t.maxhp) a *= 1.1; if (mt && t.uq.ward && this.t > (t.wardT || 0)) { t.wardT = this.t + 12; a *= .65; this.fx('puff', t.x, t.z, 1); } }
    let big = 0; const own = s.type === 'pet' ? this.heroes[s.own - 1] : s; let res = mt ? t.mr : t.ar; if (own.type === 'hero' && t.type !== 'str' && res > 0) res = mt ? res * (1 - own.mpen) * (1 - (this.qp || 0)) : Math.max(0, res * (1 - own.pen) - own.penf); a *= 100 / (100 + res);
    if (t.slp > this.t && this.t > t.slpA && (s.type === 'hero' || s.type === 'pet')) { t.slp = 0; t.stunT = Math.min(t.stunT, this.t + .1); a *= 1.25; big = 1; }
    if (t.grd > this.t) { t.soak += a * .3; a *= .7; }
    if (s.c === 9 && s.type === 'hero' && t.type === 'hero' && !atk && this.t > s.moonT) { s.moonT = this.t + 5; for (const h of this.heroes) if (h.team === s.team && !h.dead && D(h.x - s.x, h.z - s.z) < 8) { this.shield(h, val(CH[9].p[2][0], s), 2.5); this.fx('silk', h.x, h.z, 1); } }
    if (s.type === 'hero' && t.type === 'min') a *= 1.05;
    if (t.c === 6 && t.flow >= 100 && s.type === 'hero' && t.type === 'hero') { t.flow = 0; this.shield(t, val(CH[6].p[2][0], t), 1.6); this.fx('gust', t.x, t.z, 1); }
    if (mt && t.msh > 0 && this.t < t.mshT) { const m = Math.min(t.msh, a); t.msh -= m; a -= m; }
    let sh = 0; if (t.sh > 0) { sh = Math.min(t.sh, a); t.sh -= sh; }
    t.hp -= a - sh; t.combat = t.hurtAt = this.t; t.seen = this.t + .8;
    const src = s.type === 'pet' ? this.heroes[s.own - 1] : s;
    if (src.type === 'hero') {
      src.combat = this.t; t.hurtBy[src.id] = this.t;
      if (t.type === 'hero') s.fightT === undefined || (s.fightT = this.t), t.fightT = src.type === 'hero' ? this.t : t.fightT;
      if (s.type === 'hero' && t.type === 'hero') { s.seen = this.t + .8; s.hitHero = this.t; for (const w of this.units) if (!w.dead && w.team === t.team) { if (w.type === 'str' && w.k < 2 && D(s.x - w.x, s.z - w.z) < w.range + s.r) w.aggro = s.id; if (w.type === 'min' && D(s.x - w.x, s.z - w.z) < 7) { if (w.tgt !== s.id) w.wind = 0; w.tgt = s.id; w.call = 1; w.mad = this.t + 2.5; } } }
      if (t.type === 'hero') src.dd += a;
      if (a > 4) this.ev.push([this.evId++, 'd', t.id, Math.round(a), mt | 0, atk === 2 || big ? 1 : 0, this.tick, src.id, this.kind(s, atk)]);
      if (atk && atk < 3 && src.ls && s.type === 'hero') { const h = a * src.ls, over = h - (src.maxhp - src.hp); this.heal(src, h); if (over > 0 && src.uq.over) { src.sh = Math.min(.12 * src.maxhp, src.sh + over); src.shT = Math.max(src.shT, this.t + 6); } }
      if (ability) {
        if (src.uq.echo && this.t > (src.echoT || 0)) { src.echoT = this.t + 5; for (let i = 0; i < 3; i++) src.cd[i] = Math.max(0, src.cd[i] - 1.5); }
        if (src.uq.drain) this.heal(src, a * .12);
        if (src.uq.chill) this.slow(t, .25, 1);
        if (src.c === 12 && this.t > (src.stkT || 0)) { src.stkT = this.t + 1; src.heat++; }
      }
    } else if (t.type === 'hero' && a > 4) this.ev.push([this.evId++, 'd', t.id, Math.round(a), mt | 0, 0, this.tick, 0, this.kind(s, atk)]);
    if (t.type === 'str' && t.k === 0 && this.t < PLATE_END) { const left = Math.max(0, Math.ceil(t.hp / t.maxhp * 5 - .001)); if (t.plates === undefined) t.plates = 5; while (t.plates > left && t.plates > 1) { t.plates--; const foes = this.heroes.filter(h => h.team !== t.team), g = this.duo ? 70 : 110; for (const h of foes) { this.gain(h, g); this.ev.push([this.evId++, 'g', t.id, g, Math.round(t.x * 100), Math.round(t.z * 100), this.tick, h.id]); } this.fx('boom', t.x, t.z, 2); } }
    if (t.type === 'hero' && t.hp > 0 && t.uq.lifeline && t.hp < .35 * t.maxhp && this.t > (t.lifeT || 0)) { t.lifeT = this.t + 40; this.shield(t, .22 * t.maxhp, 4); this.fx('gust', t.x, t.z, 1.6); }
    if (t.hp <= 0) return this.die(t, src);
    if (s.type === 'hero' && s.c === 7 && t.type !== 'str' && !this.proc) { const q = t.res && t.res.t > this.t ? t.res : (t.res = { n: 0, t: 0, lock: 0 }); if (this.t > q.lock) { q.n++; q.t = this.t + 4; if (q.n >= 3) { q.n = 0; q.lock = this.t + 2.5; q.t = this.t + 4; this.proc = 1; this.fx('third', t.x, t.z, 1.2); this.dmg(s, t, val(CH[7].p[2][0], s), 1); this.proc = 0; s.hasteT = this.t + 2; s.hasteA = .3; } } }
  }
  kind(s, atk) { return s.type === 'str' ? this.tag === 'F' ? 'F' : 'T' : s.type === 'min' ? 'M' : s.type === 'pet' ? 'G' : this.noFx ? 'B' : this.proc ? 'P' : atk === 3 ? 'I' : this.tag ?? (atk ? 'A' : 'P'); }
  vuln(t) { if (t.k === 0) return true; const p = this.units.find(u => u.type === 'str' && u.team === t.team && u.k === t.k - 1); return !p || p.dead; }
  die(t, s) {
    t.dead = true; t.hp = 0;
    const foes = this.heroes.filter(h => h.team !== t.team);
    if (t.type === 'min') {
      if (s && s.type === 'hero') { if (s.c === 13 && s.heat < 60) s.heat++; if (this.qk === s) s.heat++; this.gain(s, t.gold); s.cs++; if (this.rule.c && this.sum(s.team, 'cs') >= this.rule.c) this.win(s.team, 'cs', s); this.ev.push([this.evId++, 'g', t.id, t.gold, Math.round(t.x * 100), Math.round(t.z * 100), this.tick, s.id]); }
      const by = foes.filter(h => !h.dead && D(h.x - t.x, h.z - t.z) < 15); for (const h of by) { this.xp(h, [44, 32, 82][t.k] * (by.length > 1 ? .68 : 1)); if (h.c === 4) this.gain(h, 5); }
      this.fx('mdie', t.x, t.z, .6, t.team);
    } else if (t.type === 'hero') {
      const bo = this.bounty(t); t.d++; t.streak = 0; t.respawn = this.t + 6 + t.lvl * 1.7 + Math.min(26, this.t / 40); t.burnT = 0; t.dash = null; t.cast = null; t.emp = 0; t.sh = 0;
      const near = foes.filter(h => t.hurtBy[h.id] > this.t - 10).sort((a, b) => t.hurtBy[b.id] - t.hurtBy[a.id]), k = s && s.type === 'hero' ? s : near[0];
      for (const h of new Set([k, ...near])) if (h && !h.dead) { if (h.c === 3) { h.cd[1] = 0; h.cd[3] *= .5; this.fx('charge', h.x, h.z, 1); } if (h.c === 11) { h.rs = 0; h.cd[3] = 0; this.fx('charge', h.x, h.z, 1); } }
      if (k) { k.k++; k.streak++; this.gain(k, (this.first ? 300 : 400) + bo); t.earn -= bo; this.xp(k, 60 + 22 * t.lvl); this.ev.push([this.evId++, 'kill', k.id, t.id, this.first ? (k.streak > 2 ? k.streak : 0) : 1, bo, this.tick]); this.first = true; for (const h of near) if (h !== k) { h.as_++; this.gain(h, 180 + Math.round(bo * .3)); this.xp(h, 35 + 12 * t.lvl); } if (this.rule.k && this.sum(k.team, 'k') >= this.rule.k) this.win(k.team, this.rule.k > 1 ? 'kills' : 'blood', t); }
      else this.ev.push([this.evId++, 'kill', 0, t.id, 0, 0, this.tick]);
      this.fx('hdie', t.x, t.z, 1.2, t.team);
    } else if (t.type === 'str') {
      this.obs = this.strs(); this.fx('collapse', t.x, t.z, t.r, t.k);
      const w = 1 - t.team; if (t.k === 2) this.win(w, 'nexus', t); else { if (this.rule.t && this.units.filter(u => u.type === 'str' && u.team === t.team && u.dead).length >= this.rule.t) this.win(w, 'tower', t); for (const h of foes) { this.gain(h, this.duo ? 250 : 350); this.xp(h, this.duo ? 110 : 150); } this.ev.push([this.evId++, 'tower', t.team, t.k, 0, 0, this.tick]); }
    } else this.fx('boom', t.x, t.z, .8);
  }
  sum(team, k) { return this.heroes.reduce((a, h) => a + (h.team === team ? h[k] : 0), 0); }
  win(team, why, at) { if (this.over >= 0) return; this.over = team; this.why = [why, Math.round(at.x), Math.round(at.z)]; }
  xp(u, a) { if (u.lvl >= MAXLVL) return; u.xp += a; while (u.lvl < MAXLVL && u.xp >= xpNeed(u.lvl)) { u.xp -= xpNeed(u.lvl); u.lvl++; this.stats(u); this.fx('lvl', u.x, u.z, 1, u.id); } }

  /* ---------- Befehle ---------- */
  cmd(i, c) {
    const u = this.heroes[i]; if (this.over >= 0 || !Array.isArray(c)) return;
    const k = c[1], n = v => Number.isFinite(+v) ? clamp(+v, -120, 120) : 0;
    if (k === 'buy') { const q = c[2] | 0, it = ITEMS[q]; if (cantBuy(u.items, u.gold, u.pots, q)) return; if (it.pot) { u.gold -= it.c; u.pots++; return; } const p = price(u.items, q); u.gold -= p.c; u.items = u.items.filter((_, k) => !p.use.includes(k)); u.items.push(q); this.stats(u); return; }
    if (k === 'pot') { if (!u.dead && u.pots > 0 && this.t > u.potT && u.hp < u.maxhp) { u.pots--; u.potT = this.t + 8; this.fx('heal', u.x, u.z, 1.2); } return; }
    if (k === 'sell') { const it = ITEMS[u.items[c[2]]]; if (it) { u.gold += Math.round(it.c * .6); u.items.splice(c[2], 1); this.stats(u); } return; }
    if (k === 'emo') { if ((u.emoT || 0) < this.t) { u.emoT = this.t + 1.5; this.ev.push([this.evId++, 'emo', u.id, clamp(c[2] | 0, 0, 3), 0, 0, this.tick]); } return; }
    if (u.dead) return;
    if (k === 'dance') { if (this.t >= u.stunT && !u.cast) { u.order = null; u.wind = 0; u.idle = -1; u.buf = null; u.dance = 1; } return; }
    if (k === 'm' || k === 'a' || k === 'A' || k === 's' || k === 'c') u.dance = 0;
    if (k === 'm') { u.order = { k: 'move', x: n(c[2]), z: n(c[3]) }; u.wind = 0; }
    else if (k === 'a') { const t = this.get(c[2]); if (t && t.team !== u.team) { if (!(u.order && u.order.k === 'atk' && u.order.id === t.id)) u.wind = 0; u.order = { k: 'atk', id: t.id }; } }
    else if (k === 'A') { u.order = { k: 'amove', x: n(c[2]), z: n(c[3]) }; }
    else if (k === 's') { u.order = null; u.wind = 0; u.idle = -1; }
    else if (k === 'c') { const q = c[2] | 0, x = n(c[3]), z = n(c[4]); u.buf = null; if (!this.tryCast(u, q, x, z) && q >= 0 && q < 6 && u.cd[q] < .35) u.buf = { q, x, z, t: this.t + .35 }; }   // zu früh gedrückt: gleich noch einmal versuchen
  }
  tryCast(u, s, x, z, tid) {
    if (s < 0 || s > 5) return false; const A = abil(u.c, s);
    if (u.dead || u.cast || u.cd[s] > 0 || u.mp < (A.cost ? A.cost(this, u) : A.mp) || (s === 3 && u.lvl < ULT_LVL)) return false;
    if (s < 4 && this.t < u.silT) return false;
    if (this.t < u.stunT) { if (s < 4) return false; if (s === 4) return false; } if (A.ok && !A.ok(this, u)) return false;
    if ((A.k === 'dash' || A.dash) && this.t < u.rootT) return false;
    if (u.dash && s !== 5) return false;
    let t = null;
    if (A.k === 'target') { t = this.heroes.filter(h => h.team !== u.team && !h.dead && !h.hidden && D(h.x - u.x, h.z - u.z) <= A.r + h.r + .3).sort((a, b) => D(a.x - x, a.z - z) - D(b.x - x, b.z - z))[0]; if (!t) return false; x = t.x; z = t.z; }
    if (A.k === 'air') { t = this.heroes.filter(h => h.team !== u.team && !h.dead && this.t + .05 < h.airT && D(h.x - u.x, h.z - u.z) <= A.r + .6).sort((a, b) => D(a.x - x, a.z - z) - D(b.x - x, b.z - z))[0]; if (!t) return false; x = t.x; z = t.z; }
    if (A.k === 'unit') { t = this.units.filter(h => h.team !== u.team && !h.dead && h.type !== 'str' && !h.hidden && !(u.mark[h.id] > this.t) && D(h.x - u.x, h.z - u.z) <= A.r + h.r && D(h.x - x, h.z - z) < 3).sort((a, b) => D(a.x - x, a.z - z) - D(b.x - x, b.z - z))[0]; if (!t) return false; x = t.x; z = t.z; }
    const d = D(x - u.x, z - u.z);
    if ((A.k === 'circle' || A.k === 'dash') && d > A.r) { x = u.x + (x - u.x) / d * A.r; z = u.z + (z - u.z) / d * A.r; }
    if (A.k !== 'self' && d > .05) u.face = Math.atan2(z - u.z, x - u.x);
    u.mp -= A.cost ? A.cost(this, u) : A.mp; u.cd[s] = A.cd * (s < 4 ? 100 / (100 + u.haste) * (1 - .018 * (u.lvl - 1)) : 1) * (u.c === 12 && s === 0 && this.t < u.qbT ? .5 : 1); u.an = [2 + s, this.tick]; u.wind = 0;
    if (s < 4 && u.invT > this.t && !(u.c === 3 && s === 2)) u.invT = 0;
    this.ev.push([this.evId++, 'c', u.id, s, Math.round(x * 100) || 0, Math.round(z * 100) || 0, this.tick]);
    if (s < 4 && u.uq.spell && this.t > (u.bladeCd || 0)) { u.bladeCd = this.t + 4; u.blade = this.t + 5; }
    if (s < 4 && u.c === 11) { u.msh = Math.max(u.msh || 0, val(CH[11].p[2][0], u)); u.mshT = this.t + 3; }
    if (u.c === 8 && s < 4) { u.heat = u.crT > this.t ? Math.min(3, u.heat + 1) : 1; u.crT = this.t + 5; if (u.heat === 3) this.heal(u, .04 * u.maxhp); }
    if (A.ct) u.cast = { s, x, z, t, at: this.t + A.ct }; else { this.tag = s; A.fire(this, u, x, z, t); this.tag = null; }
    return true;
  }

  /* ---------- Hauptschritt ---------- */
  step() {
    this.tick++; this.t = this.tick * DT; const T = this.t;
    this.ev = this.ev.filter(e => this.tick - e[6] < 24);
    if (this.over >= 0) { this.shots = []; return; }
    if (T >= this.nextWave) { this.nextWave += 24; this.wave++; for (const tm of [0, 1]) { if (this.units.filter(u => u.type === 'min' && u.team === tm && !u.dead).length > 20) continue; for (let i = 0; i < 6; i++) this.addMinion(tm, i < 3 ? 0 : 1, i); if (this.wave % 3 === 0 || T > 420) this.addMinion(tm, 2, 7); } }
    this.units = this.units.filter(u => !u.dead || u.type === 'hero' || u.type === 'str');
    for (const u of this.units) if (!u.dead) { if (u.sh > 0 && T > u.shT) u.sh = 0; if (u.msh > 0 && T > u.mshT) u.msh = 0; if (u.type === 'hero') this.heroPre(u); }
    for (const h of this.heroes) { const b = inBush(h.x, h.z); let hid = T < h.invT; if (!hid && b >= 0 && T > h.seen) hid = !this.units.some(e => e.team !== h.team && !e.dead && e.type !== 'str' && (inBush(e.x, e.z) === b || D(e.x - h.x, e.z - h.z) < 2)); h.hidden = hid; h.bush = b >= 0; }
    // Reihenfolge wechselt, damit kein Team in jedem Schritt zuerst dran ist
    for (const u of this.tick % 2 ? this.units.slice() : this.units.slice().reverse()) { if (u.dead) { u.dance = 0; if (u.type === 'hero' && T > 10) u.gold += PASSIVE * DT; if (u.type === 'hero') for (let i = 0; i < 6; i++) if (u.cd[i] > 0) u.cd[i] = Math.max(0, u.cd[i] - DT); if (u.type === 'hero' && T >= u.respawn) { this.spawn(u); this.fx('spawn', u.x, u.z, 1.4); } continue; } u.type === 'hero' ? this.hero(u) : u.type === 'min' ? this.minion(u) : u.type === 'str' ? this.turret(u) : this.pet(u); }
    // ab Minute 20 bröckeln angreifbare Gebäude, damit jede Partie ein Ende findet
    if (T > 1200 && this.tick % 30 === 0) for (const u of this.strs()) if (this.vuln(u) && this.over < 0) { u.hp -= u.maxhp * .006; if (u.hp <= 0) this.die(u, null); }
    this.separate(); this.moveShots(); this.runZones();
    for (const r of this.relics) if (r.at <= T) for (const h of this.heroes) if (!h.dead && D(h.x - r.x, h.z - r.z) < 1.3 && (h.hp < h.maxhp * .97 || h.mp < h.maxmp * .8)) { r.at = T + 75; this.fx('herb', r.x, r.z, RELR); for (const q of this.heroes) { if (q.dead || q.team !== h.team || D(q.x - r.x, q.z - r.z) > RELR + q.r) continue; const f = q === h ? 1 : .5; this.heal(q, (45 + .08 * h.maxhp) * f); q.mp = Math.min(q.maxmp, q.mp + .15 * q.maxmp * f); this.fx('heal', q.x, q.z, 1.2); } break; }
  }
  heroPre(u) {
    const T = this.t; for (let i = 0; i < 6; i++) if (u.cd[i] > 0) u.cd[i] = Math.max(0, u.cd[i] - DT);
    if (T > 10) u.gold += PASSIVE * DT; if (T > 10 && this.tick % 30 === 0) this.xp(u, 3.5);
    const home = Math.abs(u.x - (u.team ? 1 : -1) * MAP.spawn) < 4;
    u.hp = Math.min(u.maxhp, u.hp + (home && T - u.hurtAt > HOMEW ? u.maxhp * .14 : 1.6 + u.lvl * .35 + u.hpr + (T < u.potT ? 12 + u.lvl : 0)) * DT); u.mp = Math.min(u.maxmp, u.mp + (home ? u.maxmp * .16 : u.mpr) * DT);
    if (!home && Math.abs(u.x - (u.team ? -1 : 1) * MAP.spawn) < 4 && this.tick % 15 === 0) { this.tag = 'F'; this.dmg(this.units.find(s => s.type === 'str' && s.team !== u.team), u, 260, 1); this.tag = null; }
    if (u.burnT > T && this.tick % 15 === 0) { this.noFx = 1; this.dmg(u.burnBy, u, u.burnD / 2 * 1.25, 1); this.noFx = 0; }
    if (u.emp && T > u.empT) u.emp = 0;
    if (u.c === 0 && T - u.combat > 8 && u.sh <= 0) { u.sh = val(CH[0].p[2][0], u); u.shT = 1e9; }
    if (u.c === 0 && u.shT > 1e8 && u.sh > 0 && T - u.combat < .1) u.shT = T + 5;
    if (u.c === 6) { u.flow = Math.min(100, u.flow + Math.min(1, D(u.x - u.lx, u.z - u.lz)) * 2.3); if (T > u.qsT) u.qs = 0; } u.lx = u.x; u.lz = u.z; if (u.c === 7) { u.hist.push([u.x, u.z, u.hp]); if (u.hist.length > 120) u.hist.shift(); }
    if (u.c === 13) { u.ar = u.ar0 + u.heat * .5; u.mr = u.mr0 + u.heat * .5; if (!home && T - u.hurtAt > 7) u.hp = Math.min(u.maxhp, u.hp + u.maxhp * .018 * DT); }
    if (u.c === 8) { if (T > u.crT) u.heat = 0; const q = u.heat * (7 + .8 * u.lvl); u.ar = u.ar0 + q; u.mr = u.mr0 + q; }
    if (u.c === 5) { const on = T - u.fightT < 3.5; u.heat = clamp(u.heat + (on ? 1.43 : -2.5) * DT, 0, 8); const q = Math.floor(u.heat + .001); u.ad = u.ad0 * (1 + .03 * q); u.ar = u.ar0 + q * (2 + .25 * u.lvl); }
    u.as = u.as0 * (T < u.asT ? 1 + u.asA : 1); u.ms = u.ms0 * (T < u.hasteT ? 1 + u.hasteA : 1) * (T < u.slowT ? 1 - u.slowA : 1);
    if (u.uq.run && T - u.combat > 6) u.ms += .45;
  }
  runDash(u) { const d = u.dash; if (!d) return false; this.tag = d.tag; if (d.tick) d.tick(); const dx = d.x - u.x, dz = d.z - u.z, l = D(dx, dz), s = d.sp * DT; if (l <= s) { u.x = d.x; u.z = d.z; u.dash = null; if (d.cb) d.cb(); } else { u.x += dx / l * s; u.z += dz / l * s; if (!d.un || d.un === 2) u.face = Math.atan2(dz, dx); } this.tag = null; return true; }
  bound(u) { push(u, this.obs); }
  canT(u, t) { return t && !t.dead && t.team !== u.team && !(t.type === 'hero' && t.hidden) && !(t.type === 'str' && !this.vuln(t)); }
  hero(u) {
    const T = this.t; if (u.buf) { const b = u.buf; if (T > b.t || this.tryCast(u, b.q, b.x, b.z)) u.buf = null; } if (u.atkCd > 0) u.atkCd -= DT; u.moving = false;
    if (this.runDash(u)) return;
    if (T < u.stunT) return;
    if (u.cast) { if (T >= u.cast.at) { const c = u.cast; u.cast = null; this.tag = c.s; abil(u.c, c.s).fire(this, u, c.x, c.z, c.t); this.tag = null; } return; }
    let o = u.order, tgt = null; u.tg = 0;
    if (!o) u.wind = 0;                                 // ohne Befehl wird nicht angegriffen
    else { u.idle = 0;
      if (o.k === 'atk') { tgt = this.get(o.id); if (!this.canT(u, tgt)) { u.order = null; tgt = null; } }
      else if (o.k === 'amove') { tgt = u.auto && this.canT(u, this.get(u.auto)) && this.inR(u, this.get(u.auto)) ? this.get(u.auto) : this.near(u, Math.max(u.range + .6, 4)); u.auto = tgt ? tgt.id : 0; if (!tgt) { if (T >= u.rootT) { u.moving = true; if (stepTo(u, o.x, o.z, u.ms * DT, this.obs)) u.order = null; } return; } }
      else { if (T >= u.rootT) { u.moving = true; if (stepTo(u, o.x, o.z, u.ms * DT, this.obs)) { u.order = null; u.moving = false; } } return; } }
    if (tgt) { u.tg = tgt.id; this.attack(u, tgt, u.ms); }
  }
  inR(u, t) { return D(t.x - u.x, t.z - u.z) - t.r - u.r <= u.range; }
  near(u, r, f) { let b = null, bd = 1e9; for (const t of this.units) if (this.canT(u, t) && (!f || f(t))) { const d = D(t.x - u.x, t.z - u.z) - t.r - u.r; if (d <= r && d < bd) b = t, bd = d; } return b; }
  attack(u, t, ms) {
    if (u.emp === 4 && t.type !== 'str' && !this.inR(u, t) && this.t >= u.rootT && D(t.x - u.x, t.z - u.z) < 6.5) { const a = Math.atan2(u.z - t.z, u.x - t.x), q = t.r + u.r + .3; this.fx('blink2', u.x, u.z, 1); u.x = t.x + Math.cos(a) * q; u.z = t.z + Math.sin(a) * q; this.bound(u); u.tele = this.tick; u.atkCd = 0; u.wind = 0; }
    if (u.wind) { if (!this.inR(u, t) && D(t.x - u.x, t.z - u.z) - t.r - u.r > u.range + 1.2) { u.wind = 0; return; } u.face = Math.atan2(t.z - u.z, t.x - u.x); if (this.t >= u.wind) { u.wind = 0; this.strike(u, t); } return; }
    if (this.inR(u, t)) { u.face = Math.atan2(t.z - u.z, t.x - u.x); if (u.atkCd <= 0) { const as = u.as || u.as0; u.atkCd = 1 / as; u.wind = this.t + .22 / as; if (u.type === 'hero') { u.an = [1, this.tick]; } else u.anT = this.tick; } }
    else if (this.t >= u.rootT) { u.moving = true; const px = u.x, pz = u.z; stepTo(u, t.x, t.z, ms * DT, u.type === 'min' ? this.around(u, t) : this.obs.filter(o => o !== t)); if (u.type === 'min') limit(u, px, pz, ms * DT); }
  }
  strike(u, t) {
    let a = u.ad, crit = 1;
    if (u.type === 'hero') {
      if (u.invT > this.t) u.invT = 0;
      if (t.type === 'str') a += .45 * u.ap; else a += .12 * u.ap;
      if (u.c === 1 && ++u.hits % 4 === 0) a *= 1.6, crit = 2;
      if (u.c === 3 && t.type === 'hero') { if (Math.cos(t.face - Math.atan2(t.z - u.z, t.x - u.x)) > .35) a *= 1.2, crit = 2; if (t.hp < .4 * t.maxhp) a *= 1.25, crit = 2; }
      let sl = 0, sil = 0; if (u.emp && t.type !== 'str') { crit = 2; this.tag = u.empS; if (u.emp === 5) { this.fx('third', t.x, t.z, 1); this.dmg(u, t, X(CH[11].a[1], u, 0), 1); u.mp = Math.min(u.maxmp, u.mp + 45); if (t.type === 'hero') u.cd[3] = Math.max(0, u.cd[3] - 1.5); } else if (u.emp === 7) { this.fx('fire2', t.x, t.z, 1); this.dmg(u, t, val(CH[14].p[2][0], u), 1); } else if (u.emp === 6) { a += X(CH[13].a[0], u, 0) + u.soak; u.soak = 0; sil = 1; this.fx('slam', t.x, t.z, 1.4); } else if (u.emp === 1) { a += X(CH[1].a[2], u, 0); sl = 1; } else if (u.emp === 3) { const sp = X(CH[5].a[0], u, 0); a += sp; this.fx('slam', t.x, t.z, 2.3); for (const e of this.enemies(u)) if (e !== t && e.type !== 'str' && D(e.x - t.x, e.z - t.z) < 2.3 + e.r * .7) this.dmg(u, e, sp + .3 * u.ad, 0); if (t.type === 'hero') this.heal(u, .008 * Math.floor(u.heat + .001) * u.maxhp); } else if (u.emp === 4) { this.fx('third', t.x, t.z, 1); this.dmg(u, t, X(CH[7].a[2], u, 0), 1); } else a += X(CH[3].a[2], u, 0); u.emp = 0; if (t.dead) return; }
      const q = u.uq, T = this.t, unit = t.type !== 'str'; let slowIt = 0, extra = 0;
      if (unit) {
        u.atkN = (u.atkN || 0) + 1;
        if (q.glut && u.atkN % 3 === 0) a += 30 + .25 * u.ad, crit = 2;
        if (q.double && u.atkN % 3 === 1) extra = .6 * u.ad;
        if (q.giant && t.maxhp > u.maxhp) a *= 1.12;
        if (q.spell && u.blade > T) { a += .6 * u.ad; u.blade = 0; crit = 2; }
        if (q.ambush && t.type === 'hero' && T - (u.hitHero ?? -99) > 5) { a += 45 + .25 * u.ad; slowIt = .35; crit = 2; }
        if (q.swift && (u.hasteT < T || u.hasteA <= .16)) { u.hasteT = T + 1.5; u.hasteA = .16; }
      }
      const land = () => {
        if (u.c === 10) this.quill(t); this.dmg(u, t, a, 0, crit); if (sl) this.slow(t, .35, 1.5); if (slowIt) this.slow(t, slowIt, 1); if (sil) this.silence(t, .9);
        if (extra && !t.dead) { this.tag = null; this.dmg(u, t, extra, 0, 1); }
        if (q.cleave && unit) { const sp = u.ad * (CH[u.c].melee ? .45 : .25); this.fx('hit', t.x, t.z, .9, u.id); for (const e of this.enemies(u)) if (e !== t && e.type !== 'str' && D(e.x - t.x, e.z - t.z) < 2.2 + e.r * .7) this.dmg(u, e, sp, 0, 3); }
      };
      if (CH[u.c].melee) { this.fx('hit', t.x, t.z, .5, u.id); land(); }
      else this.bolt(u, t, CH[u.c].proj, u.c === 1 ? 19 : 14, a, land);
      this.tag = null; if (u.onhit && t.type !== 'str') this.dmg(u, t, (14 + .14 * u.ap) * u.onhit, 1, 3);
      if (t.thorn && !t.dead) this.dmg(t, u, (10 + .12 * t.ar) * t.thorn, 1, 3);
    } else if (u.type === 'min') { if (t.type === 'hero') a *= .75; if (t.type === 'str') a *= u.k === 2 ? 1.7 : 1.1; if (u.k === 0) this.dmg(u, t, a, 0); else this.bolt(u, t, u.k === 2 ? 1 : 0, 10, a); }
    else if (u.type === 'pet') this.bolt(u, t, 14, 14, a);
  }
  /* Reihenfolge wie in League: Hilferuf (Champion verletzt Champion), dann Minions, dann Türme, zuletzt Champions.
     Ein gewähltes Minion bleibt Ziel, bis es fällt, außer der Weg dorthin ist versperrt. */
  minion(u) {
    const T = this.t; if (u.atkCd > 0) u.atkCd -= DT; u.moving = false;
    if (this.runDash(u) || T < u.stunT) return;
    const ms = u.ms0 * (T < u.slowT ? 1 - u.slowA : 1);
    let t = u.tgt ? this.get(u.tgt) : null; if (t && (!this.canT(u, t) || D(t.x - u.x, t.z - u.z) > (t.type === 'hero' ? 7.5 : 9) || (t.type === 'hero' && u.call && T > u.mad))) { t = null; u.tgt = u.call = 0; }
    if (--u.think <= 0 || !t) {
      u.think = 8; const hold = t && (u.call || u.wind || ((t.type === 'min' || t.type === 'pet') && u.stuck < 24));
      if (!hold) {
        let b = null, bs = 1e9; for (const m of this.units) { if (m.team === u.team || m.dead || (m.type !== 'min' && m.type !== 'pet')) continue; const d = D(m.x - u.x, m.z - u.z) - m.r; if (d > 8) continue; let q = d + (m === t && u.stuck >= 24 ? 5 : 0); for (const f of this.units) if (f.tgt === m.id && f !== u && f.type === 'min') q += u.k === 0 ? .7 : .2; if (q < bs) bs = q, b = m; }
        const n = b || this.near(u, u.range + 1.8, x => x.type === 'str') || this.near(u, 4.5, x => x.type === 'hero'); if (n !== t) { u.wind = 0; u.stuck = 0; } t = n; u.tgt = t ? t.id : 0; u.call = 0;
      }
    }
    if (t) { this.attack(u, t, ms); u.stuck = u.wind || this.inR(u, t) ? 0 : u.stuck + 1; return; }
    if (T < u.rootT) return; const s = u.team ? -1 : 1; let gx = u.x + s * 4, gz = u.off;
    if (u.x * s > MAP.nexus - 8) { gx = s * MAP.nexus; gz = 0; } u.moving = true; const px = u.x, pz = u.z; stepTo(u, gx, gz, ms * DT, this.around(u)); limit(u, px, pz, ms * DT);
  }
  turret(u) {
    if (u.k === 2) { return; } if (u.atkCd > 0) u.atkCd -= DT;
    let t = null; if (u.aggro) { t = this.get(u.aggro); if (!this.canT(u, t) || !this.inR(u, t)) { t = null; u.aggro = 0; } }
    if (!t && u.tgt) { t = this.get(u.tgt); if (!this.canT(u, t) || !this.inR(u, t)) t = null; }
    if (!t) t = this.near(u, u.range, x => x.type === 'min' || x.type === 'pet') || this.near(u, u.range, x => x.type === 'hero');
    if (!t) { u.tgt = 0; u.ramp = 0; return; } if (t.id !== u.tgt) { u.tgt = t.id; u.ramp = 0; u.atkCd = Math.max(u.atkCd, .35); }
    if (u.atkCd <= 0) { u.atkCd = 1.15; const a = t.type === 'min' ? t.maxhp * [.45, .7, .16][t.k] * (1 + (t.ar || 0) / 100) : (u.ad + 9 * this.t / 60) * (1 + .4 * u.ramp); if (t.type === 'hero') u.ramp = Math.min(8, u.ramp + 1); this.bolt(u, t, 2, 15, a); this.fx('tshot', u.x, u.z, 1, u.team); }
  }
  pet(u) { if (this.t > u.end) return this.die(u); if (u.atkCd > 0) u.atkCd -= DT; if (this.t < u.stunT) return; const O = this.heroes[u.own - 1]; u.as = u.as0 * (this.t < (u.asT || 0) ? 1.6 : 1); let t = this.near(u, this.t - (O.hitHero ?? -99) < 4 ? u.range : 3, x => x.type === 'hero'); if (!t) t = u.tgt && this.canT(u, this.get(u.tgt)) && this.get(u.tgt).type !== 'hero' && this.inR(u, this.get(u.tgt)) ? this.get(u.tgt) : this.near(u, u.range, x => x.type !== 'hero'); u.tgt = t ? t.id : 0; if (t && this.inR(u, t)) this.attack(u, t, 0); else u.wind = 0; }
  /* Minions sind feste Körper: Wer angreift, steht; wer läuft, weicht aus. */
  separate() {
    const M = this.units.filter(u => u.type === 'min' && !u.dead);
    const P = M.map(m => [m.x, m.z]);
    for (let n = 0; n < 4; n++) {
      for (let i = 0; i < M.length; i++) { const a = M[i]; for (let j = i + 1; j < M.length; j++) { const b = M[j], R = a.r + b.r; let dx = b.x - a.x, dz = b.z - a.z; if (Math.abs(dx) >= R || Math.abs(dz) >= R) continue; let d = D(dx, dz); if (d >= R) continue; if (d < .01) { dx = .006 * (a.id % 2 ? 1 : -1); dz = .008; d = .01; } const wa = a.moving || a.dash ? 1 : .12, wb = b.moving || b.dash ? 1 : .12, q = (R - d) / (wa + wb) / d; a.x -= dx * q * wa; a.z -= dz * q * wa; b.x += dx * q * wb; b.z += dz * q * wb; } }
      for (const a of M) push(a, this.obs);
    }
    M.forEach((m, i) => limit(m, P[i][0], P[i][1], .3));
  }
  /* Hindernisse für einen laufenden Minion: Gebäude und andere Minions vor ihm */
  around(u, t) { const o = this.obs.filter(q => q !== t && Math.abs(q.x - u.x) < 5); for (const m of this.units) if (m.type === 'min' && m !== u && m !== t && !m.dead && !(m.moving && m.team === u.team) && Math.abs(m.x - u.x) < 2.6 && Math.abs(m.z - u.z) < 2.6) o.push(m); return o; }
  /* Böenwall: kreuzt das Geschoss die Wand? */
  blocked(s, ox, oz) { if (s.k === 2) return false; for (const w of this.zones) { if (!w.wall || w.team === s.team) continue; const c = Math.cos(w.a), n = Math.sin(w.a), f = (x, z) => (x - w.x) * c + (z - w.z) * n, a = f(ox, oz), b = f(s.x, s.z); if ((a > 0) === (b > 0) && Math.min(Math.abs(a), Math.abs(b)) > .25) continue; if (Math.abs((s.z - w.z) * c - (s.x - w.x) * n) < w.wall + .2) { this.fx('puff', s.x, s.z, .7); return true; } } return false; }
  moveShots() {
    for (const s of this.shots) {
      this.tag = s.tag;
      if (s.back) { const dx = s.own.x - s.x, dz = s.own.z - s.z, d = D(dx, dz); if (d < .9 || s.own.dead) { s.done = 1; continue; } s.dx = dx / d; s.dz = dz / d; s.a = Math.atan2(dz, dx); }
      const px_ = s.x, pz_ = s.z;
      if (s.tg) { const t = s.tg; if (t.dead) { s.done = 1; continue; } const dx = t.x - s.x, dz = t.z - s.z, d = D(dx, dz), m = s.sp * DT; s.a = Math.atan2(dz, dx); if (d <= m + t.r * .5) { s.done = 1; this.fx('bhit', t.x, t.z, .4, s.k); if (s.on) s.on(); else this.dmg(s.own, t, s.dmg, 0); } else { s.x += dx / d * m; s.z += dz / d * m; if (this.blocked(s, px_, pz_)) s.done = 1; } continue; }
      const ox = s.x, oz = s.z, m = s.sp * DT; s.x += s.dx * m; s.z += s.dz * m; s.go += m; if (this.blocked(s, px_, pz_)) { s.done = 1; continue; }
      let best = null, bd = 1e9;
      for (const t of this.units) { if (t.dead || t.team === s.team || t.type === 'str' || (s.heroOnly && t.type !== 'hero') || s.hits.has(t.id)) continue; if (segD(t.x, t.z, ox, oz, s.x, s.z) < s.w + t.r) { this.qk = s.q ? s.own : null; this.qp = s.qp || 0; if (s.pierce) { s.hits.add(t.id); this.dmg(s.own, t, s.dmg * Math.max(.5, 1 - .15 * (s.hits.size - 1)), s.mt); this.fx('bhit', t.x, t.z, .5, s.k); if (s.hit && !t.dead) s.hit(t); } else { const d = D(t.x - ox, t.z - oz); if (d < bd) best = t, bd = d; } } }
      this.qk = s.q ? s.own : null; this.qp = s.qp || 0;
      if (best) { s.done = 1; if (s.boom) { this.fx(s.bfx, best.x, best.z, s.boom); this.area(s.own, best.x, best.z, s.boom, s.dmg, s.mt, s.hit); } else { this.fx('bhit', best.x, best.z, .8, s.k); this.dmg(s.own, best, s.dmg, s.mt); if (s.hit && !best.dead) s.hit(best); } }
      this.qk = null; this.qp = 0;
      if (s.go > s.range || Math.abs(s.x) > 58) { if (s.ret && !s.back) { s.back = 1; s.hit = s.hitB || s.hit; s.go = -80; s.dmg = s.ret; s.sp = s.retSp || 16; s.hits = new Set(); } else s.done = 1; }
    }
    this.tag = null; this.shots = this.shots.filter(s => !s.done);
  }
  runZones() { const T = this.t, zs = this.zones; for (const z of zs) { this.tag = z.tag; if (z.fol) { z.x = z.own.x; z.z = z.own.z; if (z.own.dead) { z.stop = z.hot = 0; continue; } } if (z.wall) { z.x += Math.cos(z.a) * .5 * DT; z.z += Math.sin(z.a) * .5 * DT; } if (T < z.hot) { if (z.soak && this.tick % 6 === 0) z.soak(); continue; } if (z.on && T >= z.next) { z.next += z.tick; z.on(); } if (z.pop) continue; if (z.end && !z.fired) { z.fired = 1; z.end(z); } } this.tag = null; this.zones = this.zones.filter(z => T < z.stop || T < z.hot); }

  /* ---------- Zustand verpacken (muss für das Netz unter 4 KB bleiben) ---------- */
  snap() {
    const T = this.t, r1 = v => Math.round(v), r2 = v => Math.round(v * 100), left = v => Math.max(0, Math.round((v - T) * 10));
    const H = this.heroes.map(u => [r2(u.x), r2(u.z), r2(u.face), r1(u.hp), r1(u.maxhp), r1(u.sh + (u.msh || 0)), r1(u.mp), r1(u.maxmp), u.lvl, u.lvl >= MAXLVL ? 100 : r1(u.xp / xpNeed(u.lvl) * 100), Math.floor(u.gold), u.k, u.d, u.cs,
      (u.dead ? 1 : 0) | (T < u.stunT ? 2 : 0) | (T < u.rootT ? 4 : 0) | (T < u.slowT ? 8 : 0) | (T < u.invT ? 16 : 0) | (u.bush ? 32 : 0) | (u.cast ? 64 : 0) | (T < u.airT ? 128 : 0) | (T < u.wT ? 256 : 0) | (u.emp ? 512 : 0) | (u.moving ? 1024 : 0) | (T < u.burnT ? 2048 : 0) | (u.hidden ? 4096 : 0) | (u.dash ? 8192 : 0) | (T < u.slp ? 16384 : 0) | (T < u.silT ? 32768 : 0) | (T < u.spinT ? 65536 : 0) | (u.dance && !u.moving && !u.cast && T >= u.stunT ? 131072 : 0),
      u.an[0], u.an[1], u.cd.map(c => Math.ceil(c * 10)), left(u.respawn), u.items, u.ack, r2(u.ms || 4), u.tele, [r1(u.ad), r1(u.ap), r1(u.ar), r1(u.mr), r2(u.as || .6), Math.round(u.range * 10), u.haste, r2(u.pen), r2(u.mpen), u.penf, r2(u.ls)], u.wind ? 1 : 0, [u.tg, left(u.invT), u.c === 6 ? u.qs : Math.floor(u.heat + .001), u.as_, r1(u.dd), u.pots, left(u.potT), u.hist[0] ? r2(u.hist[0][0]) : 0, u.hist[0] ? r2(u.hist[0][1]) : 0, u.c === 6 ? r1(u.flow) : 0, this.bounty(u), u.quT > T ? u.qu : 0, Math.abs(u.x - (u.team ? 1 : -1) * MAP.spawn) < 4 && u.hp < u.maxhp ? left(u.hurtAt + HOMEW) : 0, u.dead ? [] : this.units.filter(m => m.type === 'min' && !m.dead && m.team !== u.team && Math.abs(m.x - u.x) < 14 && m.hp <= u.ad * 1.05 * 100 / (100 + Math.max(0, m.ar * (1 - (u.pen || 0)) - (u.penf || 0)))).map(m => m.id % 8100)], [u.airT, u.slp, u.stunT, u.rootT, u.silT, u.slowT].map(v => u.dead ? 0 : left(v || 0))]);
    let m = '', p = ''; for (const u of this.units) if (!u.dead && (u.type === 'min' || u.type === 'pet')) m += e2(u.id % 8100) + e1((u.type === 'pet' ? 3 : u.k) * 2 + u.team) + e2(px(u.x)) + e2(pz(u.z)) + e1(clamp(Math.ceil(u.hp / u.maxhp * 89), 0, 89)) + e1(pa(u.face)) + e1((u.moving ? 1 : 0) + (T < u.stunT ? 2 : 0) + (this.tick - (u.anT || -99) < 8 ? 4 : 0) + (T < u.airT ? 8 : 0) + (T < u.rootT ? 16 : 0));
    for (const s of this.shots.slice(-60)) p += e2(s.id % 8100) + e1(s.k * 2 + s.team) + e2(px(s.x)) + e2(pz(s.z)) + e1(pa(s.a));
    const z = this.zones.map(z => [z.id % 8100, z.k * 2 + z.team, r2(z.x), r2(z.z), r2(z.r), Math.round(z.t0 * TPS), Math.round(z.hot * TPS), Math.round(z.stop * TPS), z.a ? r2(z.a) : 0, z.len ? r2(z.len) : 0, z.own.id]);
    const str = this.units.filter(u => u.type === 'str').sort((a, b) => a.id - b.id);
    return { t: this.tick, o: this.over, y: this.why, H, m, p, z, s: str.map(u => r1(u.hp)), sm: str.map(u => r1(u.maxhp)), tg: str.map(u => u.tgt || 0), rp: str.map(u => u.ramp || 0), R: this.relics.map(r => r.at <= T ? 1 : 0), w: left(this.nextWave), e: this.ev.slice(-40).map(e => e.slice()) };
  }
}
const AB = (() => { let s = ''; for (let i = 35; s.length < 90; i++) if (i !== 92) s += String.fromCharCode(i); return s; })();
const IX = {}; for (let i = 0; i < 90; i++) IX[AB[i]] = i;
const e1 = v => AB[clamp(v | 0, 0, 89)], e2 = v => AB[Math.floor(v / 90)] + AB[v % 90];
const px = v => clamp(Math.round((v + 60) / 120 * 8099), 0, 8099), pz = v => clamp(Math.round((v + 15) / 30 * 8099), 0, 8099), pa = a => { const f = ((a / 6.2831853) % 1 + 1) % 1; return Math.floor(f * 90) % 90; };
const d2 = (s, i) => IX[s[i]] * 90 + IX[s[i + 1]];
function unpack(S) {
  const M = [], P = []; for (let i = 0; i + 10 <= S.m.length; i += 10) { const k = IX[S.m[i + 2]]; M.push({ id: d2(S.m, i), k: k >> 1, team: k & 1, x: d2(S.m, i + 3) / 8099 * 120 - 60, z: d2(S.m, i + 5) / 8099 * 30 - 15, hp: IX[S.m[i + 7]] / 89, a: IX[S.m[i + 8]] / 90 * 6.2831853, f: IX[S.m[i + 9]] }); }
  for (let i = 0; i + 8 <= S.p.length; i += 8) { const k = IX[S.p[i + 2]]; P.push({ id: d2(S.p, i), k: k >> 1, team: k & 1, x: d2(S.p, i + 3) / 8099 * 120 - 60, z: d2(S.p, i + 5) / 8099 * 30 - 15, a: IX[S.p[i + 7]] / 90 * 6.2831853 }); }
  S.M = M; S.P = P;
  S.U = S.H.map((h, i) => ({ cc: h[26] || [], id: i + 1, x: h[0] / 100, z: h[1] / 100, a: h[2] / 100, hp: h[3], maxhp: h[4], sh: h[5], mp: h[6], maxmp: h[7], lvl: h[8], xp: h[9], gold: h[10], k: h[11], d: h[12], cs: h[13], f: h[14], an: h[15], anT: h[16], cd: h[17], resp: h[18] / 10, items: h[19], ack: h[20], ms: h[21] / 100, tele: h[22], st: h[23], wind: h[24], tg: h[25][0], inv: h[25][1] / 10, heat: h[25][2], as: h[25][3], dd: h[25][4], pots: h[25][5], pot: h[25][6] / 10, gx: h[25][7] / 100, gz: h[25][8] / 100, flow: h[25][9], bo: h[25][10], qu: h[25][11], hw: h[25][12] / 10, lh: h[25][13], team: i < S.H.length / 2 ? 0 : 1 }));
  return S;
}

/* ---------- Bot ---------- */
class Bot {
  constructor(g, i, lvl) { this.g = g; this.i = i; this.lv = lvl; this.n = 0; this.strafe = 1; this.react = [.75, .35, .12][lvl]; this.err = [2.1, 1, .35][lvl]; this.next = 0; this.dodged = new Set(); }
  /* erst Startgegenstand und Trank, dann fertige Gegenstände der Reihe nach über ihre Teile */
  shop(u) {
    const C = CH[u.c], ok = i => !cantBuy(u.items, u.gold, u.pots, i); if (!u.items.length && this.g.t < 20) { this.c('buy', C.start); this.c('buy', POT); return; }
    const own = u.items.slice(); for (const w of C.build) { const q = own.indexOf(w); if (q >= 0) { own.splice(q, 1); continue; } if (ok(w)) return this.c('buy', w); const st = u.items.findIndex(i => ITEMS[i].t === 0); if (u.items.length > 5 && st >= 0) return this.c('sell', st); for (const f of ITEMS[w].from || []) if (u.items.filter(i => i === f).length < ITEMS[w].from.filter(i => i === f).length && ok(f)) return this.c('buy', f); return; }
  }
  c(...a) { this.g.cmd(this.i, [0, ...a]); }
  step() {
    const g = this.g, u = g.heroes[this.i], T = g.t, foes = g.heroes.filter(h => h.team !== u.team), sc = h => (h.dead || h.hidden ? 1e3 : 0) + D(h.x - u.x, h.z - u.z) + 5 * h.hp / h.maxhp, e = foes.reduce((a, h) => sc(h) < sc(a) ? h : a), s = u.team ? -1 : 1; this.n++;
    if (this.n % 30 === 0) this.shop(u); if (u.pots && u.hp < u.maxhp * .55 && !u.dead && g.t > u.potT) this.c('pot');
    if (u.dead) return;
    if (u.c === 6 && u.cd[1] <= 0 && this.lv > 0) for (const p of g.shots) if (p.team !== u.team && p.k > 2 && D(p.x - u.x, p.z - u.z) < 5 && (p.tg === u || (!p.tg && (u.x - p.x) * p.dx + (u.z - p.z) * p.dz > 0))) { if (g.rnd() < .06 * this.lv) this.c('c', 1, p.x, p.z); break; }
    // Geschossen ausweichen
    if (this.lv > 0) for (const p of g.shots) if (!p.tg && p.team !== u.team && !this.dodged.has(p.id)) { const al = (u.x - p.x) * p.dx + (u.z - p.z) * p.dz, pe = (u.x - p.x) * p.dz - (u.z - p.z) * p.dx; if (al > 0 && al < 7 && Math.abs(pe) < p.w + u.r + .3) { this.dodged.add(p.id); if (g.rnd() < [0, .4, .8][this.lv]) { const q = pe >= 0 ? 1 : -1; this.c('m', u.x + p.dz * q * 2, u.z - p.dx * q * 2); this.hold = T + .3; return; } } }
    if (this.lv > 0) for (const z of g.zones) if (z.team !== u.team && !this.dodged.has(z.id) && D(z.x - u.x, z.z - u.z) < z.r + .4 && T - z.t0 > this.react) { this.dodged.add(z.id); const a = Math.atan2(u.z - z.z, u.x - z.x); this.c('m', z.x + Math.cos(a) * (z.r + 1.2), z.z + Math.sin(a) * (z.r + 1.2)); this.hold = T + .35; return; }
    if (this.hold > T || this.n % 5) return;
    const hp = u.hp / u.maxhp, ehp = e.hp / e.maxhp, vis = !e.dead && !e.hidden, d = vis ? D(e.x - u.x, e.z - u.z) : 99, can = i => u.cd[i] <= 0 && u.mp >= abil(u.c, i).mp && (i !== 3 || u.lvl >= ULT_LVL), rg = CH[u.c].melee;
    const al = g.units.filter(m => m.type === 'min' && m.team === u.team && !m.dead), en = g.units.filter(m => (m.type === 'min' || m.type === 'pet') && m.team !== u.team && !m.dead);
    const front = al.length ? al.reduce((a, m) => Math.max(a, m.x * s), -99) : -99, tw = g.obs.filter(o => o.team !== u.team && o.k < 2).sort((a, b) => a.x * s - b.x * s)[0];
    const tank = tw && al.filter(m => D(m.x - tw.x, m.z - tw.z) < tw.range + 1).length, safeX = tw && tank < 2 ? tw.x * s - tw.range - 1.6 : 99;
    const underT = tw && D(u.x - tw.x, u.z - tw.z) < tw.range + 1;
    const home = -MAP.t2 + 1; const go = (x, z) => this.c('m', clamp(x * s, -48, 60) * s, clamp(z, -6, 6));
    const cnt = t => g.heroes.filter(h => h.team === t && !h.dead && D(h.x - e.x, h.z - e.z) < 10).length, strong = (hp + .12 * (u.lvl - e.lvl)) - ehp + (g.duo && vis ? .3 * (cnt(u.team) - cnt(e.team)) : 0), kill = vis && ehp < .28 && hp > .25, fight = vis && (kill || strong > -.12) && hp > .24;
    if (hp < .3 && can(5) && d < 9) this.c('c', 5, u.x, u.z);
    if (hp < .22 && d < 5 && can(4) && T > (this.fl || 0)) { this.fl = T + 5; this.c('c', 4, u.x - s * 5, u.z); }
    if (underT && (tank < 2 || tw.aggro === u.id || tw.tgt === u.id) && !(kill && ehp < .15 && hp > .5)) return go((tw.x * s - tw.range - 3) * s, u.z);
    if (this.lv === 0 && T < this.next) return;
    // Fähigkeiten
    if (vis && T >= this.next && !(underT && tank < 2)) {
      const mana = u.mp / u.maxmp > (this.lv ? .3 : .5) || kill || fight;
      for (const i of [3, 0, 2, 1]) { if (!can(i)) continue; const A = abil(u.c, i), aim = this.aim(u, e, A);
        const x = aim.x, z = aim.z, blocked = A.k === 'line' && !A.pc && en.some(m => segD(m.x, m.z, u.x, u.z, x, z) < m.r + A.w);
        let ok = false;
        if (A.ai === 'poke') ok = mana && d < A.r * .95 && !blocked; else if (A.ai === 'cc') ok = mana && fight && d < A.r * .9 && !blocked; else if (A.ai === 'hook') ok = fight && d < A.r * .9 && d > 2 && !blocked;
        else if (A.ai === 'near') ok = d < A.w * .9; else if (A.ai === 'reset') ok = u.atkCd > .3 && !u.wind && !u.emp && d < u.range + 1.6 && T - (u.hitHero || -9) < .6; else if (A.ai === 'hop') { if (fight && d > 1.6 && d < 8 && x * s < safeX) { const w = [e, ...en].filter(m => !(u.mark[m.id] > T) && D(m.x - u.x, m.z - u.z) < A.r && D(m.x - e.x, m.z - e.z) < d)[0]; if (w) { this.c('c', i, w.x, w.z); this.next = T + .35; return; } } } else if (A.ai === 'air') ok = e.airT > T + .1 && d < A.r; else if (A.ai === 'rewind') ok = (hp < .32 && d < 7) || (u.hist[0] && D(u.hist[0][0] - e.x, u.hist[0][1] - e.z) < 3 && ehp < .35); else if (A.ai === 'aura') ok = fight && d < 3.6; else if (A.ai === 'grab') ok = fight && d < 3.5; else if (A.ai === 'recoil') ok = d < 3.2 && (hp < ehp + .15 || kill); else if (A.ai === 'pull') ok = e.quT > T && (e.qu > 3 || kill && e.qu > 0 || e.qu > 1 && e.quT - T < 1.2) && d < 9.5; else if (A.ai === 'near2') ok = d < 5 && (ehp < .7 || fight && strong > .05); else if (A.ai === 'shield') ok = d < (A.br || 4) && (fight || hp < .5); else if (A.ai === 'buff') ok = d < u.range + 1 && fight; else if (A.ai === 'pet') ok = mana && d < 9;
        else if (A.ai === 'gap') ok = fight && d < 6 && d > 1.8 && (x * s < safeX); else if (A.ai === 'gapbuff') ok = fight && d < 7 && d > 2; else if (A.ai === 'escape') { if (d < 3.2 && hp < ehp + .1) { this.c('c', i, u.x - s * 4, u.z + this.strafe * 2); this.next = T + .4; return; } }
        else if (A.ai === 'exec') ok = d < A.r && ehp < .45 && e.x * s < safeX + 2; else if (A.ai === 'ult') ok = (A.r > 50 ? d < 16 : d < A.r * .9) && (ehp < .65 || fight && strong > .05) && e.x * s < safeX + 4;
        if (ok) { if (A.ai === 'pet') this.c('c', i, u.x + s * 2, u.z + this.strafe); else if (A.ai === 'shield') this.c('c', i, u.x, u.z); else this.c('c', i, x, z); this.next = T + this.react + .25; return; } }
    }
    if (!vis || d > 9) { // Welle räumen
      if (en.length > 3 && T >= this.next && u.mp / u.maxmp > .6) for (const i of [0, 2, 1]) { const A = abil(u.c, i); if (!can(i) || !['poke', 'near'].includes(A.ai)) continue; const m = en.find(m => D(m.x - u.x, m.z - u.z) < (A.r || A.w) * .9); if (m) { this.c('c', i, m.x, m.z); this.next = T + 1; return; } }
    }
    const rel = g.relics.filter(r => r.at <= T && r.x * s < Math.min(front, safeX) + 3).sort((a, b) => D(a.x - u.x, a.z - u.z) - D(b.x - u.x, b.z - u.z))[0];
    if (hp < .55 && rel && D(rel.x - u.x, rel.z - u.z) < 16 && !(d < 5 && hp < .3)) return go(rel.x, rel.z);
    if (hp < .24 && !kill) return go(home * s - s * (hp < .15 ? 16 : 3), 0);
    if (hp < .6 && u.x * s < -44) return this.c('s');
    if (fight && d < (kill ? 9 : u.range + 3) && e.x * s < safeX + u.range - .5) {
      if (!rg && u.atkCd > .25 && !u.wind && this.lv > 0) { if (this.n % 45 === 0) this.strafe *= -1; const back = d < u.range * .8 ? -1.6 : d > u.range ? 1.2 : 0; return go(u.x + back * s, clamp(u.z + this.strafe * 1.6, -6, 6)); }
      return this.c('a', e.id);
    }
    const last = en.filter(m => D(m.x - u.x, m.z - u.z) < u.range + 3.5 && m.x * s < safeX + u.range).sort((a, b) => a.hp - b.hp);
    if (last.length) { const m = last[0]; if (m.hp < u.ad * 1.15 || al.length > en.length || last.length && this.lv === 0 || this.n % 3 === 0 && en.length > 2) { if (!u.wind) this.c('a', m.id); return; } }
    if (tw && tank >= 2 && u.x * s < 99) return this.c('a', tw.id);
    const nx = g.obs.find(o => o.k === 2 && o.team !== u.team); if (!tw && nx && front > nx.x * s - 14) return this.c('a', nx.id);
    let gx = Math.min(front - (rg ? .5 : 3), safeX); if (front < -90) gx = -MAP.t1 + 1; if (vis && !fight) gx = Math.min(gx, e.x * s - u.range - 4); if (this.n % 60 === 0) this.strafe *= -1;
    if (Math.abs(gx - u.x * s) > .8 || !u.order) go(gx * s, clamp(this.strafe * 2 + g.rnd() * 2 - 1 + (g.duo ? (u.id % 2 ? -2.4 : 2.4) : 0), -5.5, 5.5));
  }
  aim(u, e, A) { const g = this.g; if (A.k === 'self') return e; let tt = A.ct + (A.k === 'line' ? D(e.x - u.x, e.z - u.z) / 16 : A.n === 'Bergsturz' ? .5 : .6); tt *= [.2, .7, .9][this.lv]; let vx = 0, vz = 0; if (e.moving) { vx = Math.cos(e.face) * e.ms; vz = Math.sin(e.face) * e.ms; } return { x: e.x + vx * tt + (g.rnd() - .5) * this.err, z: e.z + vz * tt + (g.rnd() - .5) * this.err }; }
}
root.Sim = { Game, Bot, CH, ITEMS, POT, price, cantBuy, SPELLS, MAP, TPS, DT, ULT_LVL, MAXLVL, RULES, RELR, val, X, abil, unpack, stepTo, halfW, inBush, clamp };
})(typeof globalThis !== 'undefined' ? globalThis : this);
