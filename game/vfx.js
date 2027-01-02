/* Einheitliches Effekt-System: Telegraph, heller Kern mit farbigem Glow, Ring beim Treffer, füllende Flächen.
   Alles hier ist reine Darstellung und ändert nichts am Spiel. */
(() => {
  const V = View.prototype;
  // Geschosse: [Farbe, Größe]. Nummern wie in sim.js
  const SHOT = { 6: ['#ffb05a', 1], 7: ['#7fe8ff', 1], 8: ['#63e6d2', 1.5], 9: ['#ff7a24', 1.3], 10: ['#ff9a30', 1], 11: ['#b26bff', 1.25], 12: ['#ffd23e', 1], 15: ['#9ff0ff', 1.6], 16: ['#5fffe0', 1.3], 17: ['#4fc4ff', 2], 18: ['#d8b8ff', .75], 19: ['#ff6a9a', .55], 20: ['#b6f23c', .8] };
  // Silhouette je Champion: [Breite, Höhe], Reihenfolge wie Sim.CH
  const BODY = [[1.14, 1.02], [.92, 1.03], [.97, 1], [.9, 1.02], [.98, .9], [1.14, .97], [.92, 1.07], [.93, .98], [1.16, .95], [.95, 1.06], [.93, .93], [1.02, 1.08], [1.08, .9], [1.15, 1.08], [1, 1]];
  const sprite = (v, col, s, o) => { const q = new THREE.Sprite(new THREE.SpriteMaterial({ map: v.gtx, color: col, blending: 2, depthWrite: false, transparent: true, opacity: o, fog: false })); q.scale.setScalar(s); q.renderOrder = 5; return q; };

  V.vfxCast = function (e) { (this.casts = this.casts || [])[e[2] - 1] = { s: e[3], x: e[4] / 100, z: e[5] / 100 }; };

  V.vfxHit = function (e, S) {
    const i = e[2] - 1, src = e[7] - 1; if (i < 0 || i > 3 || src < 0 || src > 3 || typeof e[8] !== 'number') return;
    const u = S.U[i], m = this.heroes[i]; if (!u || !m.root.visible || this.time - (m.hitRing ?? -9) < .15) return; m.hitRing = this.time;
    const col = Sim.CH[this.picks[src]].color, r = 1.25 + Math.min(1, e[3] / 250);
    this.ring(u.x, u.z, r, col, .4, { from: .35, a: 1 }); this.ring(u.x, u.z, r * .7, '#ffffff', .22, { from: .3, a: .8 });
  };

  V.vfxBody = function (m, u, i, dt) {
    const b = BODY[m.c] || BODY[14]; m.root.scale.x *= b[0]; m.root.scale.y *= b[1]; m.root.scale.z *= b[0];
    /* Atmen und leichtes Wippen im Stand */
    const idle = !(u.f & 1) && !(u.f & 8192) && !(u.f & 131072) && (m.v || 0) < .6; m.idle = (m.idle || 0) + ((idle ? 1 : 0) - (m.idle || 0)) * (1 - Math.exp(-dt * 7));
    const q = Math.sin(this.time * 2.6 + i * 1.7); m.root.position.y += m.idle * .045 * (1 + q); m.root.scale.y *= 1 + m.idle * .014 * q;
  };

  /* Kontrolleffekte über dem Kopf: Name, Restzeit und schrumpfende Leiste */
  const CC = [['Hochgeschleudert', '#ffb05a'], ['Schläft', '#c8a8ff'], ['Betäubt', '#ffd95e'], ['Festgehalten', '#8fe07a'], ['Stumm', '#ff8ac0'], ['Verlangsamt', '#8fd0ff']];
  V.ccBars = function (u, i, x, y, z) {
    const m = this.heroes[i], c = this.cx, M = m.ccMax = m.ccMax || []; let n = 0;
    (u.cc || []).forEach((t, k) => {
      if (!(t > 0)) { M[k] = 0; return; }
      const v = t / 10; if (!(M[k] >= v)) M[k] = v;
      if (k === 2 && (u.cc[0] > 0 || u.cc[1] > 0) || n > 2) return;   // Betäubung steckt schon in Hochschleudern und Schlaf
      const w = 112 * z, h = 19 * z, X = x - w / 2, Y = y - n * 25 * z - h / 2; n++;
      c.fillStyle = 'rgba(22,11,24,.9)'; c.beginPath(); c.roundRect(X - 2, Y - 2, w + 4, h + 4, 6 * z); c.fill();
      c.fillStyle = CC[k][1]; c.beginPath(); c.roundRect(X, Y + h - 5 * z, Math.max(2, w * Math.min(1, v / M[k])), 5 * z, 2 * z); c.fill();
      c.font = `800 ${13 * z}px "Alegreya Sans",sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(CC[k][0] + ' ' + v.toFixed(1).replace('.', ',') + ' s', x, Y + 7.5 * z);
    });
    return n;
  };

  V.vfxTick = function (S) {
    if (this.vfxRoot !== this.dyn) { this.vfxRoot = this.dyn; this.casts = []; this.tel = []; this.fills = new Map(); }
    /* Telegraph, solange ein Champion die Fähigkeit vorbereitet */
    S.U.forEach((u, i) => {
      let t = this.tel[i]; const c = this.casts[i], on = c && u.f & 64 && !(u.f & 1) && !(u.f & 4096 && this.tm(i) !== this.mt);
      if (!on) { if (t) t.g.visible = false; if (c && !(u.f & 64)) c.f = 0; return; }
      const A = Sim.abil(this.picks[i], c.s); c.f = c.f || this.time; const f = Math.min(1, (this.time - c.f) / Math.max(.05, A.ct)), col = this.tm(i) === this.mt ? '#7fd0ff' : '#ff5a44';
      if (!t) { t = this.tel[i] = { g: new THREE.Group(), line: new THREE.Group(), disc: new THREE.Group() };
        t.base = this.flat(this.recG, col, .32); t.fill = this.flat(this.recG, col, .62); t.e1 = this.flat(this.recG, col, .95); t.e2 = this.flat(this.recG, col, .95); t.fill.position.y = .06; t.line.add(t.base, t.fill, t.e1, t.e2);
        t.rim = this.flat(this.ringG, col, .95); t.in = this.flat(this.discG, col, .35); t.disc.add(t.rim, t.in); t.g.add(t.line, t.disc); this.dyn.add(t.g); }
      for (const q of [t.base, t.fill, t.e1, t.e2, t.rim, t.in]) q.material.color.set(col);
      t.line.visible = t.disc.visible = false;
      if (A.k === 'line') { const L = Math.min(A.r, 18), w = A.w * 2; t.line.visible = true; t.g.position.set(u.x, 0, u.z); t.line.rotation.y = -Math.atan2(c.z - u.z, c.x - u.x);
        t.base.scale.set(L, 1, w); t.fill.scale.set(L * Math.max(.02, f), 1, w); t.e1.scale.set(L, 1, .13); t.e2.scale.set(L, 1, .13); t.e1.position.z = -A.w; t.e2.position.z = A.w; }
      else { let x = u.x, z = u.z, r = 0; if (A.k === 'circle') x = c.x, z = c.z, r = A.w; else if (A.k === 'self' && A.w >= 2) r = A.w; else if (A.k === 'target' || A.k === 'unit') x = c.x, z = c.z, r = 1.2;
        if (r) { t.disc.visible = true; t.g.position.set(x, 0, z); t.rim.scale.setScalar(r); t.in.scale.setScalar(r * Math.max(.05, f)); } }
      t.g.visible = true;
    });
    /* Flächen mit Verzögerung: helle Kante läuft von der Mitte nach außen, beim Einschlag blitzt der Rand */
    const seen = new Set();
    for (const z of S.z) { const k = z[1] >> 1; if (![1, 2, 3, 4, 5, 13, 15, 16, 20].includes(k) || z[6] - z[5] < 2) continue; const f = Sim.clamp((S.t - z[5]) / (z[6] - z[5]), 0, 1), r = z[4] / 100, x = z[2] / 100, y = z[3] / 100, col = (z[1] & 1) === this.mt ? '#bfe8ff' : '#ffb09a';
      let e = this.fills.get(z[0]); if (!e) { e = { m: this.flat(this.ringG, col, 1), done: f >= 1 }; e.m.position.y = .085; this.dyn.add(e.m); this.fills.set(z[0], e); }
      seen.add(z[0]); e.m.visible = f < 1; e.m.position.set(x, .085, y); e.m.scale.setScalar(r * Math.max(.05, f));
      if (f >= 1 && !e.done) { e.done = 1; this.ring(x, y, r, col, .3, { from: .92, a: 1 }); } }
    for (const [id, e] of this.fills) if (!seen.has(id)) { this.dyn.remove(e.m); this.fills.delete(id); }
    /* Geschosse: weißer Kern, Glow in der Farbe der Fähigkeit */
    for (const m of this.sh.values()) { const d = SHOT[m.k]; if (!d) continue;
      if (!m.glow) { m.glow = sprite(this, d[0], 2.1 * d[1], .85); m.core = sprite(this, '#ffffff', .75 * d[1], 1); this.dyn.add(m.glow, m.core); }
      m.glow.position.copy(m.o.position); m.core.position.copy(m.o.position); m.glow.scale.setScalar(2.1 * d[1] * (1 + .08 * Math.sin(this.time * 30))); }
  };
})();
