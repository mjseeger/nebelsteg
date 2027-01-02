/* Nebelsteg – alle 3D-Modelle, komplett aus Grundformen gebaut. Figuren schauen Richtung +x, y ist oben. */
'use strict';
const TEAM = [new THREE.Color('#3f9dff'), new THREE.Color('#ff5546')], TEAMCSS = ['#4aa5ff', '#ff6153'];

/* Grundform mit Farbe: P(form, [maße], farbe, [x,y,z], [drehung], [skalierung], farbe unten) */
function P(k, a, c, p = [0, 0, 0], r = [0, 0, 0], s = 1, c2) {
  let g = { box: () => new THREE.BoxGeometry(...a), sph: () => new THREE.SphereGeometry(a[0], a[1] || 14, a[2] || 10), cyl: () => new THREE.CylinderGeometry(a[0], a[1], a[2], a[3] || 12), cone: () => new THREE.ConeGeometry(a[0], a[1], a[2] || 10), tor: () => new THREE.TorusGeometry(a[0], a[1], a[2] || 8, a[3] || 18, a[4] || 6.2832), dod: () => new THREE.DodecahedronGeometry(a[0], a[1] || 0), ico: () => new THREE.IcosahedronGeometry(a[0], a[1] || 0), oct: () => new THREE.OctahedronGeometry(a[0], 0) }[k]();
  if (g.index) g = g.toNonIndexed();
  g.scale(...(Array.isArray(s) ? s : [s, s, s])); g.rotateX(r[0]); g.rotateZ(r[2]); g.rotateY(r[1]); g.computeBoundingBox();
  const A = new THREE.Color(c), B = c2 ? new THREE.Color(c2) : A, b = g.boundingBox, n = g.attributes.position.count, col = new Float32Array(n * 3), y = g.attributes.position;
  for (let i = 0; i < n; i++) { const f = c2 ? (y.getY(i) - b.min.y) / (b.max.y - b.min.y || 1) : 1; col[i * 3] = B.r + (A.r - B.r) * f; col[i * 3 + 1] = B.g + (A.g - B.g) * f; col[i * 3 + 2] = B.b + (A.b - B.b) * f; }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.translate(...p); return g;
}
function merge(list) {
  let n = 0; for (const g of list) n += g.attributes.position.count; const o = new THREE.BufferGeometry();
  for (const k of ['position', 'normal', 'color']) { const a = new Float32Array(n * 3); let i = 0; for (const g of list) { a.set(g.attributes[k].array, i); i += g.attributes[k].array.length; } o.setAttribute(k, new THREE.BufferAttribute(a, 3)); }
  return o;
}
/* Material mit hellem Rand (hebt Figuren vom Boden ab) und Treffer-Aufblitzen */
function figMat(rim = '#ffe2c4', o = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .78, metalness: .04, ...o }), u = { uRim: { value: new THREE.Color(rim) }, uFlash: { value: 0 }, uTint: { value: new THREE.Color(1, 1, 1) } };
  m.userData.u = u; m.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.fragmentShader = 'uniform vec3 uRim,uTint;uniform float uFlash;\n' + s.fragmentShader.replace('#include <opaque_fragment>', 'float rm=pow(1.-saturate(dot(normal,normalize(vViewPosition))),2.6);outgoingLight=outgoingLight*uTint+uRim*rm*.55;outgoingLight=mix(outgoingLight,vec3(1.,.93,.85),uFlash);\n#include <opaque_fragment>'); };
  return m;
}
const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true }); glowMat.color.setScalar(1.75);
const statMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9 });

/* Champions: Name der modellierten Figur, Randlicht, Groesse */
const HERO = [['brakk', '#ffd0a0', 1.26], ['fenna', '#d8f6ff', 1.26], ['ignara', '#ffc890', 1.24], ['nox', '#d8c0ff', 1.27], ['pip', '#f4ffc8', 1.36], ['borrik', '#fff0d8', 1.2], ['arik', '#ffe6c0', 1.24], ['fynn', '#ffe0b8', 1.24], ['korro', '#ffd8c0', 1.2], ['nyra', '#efe0ff', 1.24], ['zita', '#ffe4cc', 1.26], ['morr', '#c8fff6', 1.2], ['rasko', '#ffe0b0', 1.28], ['bjarne', '#d8e4ff', 1.2], ['lumi', '#e8ffc0', 1.06]].map(([n, rim, sc]) => (o = {}) => n === 'lumi' ? Lumi.make({ sc, ...o }) : window.MESHY_ANIM && Fig.makeAnim && ANIM[n] && !o.classic ? Fig.makeAnim(n, { rim, sc, ...o }) : Fig.make(n + (o.lo ? '_lo' : ''), { rim, sc, ...o }));

