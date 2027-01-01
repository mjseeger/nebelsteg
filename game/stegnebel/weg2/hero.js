/* Weg 2: Meshy-Modell, in Blender geriggt, animiert und ausgegeben; Cel-Shader, Federn und Waffen hier. */
(function () {
  'use strict';
  const T = THREE, V = (x, y, z) => new T.Vector3(x, y, z), clamp = T.MathUtils.clamp;
  const raw = s => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a.buffer; };
  const U = { uInk: { value: new T.Color('#2a1a16') } };
  const texOf = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => { const t = new T.Texture(i); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; t.needsUpdate = true; ok(t); }; i.onerror = no; i.src = src; });
  function geo(o, face) {
    const g = new T.BufferGeometry(), p = new Float32Array(raw(o.p)), n8 = new Int8Array(raw(o.n)), n = new Float32Array(n8.length); for (let i = 0; i < n.length; i++) n[i] = n8[i] / 127;
    const hull = n.slice();
    /* Gesicht und Haar: Normalen Richtung Kugel glätten, das gibt ruhige Anime-Schatten */
    if (face) for (let i = 0; i < p.length; i += 3) { const x = p[i] - .0, y = p[i + 1] - 1.98, z = p[i + 2], f = clamp((y + .2) / .08, 0, 1) * clamp((x - .02) / .08, 0, 1) * clamp((.27 - Math.abs(z)) / .05, 0, 1) * clamp((.24 - y) / .05, 0, 1) * (y > .03 ? .42 : .75); if (f > 0) { const l = Math.hypot(x + .05, y, z) || 1; let a = n[i] * (1 - f) + (x + .05) / l * f, b = n[i + 1] * (1 - f) + y / l * f, c = n[i + 2] * (1 - f) + z / l * f; const q = Math.hypot(a, b, c) || 1; n[i] = a / q; n[i + 1] = b / q; n[i + 2] = c / q; } }
    g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('normal', new T.BufferAttribute(n, 3)); g.setAttribute('aHull', new T.BufferAttribute(hull, 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(raw(o.u)), 2)); g.setIndex(new T.BufferAttribute(new Uint32Array(raw(o.i)), 1));
    if (o.j) { g.setAttribute('skinIndex', new T.BufferAttribute(new Uint8Array(raw(o.j)), 4)); g.setAttribute('skinWeight', new T.BufferAttribute(new Uint8Array(raw(o.w)), 4, true)); }
    return g;
  }
  const VS = `#include <common>
#include <skinning_pars_vertex>
varying vec2 vU; varying vec3 vN; varying vec3 vP;
void main(){ vU=uv; vec3 objectNormal=normal; vec3 transformed=position;
#include <skinbase_vertex>
#include <skinnormal_vertex>
#include <skinning_vertex>
vN=normalize(normalMatrix*objectNormal); vec4 mv=modelViewMatrix*vec4(transformed,1.); vP=mv.xyz; gl_Position=projectionMatrix*mv; }`;
  const FS = `uniform sampler2D map; uniform float uGlow; uniform float uFlash; uniform float uLift; uniform float uProp; varying vec2 vU; varying vec3 vN; varying vec3 vP;
void main(){ vec3 c=texture2D(map,vU).rgb; vec3 n=normalize(vN); if(!gl_FrontFacing) n=-n; vec3 v=normalize(-vP);
  float lu=dot(c,vec3(.3,.59,.11)); c=mix(vec3(lu),c,1.42); c=max(c,0.); c=pow(c,vec3(uLift));
  vec3 L=normalize(vec3(-.42,.72,.62)); float d=dot(n,L)*.5+.5;
  float a=smoothstep(.47,.505,d), b=smoothstep(.80,.84,d);
  vec3 sh=c*mix(vec3(.46,.36,.50),vec3(.66,.58,.74),smoothstep(.15,.6,lu));
  vec3 o=mix(sh,c*1.06,a); o+=c*.10*b; float wh=smoothstep(.62,.85,lu)*(1.-smoothstep(.08,.2,max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b)))); o=mix(o,mix(vec3(.50,.50,.62),vec3(.90,.91,.89),a)*pow(lu,1.6)+vec3(.05)*b,wh*.85*(1.-uProp));
  float fr=1.-max(dot(n,v),0.); float rim=smoothstep(.62,.74,fr)*smoothstep(-.1,.5,n.y*.75+n.x*.45); o+=(c*.6+vec3(.035,.04,.028))*rim;
  float lime=smoothstep(.16,.34,c.g-c.b)*smoothstep(.0,.10,c.g-c.r*mix(.93,.80,uProp))*smoothstep(mix(.22,.42,uProp),mix(.42,.56,uProp),c.g); vec3 g=vec3(.42,.95,.05)*(.45+.75*smoothstep(.1,.75,lu)); o=mix(o,mix(c,g,.82)*(.88+min(uGlow,2.)*.22),lime);
  o=mix(o,vec3(1.),uFlash); gl_FragColor=vec4(o,1.);
  #include <colorspace_fragment>
}`;
  const IVS = `#include <common>
#include <skinning_pars_vertex>
attribute vec3 aHull; uniform float uPx; uniform vec2 uRes; varying vec2 vU;
void main(){ vU=uv; vec3 objectNormal=aHull; vec3 transformed=position;
#include <skinbase_vertex>
#include <skinnormal_vertex>
#include <skinning_vertex>
vec4 p=projectionMatrix*modelViewMatrix*vec4(transformed,1.); vec3 n=normalize(normalMatrix*objectNormal); vec2 s=normalize(n.xy+1e-5); p.xy+=s*uPx*2./uRes*p.w; p.z+=.0006*p.w; gl_Position=p; }`;
  const IFS = `uniform sampler2D map; uniform vec3 uInk; varying vec2 vU; void main(){ vec3 c=texture2D(map,vU).rgb; gl_FragColor=vec4(uInk*.55+c*.16,1.);
  #include <colorspace_fragment>
}`;
  const ease = t => t * t * (3 - 2 * t);
  window.Weg2 = { async make() {
    const D = window.Weg2Daten, [th, ts, tb] = await Promise.all([texOf(D.hero.t), texOf(D.stab.t), texOf(D.besen.t)]);
    const root = new T.Group(), inner = new T.Group(); root.add(inner); const inks = [], mats = [], res = new T.Vector2(1280, 720); let px = 1.3;
    const mat = (map, lift, glow, pr = 0) => { const m = new T.ShaderMaterial({ uniforms: { map: { value: map }, uGlow: { value: glow }, uFlash: { value: 0 }, uLift: { value: lift }, uProp: { value: pr } }, vertexShader: VS, fragmentShader: FS, side: T.DoubleSide }); m.g0 = glow; mats.push(m); return m; };
    const ink = map => { const m = new T.ShaderMaterial({ uniforms: { map: { value: map }, uInk: U.uInk, uPx: { value: px }, uRes: { value: res } }, vertexShader: IVS, fragmentShader: IFS, side: T.BackSide }); inks.push(m); return m; };
    /* Skelett */
    const bones = D.bones.map(b => { const o = new T.Bone(); o.name = b[0]; o.position.fromArray(b[2]); o.quaternion.fromArray(b[3]); return o; }); D.bones.forEach((b, i) => b[1] < 0 ? inner.add(bones[i]) : bones[b[1]].add(bones[i]));
    inner.updateMatrixWorld(true); const sk = new T.Skeleton(bones), B = {}; bones.forEach(b => B[b.name] = b);
    const gh = geo(D.hero, true), body = new T.SkinnedMesh(gh, mat(th, .80, .35)), bi = new T.SkinnedMesh(gh, ink(th)); for (const m of [body, bi]) { m.bind(sk, new T.Matrix4()); m.frustumCulled = false; inner.add(m); } body.castShadow = true;
    const prop = (o, t, lift, glow) => { const g = new T.Group(), q = geo(o), m = new T.Mesh(q, mat(t, lift, glow, 1)), i = new T.Mesh(q, ink(t)); m.castShadow = true; m.frustumCulled = i.frustumCulled = false; g.add(m, i); inner.add(g); return g; };
    const staff = prop(D.stab, ts, .85, .75), broom = prop(D.besen, tb, 1.7, .5);
    const gc = document.createElement('canvas'); gc.width = gc.height = 128; { const c = gc.getContext('2d'), r = c.createRadialGradient(64, 64, 2, 64, 64, 64); r.addColorStop(0, 'rgba(220,255,150,.95)'); r.addColorStop(.25, 'rgba(182,242,60,.5)'); r.addColorStop(1, 'rgba(120,220,20,0)'); c.fillStyle = r; c.fillRect(0, 0, 128, 128); } const gt = new T.CanvasTexture(gc);
    const glow = (par, p, s) => { const q = new T.Sprite(new T.SpriteMaterial({ map: gt, blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: .7 })); q.position.copy(p); q.scale.setScalar(s); q.s0 = s; par.add(q); return q; };
    const lantern = new T.Object3D(); lantern.position.set(0, .70, -.20); staff.add(lantern); const g1 = glow(staff, lantern.position, 1.15), g2 = glow(broom, V(0, .30, -1.0), .5);
    /* Clips */
    const CL = {}; for (const n in D.clips) { const c = D.clips[n]; CL[n] = { d: c.d, l: c.l, n: c.n, q: new Int16Array(raw(c.q)), h: new Float32Array(raw(c.h)) }; }
    const NB = bones.length, mk = () => ({ q: bones.map(b => b.quaternion.clone()), h: V(0, 0, 0) }), A = mk(), R = mk(), P = mk(), O = mk(), qa = new T.Quaternion(), qb = new T.Quaternion();
    const sample = (c, t, out) => { let f = c.l ? ((t / c.d) % 1 + 1) % 1 * (c.n - 1) : clamp(t / c.d, 0, 1) * (c.n - 1); const i = Math.min(c.n - 2, f | 0), k = f - i; for (let b = 0; b < NB; b++) { const o = (i * NB + b) * 4, e = o + NB * 4; qa.set(c.q[o], c.q[o + 1], c.q[o + 2], c.q[o + 3]).normalize(); qb.set(c.q[e], c.q[e + 1], c.q[e + 2], c.q[e + 3]).normalize(); out.q[b].slerpQuaternions(qa, qb, k); } const h = c.h; out.h.set(h[i * 3] + (h[i * 3 + 3] - h[i * 3]) * k, h[i * 3 + 1] + (h[i * 3 + 4] - h[i * 3 + 1]) * k, h[i * 3 + 2] + (h[i * 3 + 5] - h[i * 3 + 2]) * k); };
    const mix = (a, b, k, o) => { for (let i = 0; i < NB; i++) o.q[i].slerpQuaternions(a.q[i], b.q[i], k); o.h.lerpVectors(a.h, b.h, k); }, copy = (a, o) => { for (let i = 0; i < NB; i++) o.q[i].copy(a.q[i]); o.h.copy(a.h); };
    /* Federn für Schal, Zipfel und Umhangzipfel */
    const SP = D.bones.map((b, i) => [b[0], i]).filter(b => /^(Zipfel|Schal|Blatt)/.test(b[0])).map(([n, i]) => { const b = bones[i], ch = D.bones.findIndex(q => q[1] === i), len = ch >= 0 ? V(...D.bones[ch][2]) : V(0, n[0] === 'S' ? .2 : .15, 0); return { b, rq: b.quaternion.clone(), ax: len.clone(), k: n[0] === 'Z' ? 150 : n[0] === 'S' ? 46 : 70, c: n[0] === 'Z' ? 9 : 6.5, g: n[0] === 'Z' ? 0 : n[0] === 'S' ? 5 : 3, max: n[0] === 'Z' ? .5 : n[0] === 'S' ? .75 : .6, p: null, v: V(0, 0, 0), scarf: n[0] === 'S' }; });
    const w0 = V(), w1 = V(), w2 = V(), w3 = V(), wq = new T.Quaternion(), wq2 = new T.Quaternion(), dq = new T.Quaternion(), idq = new T.Quaternion();
    const springs = dt => { const h = Math.min(dt, .033), fw = w3.set(1, 0, 0).transformDirection(inner.matrixWorld).clone(); for (const s of SP) { const pb = s.b.parent; pb.updateWorldMatrix(false, false); s.b.quaternion.copy(s.rq); s.b.updateWorldMatrix(false, false); const o = w0.setFromMatrixPosition(s.b.matrixWorld), t = w1.copy(s.ax).applyMatrix4(s.b.matrixWorld), L = t.distanceTo(o); if (!s.p || s.p.distanceTo(t) > 2.2) { s.p = t.clone(); s.v.set(0, 0, 0); }
      const ac = w2.subVectors(t, s.p).multiplyScalar(s.k); ac.y -= s.g; s.v.addScaledVector(ac, h); s.v.multiplyScalar(Math.exp(-s.c * h)); s.p.addScaledVector(s.v, h);
      const a = t.clone().sub(o).normalize(), d = s.p.clone().sub(o).normalize(); if (s.scarf) { const inw = d.dot(fw) - a.dot(fw); if (inw < -.03) d.addScaledVector(fw, -inw - .03).normalize(); }
      dq.setFromUnitVectors(a, d); const an = 2 * Math.acos(clamp(Math.abs(dq.w), 0, 1)); if (an > s.max) { dq.copy(idq.identity().slerp(dq, s.max / an)); d.copy(a).applyQuaternion(dq); } s.p.copy(o).addScaledVector(d, L);
      pb.getWorldQuaternion(wq); wq2.copy(wq).invert().multiply(dq).multiply(wq); s.b.quaternion.premultiply(wq2); s.b.updateWorldMatrix(false, true); } };
    /* Stab: folgt der Hand, je nach Clip aufgerichtet. [Gewicht, Richtung, Seite der Laterne] */
    const AIM = { idle: [1, V(.10, 1, .05), V(.8, 0, .7)], run: [.8, V(-.35, 1, .35), V(1, 0, .2)], q: [.15, V(.6, .8, 0), V(1, 0, 0)], w: [.8, V(.25, 1, .1), V(1, 0, 0)], e: [1, V(.62, 1, .25), V(1, 0, .1)], r: [.8, V(.12, 1, 0), V(1, 0, 0)], hit: [.6, V(-.3, 1, .3), V(1, 0, .4)], death: [.1, V(1, .2, .3), V(0, 0, 1)], victory: [.75, V(.1, 1, .15), V(1, 0, .4)] };
    const up = V(0, 1, 0), lan = V(1, 0, 0), m4 = new T.Matrix4(), e1 = V(), e2 = V(), e3 = V(), inv = new T.Matrix4(); let aw = 1;
    const local = (b, o) => o.setFromMatrixPosition(b.matrixWorld).applyMatrix4(inv);
    const BR = { idle: [V(-.62, 1.32, -.30), new T.Euler(.0, -.95, .42)], run: [V(-.75, 1.25, -.25), new T.Euler(0, -1.35, .2)], e: [V(.30, 1.05, 0), new T.Euler(0, -Math.PI / 2, 0)] }, bp = BR.idle[0].clone(), bq = new T.Quaternion().setFromEuler(BR.idle[1]), tq = new T.Quaternion();
    let cur = null, ct = 0, bl = 1, time = 0, rt = 0, rw = 0, lie = 0, flash = 0;
    const hero = { root, lantern, busy: false, height: 2.4, clips: Object.keys(CL), holdDeath: false, stats: { tris: D.hero.nt + D.stab.nt + D.besen.nt, bones: NB },
      setOutline(p) { px = p; for (const m of inks) m.uniforms.uPx.value = p; inner.traverse(o => { if (o.material && inks.includes(o.material)) o.visible = p > 0; }); }, setFlash(f) { flash = f; }, setResolution(w, h) { res.set(w, h); },
      play(n) { if (n === 'idle') { copy(O, P); bl = 0; cur = null; hero.busy = false; return; } if (!CL[n] || CL[n].l) return; copy(O, P); bl = 0; cur = n; ct = 0; lie = 0; hero.busy = true; },
      update(dt, o) { o = o || {}; dt = Math.min(dt, .1); time += dt; const sp = o.speed || 0, mv = o.moving ?? sp > .1; rw += ((mv ? 1 : 0) - rw) * (1 - Math.exp(-dt * 12)); rt += dt * clamp(sp / 4.2, .55, 1.5);
        sample(CL.idle, time, A); if (rw > .01) { sample(CL.run, rt, R); mix(A, R, ease(clamp(rw, 0, 1)), A); }
        if (cur) { const c = CL[cur]; ct += dt; if (ct >= c.d) { if (cur === 'death' && (hero.holdDeath || (lie += dt) < 1) && !mv) ct = c.d; else { copy(O, P); bl = 0; cur = null; hero.busy = false; } } if (cur) { sample(CL[cur], ct, R); if (mv && (cur === 'q' || cur === 'w' || cur === 'hit')) { for (let i = 0; i < NB; i++) if (/UpLeg|Leg|Foot|Toe/.test(bones[i].name)) R.q[i].copy(A.q[i]); R.h.copy(A.h); } copy(R, A); } }
        bl = Math.min(1, bl + dt / (cur === 'e' ? .07 : .12)); if (bl < 1) mix(P, A, ease(bl), O); else copy(A, O);
        for (let i = 0; i < NB; i++) bones[i].quaternion.copy(O.q[i]); bones[0].position.copy(O.h);
        root.updateMatrixWorld(true); springs(dt); inv.copy(inner.matrixWorld).invert();
        /* Stab */
        const nm = cur || (rw > .5 ? 'run' : 'idle'), a = AIM[nm], kk = 1 - Math.exp(-dt * (cur === 'q' ? 40 : 16)); aw += (a[0] - aw) * kk; up.lerp(e1.copy(a[1]).normalize(), kk).normalize(); lan.lerp(a[2], kk);
        const ix = local(B.RightHandIndex1, e1), pk = local(B.RightHandPinky1, e2), ha = ix.clone().sub(pk).normalize(); if (ha.y < -.2 && nm !== 'q' && nm !== 'death') ha.negate(); const grip = local(B.RightHandMiddle2, e3).clone().lerp(pk.add(ix).multiplyScalar(.5), .45), u = ha.lerp(up, aw).normalize(), z = lan.clone().addScaledVector(u, -lan.dot(u)).normalize().negate(), x = u.clone().cross(z).normalize(); m4.makeBasis(x, u, z); staff.quaternion.setFromRotationMatrix(m4); staff.position.copy(grip).addScaledVector(u, -.24);
        /* Besen */
        const br = BR[cur === 'e' ? 'e' : rw > .5 ? 'run' : 'idle'], kb = 1 - Math.exp(-dt * (cur === 'e' ? 45 : 7)); e1.copy(br[0]); if (cur !== 'e') e1.y += Math.sin(time * 1.9) * .05; bp.lerp(e1, kb); bq.slerp(tq.setFromEuler(br[1]), kb); broom.position.copy(bp); broom.quaternion.copy(bq); broom.visible = cur !== 'death';
        const pu = .5 + .5 * Math.sin(time * 2.6), boost = cur === 'w' || cur === 'r' || cur === 'q' ? .6 : 0; for (const m of mats) { m.uniforms.uGlow.value = m.g0 * (1 + .25 * pu + boost); m.uniforms.uFlash.value = flash; } g1.scale.setScalar(g1.s0 * (1 + .08 * pu + boost * .5)); g2.scale.setScalar(g2.s0 * (1 + .1 * pu)); } };
    hero.update(0, {}); return hero;
  } };
})();
