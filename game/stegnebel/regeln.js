/* Stegnebel: Arenakampf für bis zu acht Magier. Reine Regeln ohne Grafik, der Gastgeber rechnet. */
'use strict';
const Regeln = (() => {
  const hyp = Math.hypot, cl = (x, a, b) => Math.max(a, Math.min(b, x)), PI2 = Math.PI * 2;
  const LP = 100, TEMPO = 5, KR = .55, RUNDEN = 5, PLAETZE = 7, FEST = 7; /* Platz 7 = Ausbruch, hat jeder */
  const KAT = ['Schaden', 'Fläche', 'Abwehr', 'Bewegung', 'Nutzen'];
  /* p: Preis je Stufe, cd: Abklingzeit je Stufe, w: Werte je Stufe, ct: Ausholen, r: Reichweite (0 = auf sich), fl: Radius der Anzeige */
  const Z = [
    { n: 'Glutball', k: 0, p: [3, 3, 4, 5], cd: [3.2, 3, 2.8, 2.6], d: [10, 12, 14, 17], st: 1, v: 15, r: 15, pr: .42, ct: .16, c: '#ff7a24', t: 'Fliegt geradeaus und stößt den ersten Gegner zurück.' },
    { n: 'Blitzlanze', k: 0, p: [6, 4, 5, 6], cd: [8.5, 8, 7.5, 7], d: [9, 11, 13, 15], st: 1, r: 9.5, ct: .12, c: '#8fd8ff', t: 'Trifft sofort den ersten Gegner in der Linie.' },
    { n: 'Spürlicht', k: 0, p: [6, 4, 5, 6], cd: [11, 10.5, 10, 9], d: [9, 11, 13, 15], st: 1.05, v: 8.2, r: 40, pr: .4, ct: .18, c: '#ffe45c', t: 'Verfolgt den nächsten Gegner 4,5 Sekunden lang.' },
    { n: 'Funkenpfeil', k: 0, p: [4, 3, 4, 5], cd: [4.5, 4.2, 3.9, 3.6], d: [4, 5, 6, 7], st: .55, v: 21, r: 13, pr: .3, ct: .07, c: '#ff8ae0', t: 'Klein und schnell. Triffst du, ist er sofort wieder bereit.' },
    { n: 'Frostsplitter', k: 0, p: [5, 3, 4, 5], cd: [8, 7.5, 7, 6.5], d: [7, 8, 10, 12], st: .6, v: 17, r: 14, pr: .4, ct: .14, c: '#7fe8ff', dau: [1.6, 1.9, 2.2, 2.5], t: 'Macht den Gegner halb so schnell.' },
    { n: 'Sternenfall', k: 1, p: [7, 4, 5, 6], cd: [12, 11.5, 11, 10], d: [18, 21, 25, 29], st: 1.4, r: 12, fl: [2.4, 2.5, 2.7, 2.9], ct: .2, war: 1.05, c: '#ffae3a', t: 'Ein Stern stürzt nach einer Sekunde auf das Ziel und schleudert alle weg.' },
    { n: 'Giftwolke', k: 1, p: [5, 3, 4, 5], cd: [13, 12.5, 12, 11], d: [5, 6, 7, 8.5], r: 11, fl: [2.6, 2.8, 3, 3.2], ct: .15, dau: [4, 4, 4.5, 5], c: '#8fe04a', t: 'Gegner in der Wolke nehmen jede Sekunde Schaden.' },
    { n: 'Zeitfeld', k: 1, p: [5, 3, 4, 5], cd: [15, 14, 13, 12], r: 11, fl: [2.9, 3.1, 3.4, 3.7], ct: .12, dau: [3.5, 4, 4.5, 5], c: '#b79bff', t: 'Gegner und ihre Geschosse werden im Feld sehr langsam.' },
    { n: 'Spiegelschild', k: 2, p: [6, 4, 5, 6], cd: [15, 14, 13, 12], r: 0, ct: 0, dau: [1.1, 1.3, 1.5, 1.8], c: '#bfe9ff', t: 'Wirft Geschosse auf den Absender zurück.' },
    { n: 'Gegenstoß', k: 2, p: [5, 3, 4, 5], cd: [12, 11.5, 11, 10], d: [3, 4, 5, 6], st: 1.6, r: 0, fl: [2.8, 3, 3.2, 3.5], ct: 0, c: '#ffffff', t: 'Druckwelle: stößt Gegner weg und lenkt Geschosse nach außen.' },
    { n: 'Steinhaut', k: 2, p: [4, 3, 4, 5], cd: [16, 15, 14, 13], r: 0, ct: 0, dau: [2.5, 3, 3.5, 4], c: '#d0b48a', t: 'Du nimmst halben Schaden und wirst kaum weggestoßen.' },
    { n: 'Felssäule', k: 2, p: [4, 2, 3, 4], cd: [12, 11, 10, 9], r: 9, ct: .05, dau: [5, 6, 7, 8], fl: [1, 1, 1, 1], c: '#b8a890', t: 'Eine Säule wächst aus dem Boden, hält Geschosse auf und versperrt den Weg.' },
    { n: 'Blinzeln', k: 3, p: [7, 4, 5, 6], cd: [14, 13, 12, 10.5], r: [5.5, 6.2, 7, 8], ct: 0, c: '#c9a0ff', t: 'Springt sofort zum Mauszeiger.' },
    { n: 'Ansturm', k: 3, p: [6, 4, 5, 6], cd: [11, 10, 9.2, 8.5], d: [8, 10, 12, 14], st: 1.4, r: [6.5, 7, 7.5, 8], ct: .05, c: '#ffb45a', t: 'Du schießt nach vorn und rammst den ersten Gegner weg.' },
    { n: 'Windlauf', k: 3, p: [4, 3, 3, 4], cd: [14, 13, 12, 11], r: 0, ct: 0, dau: [2.5, 3, 3.5, 4], c: '#aef5e0', t: 'Viel schneller, und Geschosse gehen in der ersten halben Sekunde durch dich durch.' },
    { n: 'Greifhaken', k: 4, p: [5, 3, 4, 5], cd: [12, 11.5, 11, 10], d: [7, 9, 11, 13], v: 21, r: 12, pr: .5, ct: .16, c: '#d8c48a', t: 'Zieht den ersten Gegner zu dir heran.' },
    { n: 'Platztausch', k: 4, p: [5, 3, 3, 4], cd: [14, 13, 12, 11], v: 17, r: 12, pr: .5, ct: .1, c: '#ff6ad0', t: 'Trifft die Kugel, tauscht du den Platz mit dem Gegner.' },
    { n: 'Schwarzer Sog', k: 4, p: [7, 4, 5, 6], cd: [17, 16, 15, 14], d: [3, 4, 5, 6], v: 3.4, r: 16, pr: .6, fl: [3.6, 3.9, 4.2, 4.6], ct: .2, dau: [3.2, 3.5, 3.8, 4.2], c: '#8a5cff', t: 'Eine langsame Kugel zieht alle Gegner in der Nähe an.' },
    { n: 'Ausbruch', k: -1, p: [0, 0, 0, 0], cd: [6, 6, 6, 6], d: [10, 10, 10, 10], st: 1.45, r: 0, fl: [2.5, 2.5, 2.5, 2.5], ct: .55, c: '#ff5a2a', t: 'Du glühst kurz auf und explodierst. Jeder hat ihn von Anfang an.' }
  ];
  const AUS = Z.length - 1, wert = (s, f, l) => { const v = Z[s][f]; return Array.isArray(v) ? v[l] : v; };
  const radius0 = n => 2 * (8.6 + n * .95);
  /* Karten: Löcher [Winkel, Abstand, Radius] als Anteil der Arenagröße. 0 Meteore, 1 Tümpel, 2 viele Steine, 3 Eis, 4 Treibsand in der Mitte, 5 Windböen, 6 Portale */
  const KARTEN = 7, LOCH = { 1: [[.3, .36, .1], [1.55, .42, .085], [2.8, .35, .11], [4.05, .42, .09], [5.3, .38, .1]], 4: [[0, 0, .27]] }, PORT = [[.4, .45], [.4 + Math.PI, .45], [.4 + Math.PI / 2, .45], [.4 - Math.PI / 2, .45]];
  const loecher = (ar, R0, R) => (LOCH[ar] || []).map(([a, d, r]) => [Math.cos(a) * d * R0, Math.sin(a) * d * R0, r * R]);
  const portale = (ar, R0, R) => ar === 6 ? PORT.map(([a, d]) => [Math.cos(a) * d * R0, Math.sin(a) * d * R0]).filter(() => R > PORT[0][1] * R0 + 1.5) : [];
  const umwelt = (ar, R0, R, w) => ({ R, L: loecher(ar, R0, R), T: portale(ar, R0, R), glatt: ar === 3, sog: ar === 4, w: w || [0, 0] });
  const lava = (U, x, z) => { if (hyp(x, z) > U.R) return true; for (const l of U.L) if (hyp(x - l[0], z - l[1]) < l[2]) return true; return false; };
  function kollidiere(p, S) { for (const s of S) { const dx = p.x - s.x, dz = p.z - s.z, d = hyp(dx, dz), m = s.r + KR * .8; if (d < m) { const u = d > .01 ? dx / d : 1, w = d > .01 ? dz / d : 0; p.x = s.x + u * m; p.z = s.z + w * m; const vn = p.vx * u + p.vz * w; if (vn < 0) { p.vx -= vn * u * 1.5; p.vz -= vn * w * 1.5; } } } }
  /* Bewegung, läuft beim Gastgeber und zur Vorhersage auch beim Gast */
  function beweg(p, dt, S, U) {
    p.v = 0; if (p.tot) return; const wz = hyp(p.vx, p.vz);
    if (p.ds) { p.ds.t += dt; p.x += p.ds.x * dt; p.z += p.ds.z * dt; if (p.ds.t >= p.ds.d) p.ds = null; }
    else { if (p.g && !(p.ct > 0 && p.cs === AUS && 0)) { const dx = p.g.x - p.x, dz = p.g.z - p.z, d = hyp(dx, dz); if (d < .08) p.g = null; else { const sp = TEMPO * (p.ct > 0 ? .45 : 1) * (p.lahm > 0 ? .5 : 1) * (p.wind > 0 ? 1.65 : 1) * (p.feld ? .4 : 1) * cl(1 - (wz - 2) / 7, .25, 1), s = Math.min(d, sp * dt); p.x += dx / d * s; p.z += dz / d * s; p.v = sp; if (!(p.ct > 0)) { let w = Math.atan2(dz, dx) - p.a; w = Math.atan2(Math.sin(w), Math.cos(w)); p.a += w * Math.min(1, dt * 16); } } }
      p.x += p.vx * dt; p.z += p.vz * dt; const f = Math.exp(-dt * (wz > 3 ? 2.1 : 4) * (U && U.glatt ? .62 : 1)); p.vx *= f; p.vz *= f; if (wz < .15) p.vx = p.vz = 0; }
    if (U && !p.ds) { const k = p.stein > 0 ? .4 : 1; p.x += U.w[0] * dt * k; p.z += U.w[1] * dt * k; if (U.sog) for (const l of U.L) { const dx = l[0] - p.x, dz = l[1] - p.z, d = hyp(dx, dz) || 1; if (d < l[2] + 3) { p.x += dx / d * dt * k; p.z += dz / d * dt * k; } } }
    kollidiere(p, S);
  }
  const neu = (i, o) => ({ i, n: o.n, f: o.f || 0, bot: o.bot || 0, tm: o.tm ?? i, pkt: 0, kills: 0, gold: 10, Z: [[0, 0], null, null, null, null, null, null], x: 0, z: 0, a: 0, vx: 0, vz: 0, g: null, hp: LP, cd: [0, 0, 0, 0, 0, 0, 0, 0], ct: 0, cs: -1, cx: 0, cz: 0, cl_: 0, ds: null, lahm: 0, wind: 0, geist: 0, spieg: 0, stein: 0, feld: false, tot: false, platz: 0, ok: false, weg: false, von: -1, vonT: -99, dm: {}, v: 0 });

  class Spiel {
    constructor(L, o = {}) { this.P = L.map((s, i) => neu(i, s)); this.N = L.length; this.teams = !!o.teams; this.rn = 0; this.zeit = 0; this.id = 0; this.E = []; this.eid = 0; this.sd = o.seed || (Math.random() * 1e9 | 0) + 1; this.fest = o.karte ?? -1; this.rf = [...Array(KARTEN).keys()]; for (let i = KARTEN - 1; i > 0; i--) { const j = this.rnd() * (i + 1) | 0; [this.rf[i], this.rf[j]] = [this.rf[j], this.rf[i]]; } this.shop(40); }
    rnd() { return (this.sd = this.sd * 16807 % 2147483647) / 2147483647; }
    ev(e) { e.id = ++this.eid; e.t = this.zeit; this.E.push(e); if (this.E.length > 160) this.E.shift(); return e; }
    leer() { this.G = []; this.F = []; this.S = []; this.Q = []; this.R0 = radius0(this.N); this.R = this.R0; this.wind = [0, 0]; this.wt = 9; this.wa = null; this.um(); }
    um() { this.U = umwelt(this.ar, this.R0, this.R, this.wind); }
    stellen() { this.P.forEach((p, k) => { const a = (this.teams ? (p.tm ? Math.PI : 0) + (Math.floor(k / 2) - (this.N / 2 - 1) / 2) * .42 : k / this.N * PI2 + this.dreh), r = this.R0 * .62; Object.assign(p, { x: Math.cos(a) * r, z: Math.sin(a) * r, a: a + Math.PI, vx: 0, vz: 0, g: null, hp: LP, cd: p.cd.map(() => 0), ct: 0, cs: -1, ds: null, lahm: 0, wind: 0, geist: 0, spieg: 0, stein: 0, feld: false, tot: false, platz: 0, von: -1, vonT: -99, dm: {} }); if (p.weg) { p.tot = true; } }); }
    saeulen() { const [n, a0, a1] = [[11, .85, .5], [8, .8, .4], [22, .6, .3], [9, .9, .5], [12, .8, .4], [10, .9, .4], [9, .85, .5]][this.ar]; for (let i = 0, v = 0; i < n && v < 300; v++) { const a = this.rnd() * PI2, d = this.R0 * (.12 + .74 * Math.sqrt(this.rnd())), r = a0 + this.rnd() * a1, x = Math.cos(a) * d, z = Math.sin(a) * d; if (this.S.some(s => hyp(s.x - x, s.z - z) < s.r + r + 2.6) || this.U.L.some(l => hyp(l[0] - x, l[1] - z) < l[2] + r + 1.6) || this.U.T.some(l => hyp(l[0] - x, l[1] - z) < r + 3)) continue; i++; this.S.push({ id: ++this.id, x, z, r, e: 1e9 }); } }
    shop(t) { this.rn++; this.ph = 'shop'; this.t = t; this.dreh = this.rnd() * 6.28; this.ar = this.fest >= 0 ? this.fest : this.rf[(this.rn - 1) % KARTEN]; this.leer(); this.saeulen(); for (const p of this.P) { p.ok = false; if (this.rn > 1) p.gold += 10; } this.stellen(); for (const p of this.P) if (p.bot) Bot.kauf(this, p); this.ev({ k: 'shop', n: this.rn }); }
    kampf() { this.ph = 'bereit'; this.t = 3; this.G = []; this.F = []; this.Q = []; this.S = this.S.filter(s => s.e > 1e8); this.R = this.R0; this.wind = [0, 0]; this.um(); this.stellen(); this.tote = 0; this.ev({ k: 'bereit', n: this.rn }); }
    feind(a, b) { return a !== b && !b.tot && (!this.teams || a.tm !== b.tm); }
    /* ---------- Befehle ---------- */
    befehl(i, c) {
      const p = this.P[i], f = Number.isFinite; if (!p || p.weg) return;
      if (c[0] === 'm') { if (!p.tot && this.ph !== 'bereit' && f(c[1]) && f(c[2])) p.g = { x: cl(c[1], -60, 60), z: cl(c[2], -60, 60) }; } else if (c[0] === 's') p.g = null;
      else if (c[0] === 'c') { if (f(c[2]) && f(c[3])) this.zauber(p, c[1], c[2], c[3]); }
      else if (this.ph === 'shop') { if (c[0] === 'k') this.kaufe(p, c[1]); else if (c[0] === 'v') this.verkaufe(p, c[1]); else if (c[0] === 't') { const a = c[1], b = c[2]; if (a !== b && [a, b].every(v => Number.isInteger(v) && v >= 0 && v < PLAETZE)) { const q = p.Z[a]; p.Z[a] = p.Z[b]; p.Z[b] = q; const w = p.cd[a]; p.cd[a] = p.cd[b]; p.cd[b] = w; } } else if (c[0] === 'ok') p.ok = !!c[1]; }
    }
    kaufe(p, s) { if (!Z[s] || s === AUS) return false; const q = p.Z.find(z => z && z[0] === s); if (q) { if (q[1] > 2 || p.gold < Z[s].p[q[1] + 1]) return false; p.gold -= Z[s].p[++q[1]]; return true; } const k = p.Z.indexOf(null); if (k < 0 || p.gold < Z[s].p[0]) return false; p.gold -= Z[s].p[0]; p.Z[k] = [s, 0]; return true; }
    verkaufe(p, s) { const k = p.Z.findIndex(z => z && z[0] === s); if (k < 0) return; const q = p.Z[k]; p.gold += Z[s].p[q[1]]; if (q[1]) q[1]--; else p.Z[k] = null; }
    zauber(p, k, x, z) {
      const e = k === FEST ? [AUS, 0] : p.Z[k]; if (!e || p.tot || p.ct > 0 || p.cd[k] > 0 || p.ds || this.ph === 'bereit' || this.ph === 'aus') return false; const [s, l] = e, D = Z[s];
      const dx = x - p.x, dz = z - p.z, d = hyp(dx, dz); if (d > .1 && D.r) p.a = Math.atan2(dz, dx); p.cd[k] = D.cd[l]; p.ct = D.ct || .0001; p.cs = s; p.cl_ = l; p.cx = x; p.cz = z; p.ck = k; this.ev({ k: 'c', i: p.i, s, x: +x.toFixed(2), z: +z.toFixed(2), a: +p.a.toFixed(2) }); if (!D.ct) this.wirke(p); return true;
    }
    wirke(p) {
      const s = p.cs, l = p.cl_, D = Z[s], x = p.cx, z = p.cz; p.ct = 0; p.cs = -1; let dx = x - p.x, dz = z - p.z, d = hyp(dx, dz) || .01; const a = d > .1 ? Math.atan2(dz, dx) : p.a, c = Math.cos(a), n = Math.sin(a), L = Math.min(d, wert(s, 'r', l)), zx = p.x + c * L, zz = p.z + n * L, W = f => wert(s, f, l);
      if (D.v) { const g = { id: ++this.id, s, l, o: p.i, x: p.x + c * .8, z: p.z + n * .8, vx: c * D.v, vz: n * D.v, r: D.pr, t: 0, d: D.r / D.v }; if (s === 2) { g.d = 4.5; g.zi = this.nah(p, x, z); } if (s === 17) g.d = W('dau'); this.G.push(g); }
      else if (s === 1) { let b = null, bl = D.r; for (const q of this.S) { const t = (q.x - p.x) * c + (q.z - p.z) * n, w = Math.abs((q.x - p.x) * n - (q.z - p.z) * c); if (t > 0 && w < q.r && t - q.r < bl) { bl = Math.max(.5, t - q.r); } } for (const q of this.P) if (this.feind(p, q)) { const t = (q.x - p.x) * c + (q.z - p.z) * n, w = Math.abs((q.x - p.x) * n - (q.z - p.z) * c); if (t > 0 && t < bl && w < KR + .3) { bl = t; b = q; } } this.ev({ k: 'blitz', x: +p.x.toFixed(2), z: +p.z.toFixed(2), a: +a.toFixed(3), l: +bl.toFixed(2), i: p.i }); if (b) { if (b.spieg > 0) this.treffer(b, p, W('d'), W('st'), -c, -n, s); else if (!(b.geist > 0)) this.treffer(p, b, W('d'), W('st'), c, n, s); } }
      else if (s === 5) this.F.push({ id: ++this.id, s, l, o: p.i, x: zx, z: zz, r: W('fl'), t: 0, an: D.war, d: D.war });
      else if (s === 6 || s === 7) this.F.push({ id: ++this.id, s, l, o: p.i, x: zx, z: zz, r: W('fl'), t: 0, an: 0, d: W('dau'), nx: .5 });
      else if (s === 8) p.spieg = W('dau'); else if (s === 10) p.stein = W('dau'); else if (s === 14) { p.wind = W('dau'); p.geist = .5; p.lahm = 0; }
      else if (s === 9) { const r = W('fl'); this.ev({ k: 'stoss', x: p.x, z: p.z, r, i: p.i }); for (const q of this.P) if (this.feind(p, q)) { const ex = q.x - p.x, ez = q.z - p.z, e = hyp(ex, ez) || .01; if (e < r + KR) this.treffer(p, q, W('d'), W('st'), ex / e, ez / e, s); } for (const g of this.G) if (g.o !== p.i) { const ex = g.x - p.x, ez = g.z - p.z, e = hyp(ex, ez) || .01; if (e < r + .4) { const v = hyp(g.vx, g.vz); g.vx = ex / e * v; g.vz = ez / e * v; g.o = p.i; g.t = 0; if (g.zi != null) g.zi = this.nah(p, g.x, g.z); } } }
      else if (s === 11) { const q = { id: ++this.id, x: zx, z: zz, r: .9, e: this.zeit + W('dau') }; this.S.push(q); this.ev({ k: 'saeule', x: zx, z: zz }); for (const m of this.P) if (!m.tot) kollidiere(m, [q]); }
      else if (s === 12) { this.ev({ k: 'blink', x: p.x, z: p.z, X: zx, Z: zz, i: p.i }); p.x = zx; p.z = zz; p.g = null; p.vx *= .3; p.vz *= .3; kollidiere(p, this.S); }
      else if (s === 13) { p.ds = { x: c * 21, z: n * 21, t: 0, d: Math.max(1.5, L) / 21, s, l }; p.vx = p.vz = 0; p.g = null; }
      else if (s === AUS) { const r = W('fl'); this.ev({ k: 'aus', x: p.x, z: p.z, r, i: p.i }); for (const q of this.P) if (this.feind(p, q)) { const ex = q.x - p.x, ez = q.z - p.z, e = hyp(ex, ez) || .01; if (e < r + KR) this.treffer(p, q, W('d'), W('st'), ex / e, ez / e, s); } }
    }
    nah(p, x, z) { let b = -1, m = 1e9; for (const q of this.P) if (this.feind(p, q)) { const d = hyp(q.x - x, q.z - z); if (d < m) { m = d; b = q.i; } } return b; }
    /* Schaden und Rückstoß: je weniger Leben, desto weiter fliegst du */
    treffer(p, q, d, st, ux, uz, s) { if (q.tot) return; if (q.stein > 0) { d *= .5; st *= .35; } const hart = 1 + (1 - q.hp / LP) * .55, v = (6.2 + d * .42) * st * hart; if (st) { q.vx = q.vx * .35 + ux * v; q.vz = q.vz * .35 + uz * v; q.ds = null; } this.schaden(q, d, p, s); }
    schaden(q, d, p, s) { if (q.tot) return; if (p && p !== q) { q.von = p.i; q.vonT = this.zeit; q.dm[p.i] = (q.dm[p.i] || 0) + d; } this.ev({ k: 'h', i: q.i, d: +d.toFixed(1), o: p ? p.i : -1, s }); if (this.ph !== 'kampf') return; q.hp -= d; if (q.hp <= 0) this.stirb(q); }
    stirb(q) { q.hp = 0; q.tot = true; q.g = null; q.ds = null; q.ct = 0; this.tote++; const k = this.zeit - q.vonT < 7 ? this.P[q.von] : null; if (k && k !== q) { k.kills++; k.pkt++; k.gold += 1; } const m = Object.entries(q.dm).sort((a, b) => b[1] - a[1])[0]; if (m) this.P[m[0]].gold += 1; for (const p of this.P) if (!p.tot && this.feind(q, p)) p.pkt++; this.ev({ k: 'tod', i: q.i, o: k ? k.i : -1 }); }
    schritt(dt) {
      this.zeit += dt; this.t -= dt; const P = this.P, kampf = this.ph === 'kampf';
      if (this.ph === 'shop') { if (this.t <= 0 || P.every(p => p.bot || p.ok || p.weg)) { this.kampf(); return; } }
      else if (this.ph === 'bereit') { if (this.t <= 0) { this.ph = 'kampf'; this.t = 0; this.rt = 0; this.fn = this.ar === 0 ? 6 : 12; this.ev({ k: 'los' }); } return; }
      else if (this.ph === 'ende') { if (this.t <= 0) { if (this.rn >= RUNDEN) { this.ph = 'aus'; this.ev({ k: 'ende' }); } else this.shop(32); return; } }
      else if (this.ph === 'aus') return;
      if (kampf) { this.rt += dt; const s = this.rt; this.R = this.R0 * (s < 8 ? 1 : s < 38 ? 1 - (s - 8) / 30 * .5 : Math.max(0, .5 - (s - 38) / 42 * .5)); this.um();
        if (this.ar === 5 && (this.wt -= dt) <= 0) { if (!this.wa) { this.wa = [this.rnd() * PI2]; this.wt = 2; this.ev({ k: 'wind', a: this.wa[0] }); } else if (!this.wind[0] && !this.wind[1]) { this.wind = [Math.cos(this.wa[0]) * 2.4, Math.sin(this.wa[0]) * 2.4]; this.wt = 3.2; } else { this.wind = [0, 0]; this.wa = null; this.wt = 5 + this.rnd() * 3; } }
        if ((this.fn -= dt) <= 0) { this.fn = this.ar === 0 ? 1.6 + this.rnd() * 1.6 : 6 + this.rnd() * 4; const a = this.rnd() * 6.28, r = Math.sqrt(this.rnd()) * this.R * .85; this.F.push({ id: ++this.id, s: 99, l: 0, o: -1, x: Math.cos(a) * r, z: Math.sin(a) * r, r: 2, t: 0, an: 1.8, d: 1.8 }); } }
      /* Felder */
      for (const p of P) p.feld = false;
      for (let i = this.F.length - 1; i >= 0; i--) { const f = this.F[i], p = f.o >= 0 ? P[f.o] : null; f.t += dt;
        if (f.s === 7) { for (const q of P) if (this.feind(p, q) && hyp(q.x - f.x, q.z - f.z) < f.r) q.feld = true; }
        if (f.s === 6 && f.t >= f.nx) { f.nx += .5; for (const q of P) if (this.feind(p, q) && hyp(q.x - f.x, q.z - f.z) < f.r + .2) this.schaden(q, wert(6, 'd', f.l) / 2, p, 6); }
        if (f.t >= f.d) { this.F.splice(i, 1); if (f.s === 5 || f.s === 99) { this.ev({ k: 'stern', x: f.x, z: f.z, r: f.r, s: f.s }); for (const q of P) { if (q.tot || p && !this.feind(p, q)) continue; const ex = q.x - f.x, ez = q.z - f.z, e = hyp(ex, ez) || .01; if (e < f.r + KR * .7) { const d = p ? wert(5, 'd', f.l) : 20; this.treffer(p, q, d, p ? Z[5].st : 1, ex / e, ez / e, f.s); } } } } }
      for (let i = this.S.length - 1; i >= 0; i--) { const s = this.S[i]; if (s.e < this.zeit || hyp(s.x, s.z) > this.R + .6) { this.ev({ k: 'zerf', x: s.x, z: s.z }); this.S.splice(i, 1); } }
      /* Spieler */
      for (const p of P) { if (p.tot) continue; for (let i = 0; i < 8; i++) p.cd[i] = Math.max(0, p.cd[i] - dt * (this.ph === 'shop' ? 2 : 1)); for (const k of ['lahm', 'wind', 'geist', 'spieg', 'stein']) p[k] = Math.max(0, p[k] - dt);
        if (p.ct > 0 && (p.ct -= dt) <= 0) this.wirke(p); const ds = p.ds; beweg(p, dt, this.S, this.U); p.tp = Math.max(0, (p.tp || 0) - dt); if (!p.tp && !p.ds) { const T = this.U.T, k = T.findIndex(l => hyp(l[0] - p.x, l[1] - p.z) < 1.15); if (k >= 0) { const q = T[k ^ 1]; this.ev({ k: 'blink', x: p.x, z: p.z, X: q[0], Z: q[1], i: p.i }); p.x = q[0]; p.z = q[1]; p.g = null; p.vx *= .5; p.vz *= .5; p.tp = 4; } }
        if (ds && p.ds) { for (const q of P) if (this.feind(p, q) && hyp(q.x - p.x, q.z - p.z) < KR * 2 + .25) { const L = hyp(ds.x, ds.z); p.ds = null; this.treffer(p, q, wert(13, 'd', ds.l), Z[13].st, ds.x / L, ds.z / L, 13); this.ev({ k: 'ramm', x: q.x, z: q.z }); break; } }
        if (kampf) { if (lava(this.U, p.x, p.z)) { p.lava = (p.lava || 0) + dt; if (p.lava >= .25) { p.lava -= .25; this.schaden(p, 4.5 * (p.stein > 0 ? .5 : 1), null, 98); } } else { p.lava = .12; p.hp = Math.min(LP, p.hp + .7 * dt); } } else if (this.ph === 'shop') { const d = hyp(p.x, p.z); if (d > this.R0 + 1.5) { p.x *= .8; p.z *= .8; p.vx = p.vz = 0; p.g = null; } } }
      for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) { const a = P[i], b = P[j]; if (a.tot || b.tot) continue; const dx = b.x - a.x, dz = b.z - a.z, d = hyp(dx, dz); if (d < KR * 1.9 && d > .001) { const s = (KR * 1.9 - d) / 2; a.x -= dx / d * s; a.z -= dz / d * s; b.x += dx / d * s; b.z += dz / d * s; } }
      /* Geschosse */
      for (let i = this.G.length - 1; i >= 0; i--) { const g = this.G[i], p = P[g.o], D = Z[g.s]; g.t += dt; let weg = g.t >= g.d, tr = null, m = 1; for (const f of this.F) if (f.s === 7 && this.feind(P[f.o], p) && hyp(g.x - f.x, g.z - f.z) < f.r) m = .25;
        if (g.s === 2 && g.zi >= 0) { let q = P[g.zi]; if (!q || q.tot) { g.zi = this.nah(p, g.x, g.z); q = P[g.zi]; } if (q) { const dx = q.x - g.x, dz = q.z - g.z, d = hyp(dx, dz) || 1, k = 1 - Math.exp(-dt * 3.4); g.vx += (dx / d * D.v - g.vx) * k; g.vz += (dz / d * D.v - g.vz) * k; } }
        g.x += g.vx * dt * m; g.z += g.vz * dt * m; if (m < 1) g.t -= dt * .75;
        if (g.s === 17) { const r = wert(17, 'fl', g.l); for (const q of P) if (this.feind(p, q)) { const dx = g.x - q.x, dz = g.z - q.z, d = hyp(dx, dz) || 1; if (d < r) { const k = 15 * (1 - d / r * .5) * dt * (q.stein > 0 ? .3 : 1); q.vx += dx / d * k; q.vz += dz / d * k; g.q = (g.q || 0) + dt; if (g.q > .5) { g.q = 0; this.schaden(q, wert(17, 'd', g.l) / 2, p, 17); } } } }
        else { for (const s of this.S) if (hyp(s.x - g.x, s.z - g.z) < s.r + g.r * .6) weg = true;
          if (!weg) for (const q of P) if (this.feind(p, q) && hyp(q.x - g.x, q.z - g.z) < KR + g.r) { if (q.geist > 0) continue; if (q.spieg > 0) { g.o = q.i; g.vx = -g.vx; g.vz = -g.vz; g.t = 0; if (g.zi != null) g.zi = p.i; this.ev({ k: 'spieg', x: g.x, z: g.z }); break; } tr = q; break; } }
        if (tr) { weg = true; const v = hyp(g.vx, g.vz) || 1, ux = g.vx / v, uz = g.vz / v, W = f => wert(g.s, f, g.l);
          if (g.s === 15) { this.schaden(tr, W('d'), p, 15); const dx = p.x - tr.x, dz = p.z - tr.z, d = hyp(dx, dz) || 1, k = Math.max(0, d - 1.3) * 2.35 * (tr.stein > 0 ? .4 : 1); tr.vx = dx / d * k; tr.vz = dz / d * k; tr.ds = null; }
          else if (g.s === 16) { const ax = p.x, az = p.z; this.ev({ k: 'blink', x: p.x, z: p.z, X: tr.x, Z: tr.z, i: p.i }); p.x = tr.x; p.z = tr.z; tr.x = ax; tr.z = az; p.g = tr.g = null; tr.ds = p.ds = null; tr.von = p.i; tr.vonT = this.zeit; this.ev({ k: 'tele', i: tr.i }); }
          else { this.treffer(p, tr, W('d'), W('st'), ux, uz, g.s); if (g.s === 4) tr.lahm = W('dau'); if (g.s === 3) { const k = p.Z.findIndex(q => q && q[0] === 3); if (k >= 0) p.cd[k] = Math.min(p.cd[k], .3); } } }
        if (weg) { this.ev({ k: 'puff', s: g.s, x: +g.x.toFixed(2), z: +g.z.toFixed(2), tr: !!tr }); this.G.splice(i, 1); } }
      if (kampf) { const le = P.filter(p => !p.tot), t = new Set(le.map(p => this.teams ? p.tm : p.i)); if (t.size <= 1) { this.ph = 'ende'; this.t = 4; for (const p of le) { p.gold += 2; p.pkt++; } this.G = []; this.ev({ k: 'sieg', i: le[0] ? le[0].i : -1 }); } }
    }
    stand() { return this.P.map(p => p.i).sort((a, b) => this.P[b].pkt - this.P[a].pkt || this.P[b].kills - this.P[a].kills); }
    bild(i) { const r = x => Math.round(x * 100) / 100, r1 = x => Math.round(x * 10) / 10; return { z: r(this.zeit), ph: this.ph, t: r1(this.t), rn: this.rn, ar: this.ar, R: r(this.R), w: this.wind.map(r), N: this.N, rt: r1(this.rt || 0),
      P: this.P.map(p => [r(p.x), r(p.z), r(p.a), r(p.vx), r(p.vz), r1(p.hp), (p.tot ? 1 : 0) | (p.ct > 0 ? 2 : 0) | (p.lahm > 0 ? 4 : 0) | (p.wind > 0 ? 8 : 0) | (p.spieg > 0 ? 16 : 0) | (p.stein > 0 ? 32 : 0) | (p.feld ? 64 : 0) | (p.ok ? 128 : 0) | (p.weg ? 256 : 0) | (p.ds ? 512 : 0) | (p.geist > 0 ? 1024 : 0), p.g ? r(p.g.x) : 0, p.g ? r(p.g.z) : 0, p.g ? 1 : 0, p.pkt, p.kills, p.cs]),
      I: i == null ? null : { g: this.P[i].gold, Z: this.P[i].Z, cd: this.P[i].cd.map(r), ct: r(this.P[i].ct), d: this.P[i].ds && { x: r(this.P[i].ds.x), z: r(this.P[i].ds.z), t: r(this.P[i].ds.t), d: r(this.P[i].ds.d) } },
      G: this.G.map(g => [g.id, g.s, r(g.x), r(g.z), r(g.vx), r(g.vz), g.o, g.l]), F: this.F.map(f => [f.id, f.s, r(f.x), r(f.z), r(f.r), r(f.t), r(f.d), f.o]), S: this.S.map(s => [s.id, r(s.x), r(s.z), r(s.r), s.e < 1e8 ? 1 : 0]), E: this.E.filter(e => this.zeit - e.t < .7) }; }
  }

  /* ---------- Computergegner ---------- */
  class Bot {
    constructor(i, st) { this.i = i; this.st = st; this.w = Math.random(); this.dr = Math.random() < .5 ? 1 : -1; this.zi = -1; this.zw = 0; }
    static kauf(S, p) { const wege = [[0, 12, 1, 9, 5, 8], [0, 13, 4, 2, 9, 10], [3, 12, 5, 7, 0, 9], [0, 15, 9, 1, 14, 8], [2, 0, 12, 17, 5, 10], [0, 1, 13, 8, 5, 16], [4, 0, 6, 12, 9, 5]]; const w = p.weg_ = p.weg_ || wege[S.rnd() * wege.length | 0]; for (let n = 0; n < 30; n++) { const hab = s => p.Z.find(z => z && z[0] === s), fe = w.find(s => !hab(s)), c = p.Z.filter(Boolean).length; if (fe != null && c < 2 + S.rn && S.kaufe(p, fe)) continue; const up = w.map(hab).filter(z => z && z[1] < 3 && Z[z[0]].p[z[1] + 1] <= p.gold).sort((a, b) => a[1] - b[1])[0]; if (fe != null && c < 2 + S.rn && p.gold > 2) break; if (!up || !S.kaufe(p, up[0])) break; } }
    denk(S, dt) {
      const p = S.P[this.i], st = this.st; if (p.tot || S.ph !== 'kampf') { if (S.ph === 'shop' && !p.tot && Math.random() < dt * .25) S.befehl(this.i, ['m', (Math.random() - .5) * S.R0, (Math.random() - .5) * S.R0]); return; }
      if ((this.w -= dt) > 0) return; this.w = [.34, .17, .09][st] * (.7 + Math.random() * .6); this.zw -= .2;
      const hat = s => { const k = p.Z.findIndex(z => z && z[0] === s); return k >= 0 && p.cd[k] <= 0 ? k : -1; }, wirf = (s, x, z) => { const k = s === AUS ? FEST : hat(s); return k >= 0 && p.cd[k] <= 0 && S.zauber(p, k, x, z); }, geh = (x, z) => { for (const l of S.U.L) { const dx = x - p.x, dz = z - p.z, L = hyp(dx, dz) || 1, t = cl(((l[0] - p.x) * dx + (l[1] - p.z) * dz) / L, 0, L), ex = p.x + dx / L * t - l[0], ez = p.z + dz / L * t - l[1], e = hyp(ex, ez) || .01, g = l[2] + .9; if (e < g) { const sx = p.x - l[0], sz = p.z - l[1], sd = hyp(sx, sz) || .01, o = ex * -sz + ez * sx >= 0 ? 1 : -1, w = .5; const a = Math.atan2(sz, sx) + o * w; x = l[0] + Math.cos(a) * Math.max(g + .5, sd); z = l[1] + Math.sin(a) * Math.max(g + .5, sd); break; } } S.befehl(this.i, ['m', x, z]); }, m = hyp(p.x, p.z), R = S.R, wz = hyp(p.vx, p.vz);
      /* Rettung: in der Lava oder gleich drin */
      const nx = p.x + p.vx * .35, nz = p.z + p.vz * .35, nm = hyp(nx, nz), lo = S.U.L.find(l => hyp(nx - l[0], nz - l[1]) < l[2] + .35); if (lo) { const ex = p.x - lo[0], ez = p.z - lo[1], e = hyp(ex, ez) || .01, zx = lo[0] + ex / e * (lo[2] + 3), zz = lo[1] + ez / e * (lo[2] + 3); if (hyp(nx - lo[0], nz - lo[1]) < lo[2] - .3 && Math.random() < [.3, .7, .95][st] && (wirf(12, zx, zz) || wirf(13, zx, zz))) return; S.befehl(this.i, ['m', zx, zz]); return; } const hx = p.x / (m || 1) * R * .6, hz = p.z / (m || 1) * R * .6; if (nm > R - .2) { if (nm > R + .4 && Math.random() < [.3, .7, .95][st]) { if (wirf(12, hx, hz) || wirf(13, hx, hz) || wirf(14, 0, 0)) { geh(hx, hz); return; } } geh(hx, hz); return; }
      const F = S.P.filter(q => S.feind(p, q)); if (!F.length) return; if (this.zw <= 0 || !F.includes(S.P[this.zi])) { this.zw = 1.5 + Math.random() * 2; this.zi = F.map(q => [hyp(q.x - p.x, q.z - p.z) - (hyp(q.x, q.z) > R * .7 ? 3 : 0) + q.hp * .03 + Math.random() * 3, q.i]).sort((a, b) => a[0] - b[0])[0][1]; } const q = S.P[this.zi], dx = q.x - p.x, dz = q.z - p.z, d = hyp(dx, dz) || 1;
      /* Ausweichen */
      for (const g of S.G) { if (!S.feind(S.P[g.o], p) && g.o !== p.i || g.o === p.i) continue; const ex = p.x - g.x, ez = p.z - g.z, v = hyp(g.vx, g.vz) || 1, t = (ex * g.vx + ez * g.vz) / v, w = (ex * g.vz - ez * g.vx) / v; if (t > 0 && t < 7 && Math.abs(w) < KR + g.r + .35) { if (t < 2.6 && Math.random() < [.08, .4, .8][st] && (wirf(8, 0, 0) || wirf(9, 0, 0))) return; if (Math.random() < [.25, .65, .92][st]) { const sg = w >= 0 ? 1 : -1; let zx = p.x + g.vz / v * sg * 2.4, zz = p.z - g.vx / v * sg * 2.4; if (hyp(zx, zz) > R - .8) { zx = p.x - g.vz / v * sg * 2.4; zz = p.z + g.vx / v * sg * 2.4; } geh(zx, zz); return; } } }
      for (const f of S.F) if ((f.s === 5 || f.s === 99 || f.s === 6 || f.s === 7) && (f.o < 0 || S.feind(S.P[f.o], p))) { const ex = p.x - f.x, ez = p.z - f.z, e = hyp(ex, ez) || .1; if (e < f.r + .7 && Math.random() < [.5, .8, 1][st]) { const zx = f.x + ex / e * (f.r + 1.6), zz = f.z + ez / e * (f.r + 1.6); if (hyp(zx, zz) < R - .5) geh(zx, zz); else geh(f.x - ex / e * (f.r + 1.6), f.z - ez / e * (f.r + 1.6)); return; } }
      /* Angreifen */
      const fe = [1.5, .7, .3][st], ziel = v => { const t = v ? d / v : .3, gx = q.g ? q.g.x - q.x : 0, gz = q.g ? q.g.z - q.z : 0, gl = hyp(gx, gz) || 1, k = st ? .8 : .3; return [q.x + q.vx * t * .6 + gx / gl * q.v * t * k + (Math.random() - .5) * fe, q.z + q.vz * t * .6 + gz / gl * q.v * t * k + (Math.random() - .5) * fe]; };
      if (Math.random() < [.45, .8, .95][st]) {
        if (d < 2.3 && wirf(AUS, 0, 0)) return; if (d < 2.6 && wirf(9, 0, 0)) return; if (p.hp < 45 && d < 7 && wirf(10, 0, 0)) return; if (p.hp < 50 && d > 4 && d < 9 && Math.random() < .3 && wirf(11, p.x + dx / d * 1.9, p.z + dz / d * 1.9)) return;
        if (d < 9 && wirf(1, ...ziel(0))) return; if (d < 11 && wirf(0, ...ziel(15))) return; if (d < 11 && wirf(4, ...ziel(17))) return; if (d < 11 && wirf(3, ...ziel(21))) return; if (d < 12 && wirf(2, q.x, q.z)) return; if (d < 9 && (q.lahm > 0 || q.feld || Math.random() < .25) && wirf(5, ...ziel(7))) return; if (d < 9 && wirf(7, q.x, q.z)) return; if (d < 9 && wirf(6, q.x, q.z)) return; if (d < 9 && d > 3 && wirf(15, ...ziel(19))) return; if (d < 9 && wirf(17, ...ziel(6))) return; if (hyp(q.x, q.z) < m - 2 && m > R * .6 && d < 9 && wirf(16, ...ziel(17))) return; if (d < 5.5 && hyp(q.x, q.z) > m && wirf(13, q.x, q.z)) return; }
      if (Math.random() < .12) this.dr *= -1; const wu = d < 4.5 ? -1.5 : d > 13 ? 6 : d > 7.5 ? 1.8 : 0; let zx = p.x + dx / d * wu - dz / d * this.dr * 1.8, zz = p.z + dz / d * wu + dx / d * this.dr * 1.8; const zm = hyp(zx, zz), gr = Math.max(.5, R * .62); if (zm > gr) { zx *= gr / zm; zz *= gr / zm; } geh(zx, zz);
    }
  }
  return { KARTEN, loecher, portale, umwelt, lava, Z, KAT, AUS, FEST, PLAETZE, LP, KR, RUNDEN, TEMPO, wert, radius0, beweg, neu, Spiel, Bot };
})();
if (typeof module !== 'undefined') module.exports = Regeln;