/* Gelenke für ein Bild setzen. w = wie stark gelaufen wird, o.an = Aktion, o.at = Zeit seit Beginn */
const _q = new THREE.Quaternion(), _i = new THREE.Quaternion();
const _z = new THREE.Quaternion(), _az = new THREE.Vector3(0, 0, 1);
function lockHand(j, s, f, tilt = 0) { const h = j['hand' + s]; if (!h) return; _q.copy(j.root.quaternion).multiply(j.chest.quaternion).multiply(j['arm' + s].quaternion).multiply(j['fore' + s].quaternion).invert(); if (tilt) _q.multiply(_z.setFromAxisAngle(_az, tilt)); h.quaternion.slerpQuaternions(_i, _q, f); }
/* Weiche Uebergaenge: jedes Gelenk laeuft seiner Zielpose nach (hoeheres Tempo = direkter). Der Versatz zwischen Huefte, Brust und Kopf gibt Gewicht. */
const SOFT = { legL: 30, legR: 30, shinL: 30, shinR: 30, chest: 14, head: 10, armL: 19, armR: 19, foreL: 22, foreR: 22, handL: 24, handR: 24, cape: 9 };
function blendPose(m, dt, fast) {
  const S = m.sm || (m.sm = { q: {}, y: null }), j = m.j;
  for (const n in SOFT) { const o = j[n]; if (!o) continue; let q = S.q[n]; if (!q || !dt) { S.q[n] = o.quaternion.clone(); continue; } const r = fast && n !== 'head' && n !== 'cape' ? (n === 'chest' ? 30 : 60) : SOFT[n]; q.slerp(o.quaternion, 1 - Math.exp(-dt * r)); o.quaternion.copy(q); }
  const y = j.root.position.y; S.y = S.y === null || !dt ? y : S.y + (y - S.y) * (1 - Math.exp(-dt * (fast ? 40 : 22))); j.root.position.y = S.y;
}
function poseHero(m, dt, o, t) {
  if (m.hexe) return Lumi.pose(m, dt, o);
  if (m.anim) return Fig.poseAnim(m, dt, o, t);
  const j = m.j, k = m.c === 11 ? 6 : m.c === 12 ? 10 : m.c === 13 ? 5 : m.c, sp = o.sp || 0, big = k === 0 || k === 8, stf = k === 2 || k === 9, fr = k === 4; if (!m.leg) m.leg = j.legL.position.y > .15 ? j.legL.position.y : j.root.userData.p.y || .6; const step = Sim.clamp(6.283 * sp / (4 * m.leg * (j.root.parent?.scale.x || 1) * (big ? .48 : fr ? .52 : stf ? .33 : .75)), 0, fr ? 13 : big ? 9.5 : 11.5); m.ph = (m.ph || 0) + dt * step * (sp > .3 ? 1 : 0); m.w = (m.w || 0) + ((sp > .3 ? 1 : 0) - (m.w || 0)) * Math.min(1, dt * 11);
  const w = m.w, id = 1 - w, s = Math.sin(m.ph), c = Math.cos(m.ph), br = Math.sin(t * 2 + k), L = { z: 0, x: 0, e: 0 }, R = { z: 0, x: 0, e: 0 }, amp = big ? .56 : fr ? .55 : stf ? .36 : .88; let tl = .22, ty = 0, lean = -.10 * w, by = 0, hy = Math.sin(t * .6 + k) * .14 * id, hz = -lean * .7, rx = 0, lk = .85;
  const leg = (n, S, C) => { j['leg' + n].rotation.z = S * amp * w + (fr ? 0 : .02); j['shin' + n].rotation.z = -(.12 + Math.max(0, C) * (fr ? .7 : stf ? .5 : 1.15)) * w - .04 * id; }; leg('L', s, c); leg('R', -s, -c); by = (Math.abs(c) * .085 - .055) * w * (big ? .8 : 1) + (fr ? Math.abs(s) * .13 * w : 0) - (br * .5 + .5) * .012 * id;
  L.z = -s * .6 * w + br * .04; R.z = s * .6 * w - br * .04; L.x = big ? .1 : fr ? .12 : .2 + br * .02; R.x = -L.x; L.e = .25 + .55 * w; R.e = .25 + .55 * w; ty = -s * .22 * w; if (big) { L.e *= .6; R.e *= .6; rx = s * .05 * w; } if (stf) { R.z = R.z * .3 + .25; R.e = .55; } if (k === 8) { L.e = .75; L.z += .25; R.e = .45; R.x -= .12; } if (k === 10) { R.z = R.z * .25 + .3; R.e = .75; L.z -= .15 * w; } if (k === 1) { L.z = L.z * .35 + .18; L.e = .45; } if (k === 6) { R.z = R.z * .4 + .12; R.e = .35; L.z -= .3 * w; lean -= .1 * w; } if (k === 7) { L.z -= .2 * w; R.z -= .2 * w; } if (k === 3) { L.z -= .35 * w; R.z -= .35 * w; lean -= .14 * w; } if (k === 5) { R.z = R.z * .25 + .2; R.e = .5; tl = .22 + .3 * w; } if (fr) { R.z = R.z * .2 + .1; R.e = .12; }
  const A = o.an || 0, a = o.at ?? 9, ez = x => x * x * (3 - 2 * x), up = Sim.clamp(a / .14, 0, 1), hit = Sim.clamp((a - .12) / .09, 0, 1), out = 1 - ez(Sim.clamp((a - .28) / .27, 0, 1)), back = x => 1 + 2.6 * (x - 1) ** 3 + 1.6 * (x - 1) ** 2, U = ez(up) * (1 - hit) * out, H = back(hit) * out, B = Math.min(1, Math.max(U, H)), mix = (P, z, e, x, f) => { P.z += (z - P.z) * f; P.e += (e - P.e) * f; P.x += (x - P.x) * f; };
  if (A === 1 && a < .55) { by += .03 * U - .05 * H; lean += .05 * U - .07 * H;
    if (k === 8) { mix(R, 2.5 * U + .95 * H, .9 * U + .05 * H, -.15, B); mix(L, .7, 1.2, .3, B * .7); ty = -.5 * U + .7 * H; lean += .12 * U - .36 * H; by -= .05 * H; }
    else if (k === 10) { mix(R, 1.52, .02, .06, Math.max(ez(up) * out, H)); mix(L, 1.25, .75, -.45, B); ty = .25 * B; lean += .10 * H; by -= .015 * H; R.z += .22 * H * out; }
    else
    if (k === 1) { mix(L, 1.42, .05, .22, B); mix(R, 1.15 * U + .5 * H, 1.9 * U + .9 * H, -.35, B); ty = -.55 * B; hy = .5 * B; lk = 1; }
    else if (stf) { mix(R, 2.1 * U + 1.15 * H, .5 * U + .1 * H, -.2, B); mix(L, .9, .9, .1, B * .6); ty += .3 * U - .4 * H; lean -= .16 * H; lk = 1 - .45 * H; }
    else if (k === 6 || k === 7) { const v = o.alt; if (v) { mix(R, 2.5 * U + .55 * H, .9 * U + .05 * H, -.2 * U + .55 * H, B); ty = -.55 * U + .8 * H; } else { mix(R, -.5 * U + 1.5 * H, 1.4 * U, .5 * U - .5 * H, B); ty = .5 * U - .8 * H; } mix(L, -.3, .7, -.4, B * .7); lean -= .2 * H; by -= .05 * H; }
    else if (k === 5) { mix(R, 2.2 * U + 1.0 * H, .7 * U + .1 * H, .25, B); mix(L, 1.8 * U + 1.1 * H, .8, .75, B); tl += (1.0 * U - 2.0 * H); lean += .16 * U - .42 * H; ty = -.35 * U + .45 * H; by -= .06 * H; lk = 1; }
    else if (k === 4) { R.z += .1 * U + .42 * H; ty += .1 * H; lean += .12 * H; by -= .04 * H; }
    else { const r = o.alt, P = r ? R : L, q = r ? 1 : -1; if (big) { mix(P, -.75 * U + 1.55 * H, 1.5 * U + .15 * H, -q * (.1 * U + .35 * H), B); ty = q * (-.45 * U + .6 * H); lean -= .22 * H; } else { mix(P, 2.35 * U + .75 * H, .8 * U + .1 * H, -q * (-.35 * U + .75 * H), B); ty = q * (-.5 * U + .75 * H); lean -= .2 * H; by -= .05 * H; lk = .15; } }
  }
  if (A >= 2 && a < .75) {
    if (k === 8 && A === 2) { mix(R, .3 * U + 1.5 * H, 1.2 * U, .25, B); ty = -.55 * U + .35 * H; lean -= .30 * H; }
    else if (k === 8 && A === 3) { mix(L, 1.1, 1.7, -.5, 1); mix(R, 1.0, 1.8, .5, 1); lean = -.45; by -= .16; hz = -.2; }
    else if (k === 10 && (A === 2 || A === 3)) { mix(R, 1.52, .02, .06, Math.max(ez(up) * out, H)); mix(L, 1.25, .75, -.45, B); ty = .25 * B; lean += .22 * H; }
    else if (k === 10 && A === 4) { mix(L, .8 * U - .9 * H, 1.5 * U + .3, -.3, B); ty = .5 * U - .6 * H; lean += .15 * H; }
    else if (k === 10 && A === 5) { mix(L, .4, 1.8, -.4, 1); mix(R, .4, 1.8, .4, 1); lean = -.85; by -= .30; hz = -.6; }
    else
    if (k === 5 && A === 4) { mix(R, 2.5 * U + .75 * H, .5 * U, .3, B); mix(L, 2.4 * U + .8 * H, .4, .7, B); tl += 1.1 * U - 2.35 * H; lean += .3 * U - .62 * H; by += .1 * U - .16 * H; lk = 1; }
    else if (k === 5 && A === 3) { mix(L, .9, 1.5, .5, 1); lean = -.1 - .4 * H; ty = -.7; tl = .9; lk = 1; }
    else if (k === 6 && A === 2) { mix(R, -.6 * U + 1.55 * H, 1.7 * U, -.1, B); mix(L, -.6 * H, .5, -.5, B); ty = .6 * U - .75 * H; lean -= .05 * U + .32 * H; by -= .08 * H; }
    else if ((k === 6 || k === 7) && A === 3) { mix(L, 1.5, .1, -.1, B); mix(R, -.4, .6, .3, B); ty = -.5 * B; lean -= .1 * B; }
    else if (k === 7 && A === 2) { mix(L, 2.1 * U + 1.2 * H, .6 * U, -.2, B); ty = -.5 * U + .5 * H; lean -= .15 * H; }
    else if (k === 5 && A === 2) { mix(R, 1.5, .6, .1, B); tl += .5 * B; lk = 1; }
    else if (A === 5 || (big && A === 4) || (fr && A === 5)) { mix(L, 2.75 * U + .9 * H, .3, -.3 * U, B); mix(R, 2.75 * U + .9 * H, .3, .3 * U, B); by += .1 * U - .1 * H; lean += .22 * U - .38 * H; if (k === 1) { mix(L, 1.42, .05, .22, B); mix(R, 1.2, 2 * U + .5 * H, -.4, B); ty = -.55 * B; lean = 0; } lk = 1; }
    else if (A >= 6 || A === 3) { mix(L, .5, .9, -.75, B); mix(R, .5, .9, .75, B); by += .07 * B; lean += .14 * B; }
    else if (k === 1) { mix(L, 1.42, .05, .22, B); mix(R, 1.2, 2 * U + .6 * H, -.4, B); ty = -.55 * B; hy = .5 * B; lk = 1; }
    else if (fr) { R.z += .25 * U + .45 * H; lean += .16 * H; mix(L, 1.2 * H + 1.9 * U, .5, 0, A === 4 ? B : 0); }
    else { mix(R, -.5 * U + 1.6 * H, 1.3 * U + .05 * H, -.15, B); mix(L, .6, 1.1, .1, B * .7); ty += .5 * U - .6 * H; lean -= .2 * H; lk = stf ? 1 - .4 * H : .1; }
  }
  if (o.dash) { lean = -.5; if (k === 5) { mix(L, 1, 1.7, .45, 1); mix(R, -.5, .5, .1, 1); ty = -.8; } else { mix(L, -.9, .3, -.2, 1); mix(R, -.9, .3, .2, 1); } j.legL.rotation.z = .7; j.legR.rotation.z = -.5; } if (o.stun) { hy = Math.sin(t * 6) * .35; hz = -.25 + Math.sin(t * 12) * .06; mix(L, .1, .1, .1, .8); mix(R, .1, .1, -.1, .8); lean = -.12; rx = Math.sin(t * 5) * .06; }
  if (o.spin) { L.z = 1.35; R.z = 1.5; L.x = R.x = 0; L.e = .15; R.e = .1; lean = -.12; ty = 0; }
  j.root.position.y = j.root.userData.p.y + by; j.root.rotation.x = rx; j.chest.rotation.set(0, ty, lean); j.head.rotation.set(0, hy - ty * .7, hz); j.armL.rotation.set(L.x, 0, L.z); j.armR.rotation.set(R.x, 0, R.z); j.foreL.rotation.z = L.e; j.foreR.rotation.z = R.e; if (k === 1) { lockHand(j, 'L', lk); } if (stf) lockHand(j, 'R', lk); if (k === 10) lockHand(j, 'R', 1, .04 + (A && A < 4 && a < .5 ? .25 * H : -.25 * (1 - B))); if (k === 5) lockHand(j, 'R', o.spin ? 1 : lk, o.dash ? 1 : o.spin ? 0 : tl); if (k === 6 || k === 7) lockHand(j, 'R', .7 * (1 - B), k === 6 ? -.35 : -.25); if (k === 3) { lockHand(j, 'L', .75 * (1 - B)); lockHand(j, 'R', .75 * (1 - B)); }
  const fl = Math.sin(t * 7), v = Math.min(1, sp / 6); if (j.cape && k === 7) j.cape.rotation.set(Math.sin(t * 2.6) * .22, Math.sin(t * 1.9) * .3, .15 + Math.sin(t * 2.1) * .12 + .35 * v * w); else if (j.cape) j.cape.rotation.set(k === 10 ? 0 : Math.sin(t * 3) * .03  , k === 10 ? 0 : -ty * .5, k === 10 ? Math.sin(t * 2.2) * .03 - .05 * w * fl : -.04 - .55 * v * w + fl * .05 * (w + .25) - (o.dash ? .5 : 0)); if (j.hair) { if (j.wingL) { const fq = o.dash || A >= 2 && a < .7 ? 16 : 5 + 7 * w, f = Math.sin(t * fq) * (.20 + .14 * w) + .12; j.wingL.rotation.set(0, -f, 0); j.wingR.rotation.set(0, f, 0); } if (k === 2) j.hair.rotation.set(Math.sin(t * 5) * .06, 0, .35 * w * v + Math.sin(t * 6.5) * .05); else j.hair.rotation.set(Math.sin(t * 4) * .08, 0, -.1 - .6 * w * v + fl * .08); } if (j.extra) j.extra.rotation.set(fl * .12, Math.sin(t * 4.3) * .22, .55 * id - .1 + Math.sin(t * 5.2) * .14);
  blendPose(m, dt, o.dash || o.spin || (A === 1 && a > .11 && a < .26) || (A >= 2 && a > .1 && a < .28));
}
/* Minions */
function poseMinion(m, wk, t) {
  if (m.f.anim) return Fig.poseMinionAnim(m, t);
  const j = m.f.j, s = Math.sin(m.ph) * m.wk, a = m.at, u = a < .16 ? a / .16 : Math.max(0, 1 - (a - .16) / .24), st = a < .16; if (m.r < 2) { if (j.legL) { j.legL.rotation.z = s * .75; j.legR.rotation.z = -s * .75; } j.armL.rotation.z = -s * .35; j.armR.rotation.z = s * .3 + (a < .4 ? (st ? 1.5 * u : -.55 * u) : 0); j.root.rotation.x = s * .07; j.head.rotation.set(Math.sin(t * 2.2 + m.id) * .05 - s * .07, a < .4 ? 0 : Math.sin(t * .9 + m.id) * .16, a < .4 ? -.12 * u : 0); j.root.position.y = j.root.userData.p.y + Math.abs(s) * .05 + (m.r === 1 ? .05 + Math.sin(t * 2.6 + m.id) * .03 : 0); }
  else if (m.r === 2) { j.legL.rotation.y = s * .2; j.legR.rotation.y = -s * .2; j.legL.rotation.x = Math.max(0, Math.cos(m.ph)) * -.12 * m.wk; j.legR.rotation.x = Math.max(0, -Math.cos(m.ph)) * -.12 * m.wk; j.gun.position.x = j.gun.userData.p.x - (a < .4 ? .2 * u : 0); j.gun.rotation.z = a < .4 ? .14 * u : 0; j.head.rotation.y = Math.sin(t * 1.3 + m.id) * .12; j.root.position.y = j.root.userData.p.y + Math.sin(t * 2.4 + m.id) * .012; }
  else { j.head.position.x = j.head.userData.p.x - (a < .3 ? .09 * u : 0); j.head.rotation.z = a < .3 ? .1 * u : Math.sin(t * 3 + m.id) * .02; }
}
function building(n, team, y, r, h, cl) { const g = new THREE.Group(), tx = Fig.data[n + '_' + team].tex, mat = tx ? Fig.matT('#8a7a70', tx) : Fig.mat('#fff0dd'), m = new THREE.Mesh(Fig.geom(n + '_' + team), mat); m.castShadow = m.receiveShadow = true; g.add(m); if (tx) { mat.color.set('#ded6d0'); mat.envMapIntensity = .5; mat.metalness = .55; } const l = ['#dff4ff', '#fff0cf'][team], d = ['#2f8df0', '#ff6a2c'][team], a = [P('oct', [r], l, [0, 0, 0], [0, 0, 0], [1, 1.75, 1], d)]; for (let i = 0; i < cl; i++) { const q = i * TAU_ / cl; a.push(P('oct', [r * .3], l, [Math.cos(q) * r * 1.6, (i % 2 ? .35 : -.35) * r, Math.sin(q) * r * 1.6], [0, q, .3], [1, 1.9, 1], d)); } const o = new THREE.Mesh(merge(a), glowMat); o.position.y = y; g.add(o); g.userData = { orb: o, mat, body: m, h }; return g; }
const TAU_ = Math.PI * 2, nexusModel = t => building('nexus', t, 2.05, .6, 3.3, 5);

