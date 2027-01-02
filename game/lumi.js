/* Lumi, die Laternenhexe: verbindet ihre eigene Figur (lumi_figur.js) mit dem Spiel */
'use strict';
Fig.wait.push(Weg2.laden());
const Lumi = {
  make(o) {
    const h = Weg2.make(), root = new THREE.Group(), g = h.GEM, su = { value: 0 }, fl = { value: 0 }; root.add(h.root); if (o.recv) h.body.receiveShadow = true;
    const mat = { transparent: false, set opacity(v) { g.uOp.value = v; for (const m of h.mats) { m.transparent = v < .97; m.depthWrite = true; } }, get opacity() { return g.uOp.value; },
      userData: { u: { uFlash: fl, uTint: g.uTint, uRim: { value: new THREE.Color() }, uRimK: { value: 0 }, uGlow: { value: 1 }, uSkin: { get value() { return su.value; }, set value(k) { su.value = k; g.uSkin.value = k; h.zauber(...[[.42, .95, .05], [.25, .8, 1], [.95, .16, .62], [1, .72, .16]][k] || [.42, .95, .05]); } } } } };
    root.scale.setScalar(o.sc || 1); return { root, mesh: h.body, mat, more: [], j: {}, sc: o.sc || 1, hexe: h, flu: fl, la: 0, lt: 9, ds: false };
  },
  /* an 1 = Angriff (trifft bei at .19), 2 bis 5 = Q W E R */
  pose(m, dt, o) {
    const h = m.hexe, an = o.an || 0, at = o.at ?? 9; h.setFlash(Math.min(.5, m.flu.value * 2));
    if (o.dash && !m.ds) h.play('e'); else if (an && at < .5 && (an !== m.la || at < m.lt - .02) && !(an === 4)) h.play(['', 'a', 'q', 'w', 'e', 'r'][an]); else if (an === 1 && at > 2 && m.lt < .2 && h.clip === 'a') h.play('idle');
    if (o.stun && !m.st) h.play('hit'); m.st = o.stun; m.ds = !!o.dash; m.la = an; m.lt = at;
    h.update(dt, { speed: o.sp || 0, moving: (o.sp || 0) > .3 }); if (an === 1 && h.clip === 'a') h.setT(Math.min(.59, at < .19 ? at / .19 * .28 : .28 + (at - .19) * 1.1));
  }
};
