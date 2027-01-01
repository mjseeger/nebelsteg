/* Stegnebel: Kampfregeln ohne Grafik. Der Gastgeber rechnet Treffer, der Gast rechnet nur Bewegung voraus. */
'use strict';
const Kampf = (() => {
  const TEMPO = 4.3, RAND = 13, LP = 2500, SIEGE = 3, REACH = 5.4, TAKT = 1.3, AUSHOL = .27;
  const BOLZEN = 15, CD = { kampf: [1.9, 7, 8, 22], ueben: [1.2, 2.5, 2, 4] }, WERT = { q: 95, qk: 150, w: 55, e: 75, r: 340, a: 62 };
  /* Beschwörerzauber, zwei pro Spieler auf D und F. ziel = braucht den Gegner in Reichweite */
  const ZAUBER = [
    { n: 'Blitzsprung', d: 'Springt sofort ein kurzes Stück zum Mauszeiger.', cd: 45 },
    { n: 'Heilung', d: 'Heilt dich um 330 und macht dich 1,6 Sekunden schneller.', cd: 50 },
    { n: 'Brand', d: 'Verbrennt den Gegner 5 Sekunden lang für 200 Schaden und schwächt seine Heilung.', cd: 40, ziel: 7 },
    { n: 'Schild', d: 'Fängt 2,5 Sekunden lang bis zu 300 Schaden ab.', cd: 40 },
    { n: 'Eile', d: 'Du läufst 5 Sekunden lang viel schneller.', cd: 35 },
    { n: 'Schwäche', d: 'Der Gegner ist 2,5 Sekunden langsam und macht ein Drittel weniger Schaden.', cd: 40, ziel: 7 }];
  const cl = (x, a, b) => Math.max(a, Math.min(b, x)), hyp = Math.hypot;
  const neu = i => ({ i, x: i ? 7 : -7, z: 0, a: i ? Math.PI : 0, g: null, hp: LP, cd: [0, 0, 0, 0, 0, 0], zb: [0, 1], tgt: false, am: null, ak: 0, wi: 0, sh: 0, shT: 0, eile: 0, br: 0, brT: 0, schw: 0, st: 0, bet: 0, lahm: 0, hoch: 0, dash: null, v: 0, tot: false });
  function klemm(o, r) { const l = hyp(o.x, o.z); if (l > r) { o.x *= r / l; o.z *= r / l; } return o; }
  /* Bewegung eines Spielers, läuft auf beiden Rechnern gleich */
  /* q = Gegner. Rückgabe: 'an' = holt zum Angriff aus, 'los' = Geschoss fliegt */
  function beweg(p, dt, q) {
    for (let i = 0; i < 6; i++) p.cd[i] = Math.max(0, p.cd[i] - dt); p.st = Math.max(0, p.st - dt); p.bet = Math.max(0, p.bet - dt); p.lahm = Math.max(0, p.lahm - dt); p.ak = Math.max(0, p.ak - dt); p.eile = Math.max(0, p.eile - dt); p.schw = Math.max(0, p.schw - dt); p.br = Math.max(0, p.br - dt); if (p.shT > 0 && (p.shT -= dt) <= 0) p.sh = 0; p.v = 0;
    if (p.tot) return; if (p.wi > 0 && (p.st || p.bet || p.dash)) { p.wi = 0; p.ak = 0; }
    if (p.dash) { const d = p.dash; d.t += dt; const k = Math.min(1, d.t / d.d), e = 1 - Math.pow(1 - k, 2.2); p.x = d.ax + (d.bx - d.ax) * e; p.z = d.az + (d.bz - d.az) * e; if (k >= 1) p.dash = null; return; }
    if (q && q.tot) { p.tgt = false; p.wi = 0; } if (p.st || p.bet) return;
    const qd = q ? hyp(q.x - p.x, q.z - p.z) : 99; if (p.am && q && !q.tot && qd < REACH + .6) { p.tgt = true; p.am = null; p.g = null; }
    if (p.tgt && q && !q.tot) {
      if (p.wi > 0) { p.a = Math.atan2(q.z - p.z, q.x - p.x); if ((p.wi -= dt) <= 0) { p.wi = 0; return 'los'; } return; }
      if (qd <= REACH) { p.g = null; p.a = Math.atan2(q.z - p.z, q.x - p.x); if (p.ak <= 0) { p.ak = TAKT; p.wi = AUSHOL; return 'an'; } return; }
      p.g = { x: q.x, z: q.z };
    } else p.wi = 0;
    if (p.g) { const dx = p.g.x - p.x, dz = p.g.z - p.z, d = hyp(dx, dz); if (d < .06) { p.g = null; p.am = null; } else { p.v = tempo(p); const s = Math.min(d, p.v * dt); p.x += dx / d * s; p.z += dz / d * s; p.a = Math.atan2(dz, dx); } }
  }
  const tempo = p => TEMPO * (p.lahm ? .6 : 1) * (p.eile ? 1.4 : 1);
  /* Befehle setzen, auf beiden Rechnern gleich. Ein Laufbefehl bricht das Ausholen ab */
  function ordne(p, c) { if (p.wi > 0) { p.wi = 0; p.ak = 0; } p.am = null; if (c[0] === 'a') { p.tgt = true; p.g = null; return; } p.tgt = false; if (c[0] === 's') { p.g = null; return; } p.g = klemm({ x: c[1], z: c[2] }, RAND); if (c[0] === 'A') p.am = { ...p.g }; }
  const darf = (p, i, q) => !p.tot && !p.bet && p.cd[i] <= 0 && (i > 3 ? !ZAUBER[p.zb[i - 4]].ziel || !!q && !q.tot && hyp(q.x - p.x, q.z - p.z) < ZAUBER[p.zb[i - 4]].ziel : !p.dash && !p.st);
  /* Startet eine Fähigkeit: Abklingzeit, Blick, Stillstand, Sprung */
  function wirk(p, i, tx, tz, cds) {
    const dx = tx - p.x, dz = tz - p.z, d = hyp(dx, dz);
    if (i > 3) { const s = p.zb[i - 4]; p.cd[i] = cds[i] || ZAUBER[s].cd; if (s === 0) { const L = Math.min(d, 4.2), k = d || 1, b = klemm({ x: p.x + dx / k * L, z: p.z + dz / k * L }, RAND); if (d > .15) p.a = Math.atan2(dz, dx); p.x = b.x; p.z = b.z; p.dash = null; if (!p.tgt) p.g = null; return b; } if (s === 1) p.eile = Math.max(p.eile, 1.6); if (s === 4) p.eile = 5; return { x: p.x, z: p.z }; }
    if (d > .15) p.a = Math.atan2(dz, dx); p.cd[i] = cds[i]; const c = Math.cos(p.a), n = Math.sin(p.a);
    if (p.wi > 0) { p.wi = 0; p.ak = 0; } if (i === 0) p.st = .34;
    if (i === 2) { const L = cl(d, 3.4, 6.2), b = klemm({ x: p.x + c * L, z: p.z + n * L }, RAND); p.g = null; p.dash = { t: 0, d: .36, ax: p.x, az: p.z, bx: b.x, bz: b.z }; }
    if (i === 3) { const L = cl(d, 1.5, 8); return klemm({ x: p.x + c * L, z: p.z + n * L }, RAND); }
    return { x: tx, z: tz };
  }
  /* Irrlicht: fliegt erst im Bogen los und lenkt dann begrenzt nach, ausweichen geht */
  function irr(p, k, ziel) { const a = p.a + (k - 1) * .95; return { x: p.x + Math.cos(p.a) * .3, y: 3, z: p.z + Math.sin(p.a) * .3, vx: Math.cos(a) * 6, vy: -.6, vz: Math.sin(a) * 6, t: 0, k, von: p.i, ziel }; }
  function irrFlug(w, zx, zz, dt) { w.t += dt; const dx = zx - w.x, dy = 1.25 - w.y, dz = zz - w.z, l = hyp(dx, dy, dz) || 1, k = 1 - Math.exp(-dt * Math.min(5.2, 1 + w.t * 7)); w.vx += (dx / l * 8.6 - w.vx) * k; w.vy += (dy / l * 8.6 - w.vy) * k; w.vz += (dz / l * 8.6 - w.vz) * k; w.x += w.vx * dt; w.y = Math.max(.4, w.y + w.vy * dt); w.z += w.vz * dt; return l < .6; }
  const NEBEL = 45, nebel = t => t < NEBEL ? RAND + .4 : Math.max(2.6, RAND + .4 - (t - NEBEL) / 40 * 10.8);

  /* Schiedsrichter: Runden, Treffer, Ereignisse. Läuft nur beim Gastgeber und gegen den Computer */
  class Spiel {
    constructor(zb) { this.zb = zb || [[0, 1], [0, 1]]; this.P = [neu(0), neu(1)]; this.siege = [0, 0]; this.runde = 0; this.E = []; this.eid = 0; this.W = []; this.Q = []; this.zeit = 0; this.start(); }
    start() { this.runde++; const P = this.P; for (let i = 0; i < 2; i++) { P[i] = neu(i); P[i].cd[3] = 6; P[i].zb = this.zb[i]; } this.W = []; this.B = []; this.Q = []; this.ph = 'bereit'; this.t = 3.2; this.rt = 0; this.nb = 0; this.ev({ k: 'runde', n: this.runde }); }
    ev(e) { e.id = ++this.eid; e.t = this.zeit; this.E.push(e); if (this.E.length > 60) this.E.shift(); return e; }
    spaeter(t, f) { this.Q.push([t, f]); }
    befehl(i, c) { const p = this.P[i], f = Number.isFinite; if (p.tot || this.ph !== 'lauf') return; if ((c[0] === 'm' || c[0] === 'A') && f(c[1]) && f(c[2]) || c[0] === 's' || c[0] === 'a') ordne(p, c); else if (c[0] === 'c' && [0, 1, 2, 3, 4, 5].includes(c[1]) && f(c[2]) && f(c[3]) && darf(p, c[1], this.P[1 - i])) this.zauber(p, c[1], c[2], c[3], c[4]); }
    zauber(p, i, tx, tz, sq) {
      const q = this.P[1 - p.i], o = wirk(p, i, tx, tz, CD.kampf); this.ev({ k: 'c', i: p.i, s: i, x: +o.x.toFixed(2), z: +o.z.toFixed(2), a: +p.a.toFixed(3), sq, ...(i > 3 ? { sp: p.zb[i - 4] } : {}) });
      if (i > 3) { const s = p.zb[i - 4]; if (s === 1) { const h = Math.min(LP - p.hp, p.br > 0 ? 200 : 330); p.hp += h; this.ev({ k: 'heil', i: p.i, d: Math.round(h) }); } if (s === 2) { q.br = 5; q.brT = 1; } if (s === 3) { p.sh = 300; p.shT = 2.5; } if (s === 5) { q.lahm = Math.max(q.lahm, 2.5); q.schw = 2.5; } return; }
      if (i === 0) this.spaeter(.19, () => { if (p.tot || p.bet) return; const dx = q.x - p.x, dz = q.z - p.z, d = hyp(dx, dz), w = Math.abs(Math.atan2(Math.sin(Math.atan2(dz, dx) - p.a), Math.cos(Math.atan2(dz, dx) - p.a))); if (d < 3.75 && (w < 1.3 || d < .7)) { const kopf = d > 2.1; this.schaden(q, kopf ? WERT.qk : WERT.q, p, kopf ? 'kopf' : 'q'); if (kopf) q.lahm = Math.max(q.lahm, 1); } });
      if (i === 1) this.spaeter(.24, () => { if (p.tot) return; for (let k = 0; k < 3; k++) this.W.push(irr(p, k, q)); });
      if (i === 2) { p.dash.trifft = true; }
      if (i === 3) this.spaeter(.93, () => { if (hyp(q.x - o.x, q.z - o.z) < 2.65 && !q.tot) { q.bet = .8; q.dash = null; q.g = null; this.ev({ k: 'hoch', i: q.i }); this.schaden(q, WERT.r, p, 'r'); } });
    }
    schaden(q, d, von, art) { if (q.tot || this.ph !== 'lauf') return; if (von && von.schw > 0) d *= .67; const weg = Math.min(q.sh, d); q.sh -= weg; d -= weg; if (weg && d < 1) { this.ev({ k: 'block', i: q.i }); return; } q.hp = Math.max(0, q.hp - d); this.ev({ k: 'h', i: q.i, d: Math.round(d), a: art }); if (q.hp <= 0) { q.tot = true; q.g = null; q.dash = null; } }
    schritt(dt) {
      this.zeit += dt; const P = this.P; this.t -= dt;
      if (this.ph === 'bereit') { if (this.t <= 0) { this.ph = 'lauf'; this.ev({ k: 'los' }); } return; }
      if (this.ph === 'ende') { if (this.t <= 0) { if (Math.max(...this.siege) >= SIEGE) { this.ph = 'aus'; this.ev({ k: 'aus' }); } else this.start(); } for (const p of P) { p.g = null; beweg(p, dt); } return; }
      if (this.ph === 'aus') return;
      this.rt += dt; for (const p of P) { const w = beweg(p, dt, P[1 - p.i]); if (w === 'an') this.ev({ k: 'an', i: p.i }); if (w === 'los') { this.ev({ k: 'b', i: p.i }); this.B.push({ x: p.x, z: p.z, p }); } if (p.br > 0 && (p.brT -= dt) <= 0) { p.brT = 1; this.schaden(p, 40, P[1 - p.i], 'b'); } if (p.dash && p.dash.trifft) { const q = P[1 - p.i]; if (hyp(q.x - p.x, q.z - p.z) < 1.15) { p.dash.trifft = false; this.schaden(q, WERT.e, p, 'e'); } } }
      for (let i = this.Q.length - 1; i >= 0; i--) { const q = this.Q[i]; if ((q[0] -= dt) <= 0) { this.Q.splice(i, 1); q[1](); } }
      for (let i = this.W.length - 1; i >= 0; i--) { const w = this.W[i], tr = irrFlug(w, w.ziel.x, w.ziel.z, dt); if (tr) this.schaden(w.ziel, WERT.w, P[w.von], 'w'); if (tr || w.t > 1.75) this.W.splice(i, 1); }
      for (let i = this.B.length - 1; i >= 0; i--) { const b = this.B[i], q = P[1 - b.p.i], dx = q.x - b.x, dz = q.z - b.z, d = hyp(dx, dz), s = BOLZEN * dt; if (d <= s + .35) { this.B.splice(i, 1); this.schaden(q, WERT.a, b.p, 'a'); } else { b.x += dx / d * s; b.z += dz / d * s; } }
      /* beide dürfen nicht ineinander stehen */
      if (!P[0].dash && !P[1].dash) { const dx = P[1].x - P[0].x, dz = P[1].z - P[0].z, d = hyp(dx, dz); if (d < .8) { const s = (.8 - d) / 2, ux = d > .01 ? dx / d : 1, uz = d > .01 ? dz / d : 0; P[0].x -= ux * s; P[0].z -= uz * s; P[1].x += ux * s; P[1].z += uz * s; } }
      if ((this.nb += dt) >= .5) { this.nb = 0; const r = nebel(this.rt); for (const p of P) if (hyp(p.x, p.z) > r) this.schaden(p, 36 + Math.max(0, this.rt - 75) * 2, null, 'n'); }
      const t = P.filter(p => p.tot); if (t.length) { this.ph = 'ende'; this.t = 3.4; const s = t.length === 2 ? -1 : 1 - t[0].i; if (s >= 0) this.siege[s]++; this.Q = []; this.W = []; this.B = []; this.ev({ k: 'sieg', i: s }); }
    }
    bild() { const r = x => Math.round(x * 100) / 100; return { z: r(this.zeit), ph: this.ph, t: r(this.t), rt: r(this.rt), n: this.runde, s: this.siege, P: this.P.map(p => ({ x: r(p.x), z: r(p.z), a: r(p.a), g: p.g && [r(p.g.x), r(p.g.z)], hp: Math.ceil(p.hp), cd: p.cd.map(r), st: r(p.st), bet: r(p.bet), lahm: r(p.lahm), tgt: p.tgt, am: p.am, ak: r(p.ak), wi: r(p.wi), sh: Math.ceil(p.sh), shT: r(p.shT), eile: r(p.eile), br: r(p.br), schw: r(p.schw), zb: p.zb, dash: p.dash && { ...p.dash }, tot: p.tot })), E: this.E.filter(e => this.zeit - e.t < 1.5) }; }
  }

  /* Computergegner */
  class Bot {
    constructor(i, stufe) { this.i = i; this.s = stufe; this.w = 0; this.dr = 1; this.re = 0; this.gef = null; this.n = 0; }
    denk(S, dt) {
      const p = S.P[this.i], q = S.P[1 - this.i], schwer = this.s > 0; if (S.ph !== 'lauf' || p.tot) return; const C = (i, x, z) => S.befehl(this.i, ['c', i, x, z]), slot = s => { const k = p.zb.indexOf(s); return k >= 0 && darf(p, k + 4, q) ? k + 4 : 0; }; this.w -= dt; for (const e of S.E) if (e.id > this.n) { this.n = e.id; if (e.k === 'c' && e.i !== this.i && e.s === 3) this.gef = { x: e.x, z: e.z, t: S.zeit, r: (schwer ? .16 : .42) + Math.random() * .14, e: Math.random() < (schwer ? .75 : .25) }; }
      const geh = (x, z) => { const k = klemm({ x, z }, Math.max(1.6, nebel(S.rt + 1) - .9)); S.befehl(this.i, ['m', k.x, k.z]); };
      const g = this.gef; if (g) { const al = S.zeit - g.t; if (al > .95) this.gef = null; else if (al > g.r && hyp(p.x - g.x, p.z - g.z) < 2.9) { let ux = p.x - g.x, uz = p.z - g.z, l = hyp(ux, uz); if (l < .1) { ux = -p.z || 1; uz = p.x; l = hyp(ux, uz); } const zx = g.x + ux / l * 4.5, zz = g.z + uz / l * 4.5; if (g.e && darf(p, 2)) { const b = hyp(zx, zz) > RAND ? [-p.x, -p.z] : [zx, zz]; S.befehl(this.i, ['c', 2, ...b]); } else if (schwer && al > .6 && slot(0) && hyp(p.x - g.x, p.z - g.z) < 2.3) C(slot(0), zx, zz); else geh(zx, zz); return; } }
      if (this.w > 0) return; this.w = schwer ? .1 + Math.random() * .08 : .28 + Math.random() * .25;
      const dx = q.x - p.x, dz = q.z - p.z, d = hyp(dx, dz) || 1, vx = q.g && q.v ? (q.g.x - q.x) : 0, vz = q.g && q.v ? (q.g.z - q.z) : 0, vl = hyp(vx, vz) || 1, vor = (t, k) => [q.x + vx / vl * q.v * t * k, q.z + vz / vl * q.v * t * k], str = schwer ? .25 : 1;
      const t4 = p.hp / LP, e4 = q.hp / LP; if (t4 < .32 && slot(1)) return C(slot(1), p.x, p.z); if (t4 < .6 && d < 5 && slot(3)) return C(slot(3), p.x, p.z); if (e4 < .4 && !q.tot && slot(2)) return C(slot(2), q.x, q.z); if (d < 4.5 && slot(5) && t4 < .7) return C(slot(5), q.x, q.z); if (d > 7 && slot(4) && e4 < .5) return C(slot(4), p.x, p.z); if (schwer && e4 < .12 && d > 5 && d < 9 && slot(0)) return C(slot(0), q.x, q.z);
      const wurf = (i, t, k) => { const [x, z] = vor(t, k); S.befehl(this.i, ['c', i, x + (Math.random() - .5) * str * 2, z + (Math.random() - .5) * str * 2]); };
      if (q.tot) return; if (darf(p, 0) && d < 3.5 && (schwer || Math.random() < .6)) return wurf(0, .19, 1);
      if (darf(p, 3) && d < 7 && (q.st > .1 || q.lahm || q.bet || Math.random() < (schwer ? .08 : .05))) return wurf(3, .9, schwer ? .7 : .35);
      if (darf(p, 1) && d < 6.5 && Math.random() < .5) return wurf(1, .2, 0);
      if (darf(p, 2) && d > 4.2 && d < 7 && p.cd[0] < .4 && Math.random() < (schwer ? .3 : .1)) return wurf(2, .3, .8);
      if (p.wi > 0) return; if (p.ak <= .05 && d < REACH + 1.2 && (schwer || Math.random() < .7)) { if (!p.tgt) S.befehl(this.i, ['a']); return; } if (Math.random() < .08) this.dr *= -1; const ziel = p.cd[0] < .45 ? 3 : 5, ux = dx / d, uz = dz / d, vr = (d - ziel); geh(p.x + ux * vr - uz * this.dr * 1.6, p.z + uz * vr + ux * this.dr * 1.6);
    }
  }
  return { ZAUBER, REACH, NEBEL, BOLZEN, ordne, TEMPO, RAND, LP, SIEGE, CD, neu, beweg, darf, wirk, irr, irrFlug, nebel, klemm, Spiel, Bot };
})();
if (typeof module !== 'undefined') module.exports = Kampf;