/* Flugkörper nach Art (k) */
const SHOTGEO = {};
function shotGeo(k, team) {
  const id = k * 2 + team; if (SHOTGEO[id]) return SHOTGEO[id]; const t = TEAMCSS[team], hor = [0, 0, -1.5708]; let a;
  switch (k) {
    case 0: a = [P('ico', [.15, 1], t)]; break; case 1: a = [P('sph', [.22, 10, 8], '#ffd9a0')]; break; case 2: a = [P('oct', [.34], '#fff2d6', [0, 0, 0], [0, 0, 0], [1.5, 1, 1]), P('ico', [.36, 1], t, [-.12, 0, 0])]; break;
    case 3: a = [P('cyl', [.03, .03, .8, 5], '#ffe9b8', [0, 0, 0], hor), P('cone', [.09, .24, 5], '#e6fbff', [.48, 0, 0], hor)]; break; case 4: a = [P('ico', [.18, 1], '#ffd060'), P('cone', [.15, .5, 7], '#ff7a2e', [-.26, 0, 0], [0, 0, 1.5708])]; break;
    case 5: a = [P('cyl', [.08, .08, .3, 7], '#f5efe0', [0, 0, 0], hor), P('cone', [.09, .16, 7], '#ff8a4a', [.22, 0, 0], hor)]; break;
    case 6: a = [P('tor', [.3, .1, 7, 12, 4.4], '#ffd08a', [.2, 0, 0], [1.57, 2.4, 0]), P('ico', [.2], '#ffb052')]; for (let i = 1; i < 6; i++) a.push(P('tor', [.13, .045, 6, 10], '#c98f4a', [-i * .3, 0, 0], [i % 2 * 1.57, 0, 0])); break;
    case 7: a = [P('cyl', [.05, .05, 1.5, 6], '#e6fbff', [0, 0, 0], hor), P('cone', [.22, .5, 4], '#7fe0e6', [.9, 0, 0], hor), P('cone', [.16, .5, 4], '#4fb8c4', [-.6, 0, 0], hor)]; break;
    case 8: a = [P('cyl', [.12, .16, 2.4, 7], '#e2fff2', [0, 0, 0], hor), P('cone', [.62, 1.3, 5], '#7fe0e6', [1.6, 0, 0], hor), P('cone', [.42, .9, 5], '#45b4c4', [-.8, 0, 0], hor), P('cone', [.42, .9, 5], '#45b4c4', [-1.3, 0, 0], hor)]; break;
    case 9: a = [P('ico', [.4, 1], '#ffe08a'), P('cone', [.38, 1.1, 9], '#ff7a2e', [-.55, 0, 0], [0, 0, 1.5708], 1, '#ff4a20')]; break;
    case 10: a = [P('tor', [.4, .1, 7, 14], '#ff9a36', [0, 0, 0], [0, 1.57, 0]), P('tor', [.3, .08, 7, 14], '#ffd060', [-.3, 0, 0], [0, 1.57, 0]), P('oct', [.24], '#ffe9b0')]; break;
    case 11: a = [P('cone', [.13, .9, 4], '#f0e2ff', [.2, 0, 0], hor, [1, 1, .5]), P('box', [.08, .08, .36], '#c58aff', [-.26, 0, 0]), P('cyl', [.04, .04, .24, 5], '#8a4fd0', [-.4, 0, 0], hor)].map(g => g.scale(1.9, 1.9, 1.9)); break;
    case 12: a = [P('cyl', [.17, .17, .7, 9], '#f5efe0', [0, 0, 0], hor), P('cone', [.18, .36, 9], '#ff6a4a', [.52, 0, 0], hor), P('box', [.2, .5, .05], '#e3c13d', [-.3, 0, 0]), P('box', [.2, .05, .5], '#e3c13d', [-.3, 0, 0])]; break;
    case 15: a = [P('cone', [.85, 2.1, 12], '#bff4f8', [0, .1, 0], [3.1416, 0, 0], 1, '#4fb8c8'), P('tor', [.8, .09, 5, 18], '#ffffff', [0, .85, 0], [1.4, 0, .1]), P('tor', [.55, .08, 5, 18], '#e2fbff', [0, .3, 0], [1.7, 0, -.1]), P('tor', [.32, .07, 5, 16], '#ffffff', [0, -.25, 0], [1.4, 0, .15])]; break;
    case 16: a = [P('tor', [.5, .11, 6, 20], '#e8a040', [0, 0, 0], [1.57, 0, 0]), P('tor', [.3, .05, 5, 18], '#7dffe6', [0, 0, 0], [1.57, 0, 0]), P('ico', [.14], '#d9fff6')]; for (let i = 0; i < 8; i++) { const q = i * .785; a.push(P('box', [.2, .16, .17], '#e8a040', [Math.cos(q) * .64, 0, Math.sin(q) * .64], [0, -q, 0])); } break;
    case 17: a = []; for (let i = 0; i < 9; i++) { const q = (i - 4) * .30, h = .95 - Math.abs(i - 4) * .11; a.push(P('sph', [.42, 9, 7], '#d8fbff', [.35 - Math.abs(i - 4) * .11, h * .35, q], [0, 0, 0], [.8, h * 1.5, .75], '#2f9cc0'), P('sph', [.17, 7, 6], '#ffffff', [.55 - Math.abs(i - 4) * .11, h * .95, q], [0, 0, 0], [1.3, .7, 1])); } break;
    case 18: a = [P('tor', [.2, .07, 6, 14, 3.7], '#fff3c0', [0, 0, 0], [1.57, 1.3, 0]), P('ico', [.1, 1], '#ffffff', [.02, 0, 0])]; break;
    case 19: a = [P('cone', [.07, .78, 5], '#ffe6c4', [.18, 0, 0], hor, 1, '#8a4a34'), P('cone', [.06, .24, 5], '#6b4636', [-.3, 0, 0], [0, 0, 1.5708])]; break;
    case 20: a = [P('ico', [.17, 1], '#f6ffd8')]; break;
    default: a = [P('sph', [.1, 8, 6], '#ffe08a')];
  }
  return SHOTGEO[id] = merge(a);
}
