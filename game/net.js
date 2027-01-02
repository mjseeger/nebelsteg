/* Nebelsteg – Online mit bis zu vier Spielern. Alle Gäste sind direkt mit dem Gastgeber verbunden (WebRTC), PeerJS vermittelt nur den Raum-Code.
   Beide Seiten senden immer den ganzen aktuellen Stand, verlorene Pakete schaden also nicht. */
'use strict';
class Net {
  constructor() { this.cb = {}; this.last = 0; this.S = []; this.max = 1; this.cid = Net.cid = Net.cid || Net.code() + Net.code(); }
  static code() { const a = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let s = ''; crypto.getRandomValues(new Uint32Array(5)).forEach(v => s += a[v % 32]); return s; }
  peer(id) { const o = { debug: 0, ...(Net.opts || {}) }; return id ? new Peer(id, o) : new Peer(o); }
  again(p) { p.on('disconnected', () => { if (!this.dead && !p.destroyed) setTimeout(() => { if (!this.dead && !p.destroyed && p.disconnected) p.reconnect(); }, 1500); }); }
  /* Gastgeber: S = verbundene Gäste, jeder behält über seine cid nach einem Abbruch seinen Platz */
  host() {
    this.isHost = true; this.dead = false; this.code = Net.code(); const p = this.p = this.peer((Net.pre || 'nebelsteg-') + this.code.toLowerCase()); this.again(p);
    p.on('open', () => this.state('wait')); p.on('error', e => { if (this.dead) return; if (e.type === 'unavailable-id') { p.destroy(); return this.host(); } if (!this.S.some(s => this.live(s))) this.state('fail', Net.why(e)); });
    p.on('connection', c => c.on('open', () => {
      const cid = String(c.metadata && c.metadata.cid || c.peer).slice(0, 40); let s = this.S.find(s => s.cid === cid);
      if (s) { const o = s.c; s.c = c; if (o !== c) try { o.close(); } catch (e) { } } else { if (this.S.length >= this.max) { c.send({ full: 1 }); setTimeout(() => c.close(), 600); return; } s = { cid, c, last: 0 }; this.S.push(s); }
      s.last = performance.now(); c.on('data', d => { if (s.c !== c || !d || typeof d !== 'object') return; s.last = performance.now(); this.cb.data && this.cb.data(d, s); }); this.cb.join && this.cb.join(s);
    }));
  }
  kick(s) { this.S = this.S.filter(q => q !== s); const c = s.c; setTimeout(() => { try { c.close(); } catch (e) { } }, 400); }
  join(code) {
    this.isHost = false; this.dead = false; this.code = code.toUpperCase(); const p = this.p = this.peer(); this.again(p);
    p.on('open', () => { this.state('dial'); this.dial(); }); p.on('error', e => { if (this.dead) return; if (this.ever && ['peer-unavailable', 'network', 'server-error', 'socket-error', 'socket-closed', 'disconnected'].includes(e.type)) return; this.state('fail', Net.why(e)); });
    this.re = setInterval(() => { if (this.ever && !this.live() && !this.dead && performance.now() - (this.dt || 0) > 4000) this.dial(); }, 1000);
    this.to = setTimeout(() => { if (!this.ever && !this.dead) this.state('fail', 'Es kam keine Verbindung zustande. Prüft den Code. Manche Firmen- oder Uni-Netze blockieren Direktverbindungen, dann hilft ein Handy-Hotspot.'); }, 20000);
  }
  dial() { this.dt = performance.now(); if (this.p.destroyed || this.p.disconnected) return; if (this.c) { const o = this.c; this.c = null; try { o.close(); } catch (e) { } } this.use(this.p.connect((Net.pre || 'nebelsteg-') + this.code.toLowerCase(), { reliable: false, serialization: 'json', metadata: { cid: this.cid } })); }
  use(c) { this.c = c; c.on('open', () => { if (this.c !== c) return; this.last = performance.now(); this.ever = true; clearTimeout(this.to); this.state('on'); }); c.on('data', d => { if (this.c !== c || !d || typeof d !== 'object') return; if (d.full) { this.state('fail', 'Der Raum ist schon voll.'); return; } this.last = performance.now(); this.cb.data && this.cb.data(d); }); }
  live(s) { const q = s || this; return !!(q.c && q.c.open && performance.now() - q.last < 2500); }
  send(d, s) { const c = (s || this).c; if (!c || !c.open) return; const ch = c.dataChannel; if (ch && ch.bufferedAmount > 48000) return; try { c.send(d); } catch (e) { } }
  state(s, m) { this.st = s; this.cb.state && this.cb.state(s, m); }
  close() { this.dead = true; clearInterval(this.re); clearTimeout(this.to); if (this.isHost) for (const s of this.S) this.send({ bye: 1 }, s); else this.send({ bye: 1 }); const p = this.p; setTimeout(() => p && p.destroy(), 150); this.c = null; }
  static why(e) { return ({ 'peer-unavailable': 'Diesen Raum gibt es nicht. Stimmt der Code, und ist der Raum deines Freundes noch offen?', network: 'Keine Verbindung zum Vermittlungsserver. Prüfe deine Internetverbindung.', 'server-error': 'Der Vermittlungsserver antwortet gerade nicht. Versuche es gleich noch einmal.', 'socket-error': 'Keine Verbindung zum Vermittlungsserver. Prüfe deine Internetverbindung.' })[e.type] || 'Die Verbindung ist fehlgeschlagen. Versuche es noch einmal.'; }
}
/* Empfangspuffer: spielt Schnappschüsse leicht verzögert und gleichmäßig ab */
class Buf {
  constructor() { this.a = []; this.off = null; this.jit = 0; this.int = 1; this.dl = 3; }
  push(S, now) { const L = this.a[this.a.length - 1]; if (L && S.t <= L.t) return false; Sim.unpack(S); S.mM = new Map(S.M.map(m => [m.id, m])); S.mP = new Map(S.P.map(m => [m.id, m])); this.a.push(S); if (this.a.length > 60) this.a.shift(); if (now != null) { const o = now - S.t * 1000 / 30; if (this.off == null) this.off = o; const late = o - this.off; if (late < 0) this.off += late * .5; else this.off += Math.min(late, 200) * .004; this.jit += (Math.max(0, late) - this.jit) * .06; if (L) this.int += (S.t - L.t - this.int) * .05; const want = Sim.clamp(this.int * 1.1 + this.jit / 33 * 2.2 + .5, 1.6, 9); this.dl += (want - this.dl) * (want > this.dl ? .1 : .01); } return true; }
  last() { return this.a[this.a.length - 1]; }
  at(now) { return this.sample((now - this.off) / (1000 / 30) - this.dl); }
  sample(t) {
    const a = this.a; if (!a.length) return null; let i = a.length - 1; while (i > 0 && a[i].t > t) i--; const A = a[i], B = a[i + 1]; if (!B || t <= A.t) return { ...A, U: A.U.map(u => ({ ...u })) };
    const f = Sim.clamp((t - A.t) / (B.t - A.t), 0, 1), l = (p, q) => p + (q - p) * f, al = (p, q) => { let d = (q - p) % 6.2831853; if (d > Math.PI) d -= 6.2831853; if (d < -Math.PI) d += 6.2831853; return p + d * f; };
    const O = f > .5 ? B : A, mv = (X, Y, m) => { const r = X.map(p => { const q = Y.get(p.id); return q ? { ...q, x: l(p.x, q.x), z: l(p.z, q.z), a: al(p.a, q.a), hp: l(p.hp || 0, q.hp || 0) } : f < .5 ? p : null; }).filter(Boolean); if (m) for (const q of m) if (!X.some(p => p.id === q.id)) r.push(q); return r; };
    return { ...O, t, e: B.e, z: B.z, U: B.U.map((q, k) => { const p = A.U[k]; return p.tele !== q.tele ? { ...(f < .5 ? p : q) } : { ...(f > .5 ? q : p), an: q.an, anT: q.anT, wind: q.wind, x: l(p.x, q.x), z: l(p.z, q.z), a: al(p.a, q.a), hp: l(p.hp, q.hp), mp: l(p.mp, q.mp), sh: l(p.sh, q.sh) }; }), M: mv(A.M, B.mM, f > .5 ? B.M : null), P: mv(A.P, B.mP, f > .5 ? B.P : null) };
  }
}
/* Bewegungsvorhersage für den Gast: der eigene Champion reagiert sofort auf Klicks */
class Pred {
  constructor() { this.p = null; this.cur = null; this.ox = this.oz = 0; this.w = 0; this.pend = []; this.tele = null; }
  cmd(c, now) { if (['m', 'a', 'A', 's', 'c'].includes(c[1])) this.pend.push({ s: c[0], k: c[1], x: c[2], z: c[3], t: now }); }
  ok(u) { return !(u.f & (1 | 2 | 4 | 64 | 8192)); }
  walk(p, tg, ms, d, obs) { if (tg) return !Sim.stepTo(p, tg.x, tg.z, ms * d, obs); return false; }
  snap(S, me, rtt, now, obs) {
    const u = S.U[me]; this.u = u; while (this.pend.length && this.pend[0].s <= u.ack) { const c = this.pend.shift(); this.base = c.k === 'm' ? { x: c.x, z: c.z } : c.k === 'c' ? this.base : null; if (c.k !== 'c') this.kind = c.k; }
    if (u.tele !== this.tele || !this.p) { this.tele = u.tele; this.p = { x: u.x, z: u.z, r: .6, face: u.a }; this.ox = this.oz = 0; if (!this.pend.length) this.base = null; return; }
    if (!this.ok(u)) { this.p.x = u.x; this.p.z = u.z; return; }
    const q = { x: u.x, z: u.z, r: .6, face: u.a }; let t = now - Math.min(rtt, 400), g = u.f & 1024 ? this.base : null; for (const c of this.pend) { this.adv(q, g, u.ms, Math.max(0, c.t - t) / 1000, obs); t = Math.max(t, c.t); if (c.k !== 'c') g = c.k === 'm' ? { x: c.x, z: c.z } : null; } this.adv(q, g, u.ms, Math.max(0, now - t) / 1000, obs);
    const ex = this.p.x - q.x, ez = this.p.z - q.z; if (Math.hypot(ex, ez) < 3) { this.ox += ex; this.oz += ez; } this.p = q; this.g = g;
  }
  adv(q, g, ms, d, obs) { if (!g) return; d = Math.min(d, .5); while (d > 0) { const s = Math.min(d, 1 / 30); if (Sim.stepTo(q, g.x, g.z, ms * s, obs)) return; d -= s; } }
  frame(U, me, dt, obs) {
    const u = U[me]; if (!this.p || !this.u) return; const c = this.pend.filter(c => c.k !== 'c').pop(), g = c ? (c.k === 'm' ? { x: c.x, z: c.z } : null) : this.g, on = this.ok(this.u) && (g || (this.kind === 'm' && !c));
    if (on && g) { if (Sim.stepTo(this.p, g.x, g.z, this.u.ms * dt, obs)) { if (!c) this.g = null; } } const k = Math.exp(-dt * 9); this.ox *= k; this.oz *= k; this.w += ((on ? 1 : 0) - this.w) * (1 - Math.exp(-dt * (on ? 14 : 9)));
    if (this.w > .01) { u.x += (this.p.x + this.ox - u.x) * this.w; u.z += (this.p.z + this.oz - u.z) * this.w; if (on && g) { u.a = this.p.face; u.f |= 1024; } }
  }
}
