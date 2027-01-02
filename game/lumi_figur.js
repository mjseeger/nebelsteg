/* Weg 2: Meshy-Modell, in Blender geriggt, animiert und ausgegeben; Cel-Shader, Federn und Waffen hier. */
(function () {
  'use strict';
  const T = THREE, V = (x, y, z) => new T.Vector3(x, y, z), clamp = T.MathUtils.clamp;
  const raw = s => { const b = atob(s), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a.buffer; };
  const U = { uInk: { value: new T.Color('#2a1a16') } };
  const ck = new Map(), merk = (k, f) => { if (!ck.has(k)) ck.set(k, f()); return ck.get(k); };
  const texOf = src => merk(src, () => new Promise((ok, no) => { const i = new Image(); i.onload = () => { const t = new T.Texture(i); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; t.needsUpdate = true; ok(t); }; i.onerror = no; i.src = src; }));
  const geo = (o, face, teil, pv) => merk((teil ? 't' : 'g') + o.nt + '_' + o.nv, () => { const g = geo0(o, face, teil); if (pv) g.translate(-pv.x, -pv.y, -pv.z); return g; });
  function geo0(o, face, teil) {
    const g = new T.BufferGeometry(), p = new Float32Array(raw(o.p)), n8 = new Int8Array(raw(o.n)), n = new Float32Array(n8.length); for (let i = 0; i < n.length; i++) n[i] = n8[i] / 127;
    const hull = n.slice();
    /* Gesicht und Haar: Normalen Richtung Kugel glätten, das gibt ruhige Anime-Schatten */
    if (face) for (let i = 0; i < p.length; i += 3) { const x = p[i] - .0, y = p[i + 1] - 1.98, z = p[i + 2], f = clamp((y + .2) / .08, 0, 1) * clamp((x - .02) / .08, 0, 1) * clamp((.27 - Math.abs(z)) / .05, 0, 1) * clamp((.24 - y) / .05, 0, 1) * (y > .03 ? .42 : .75); if (f > 0) { const l = Math.hypot(x + .05, y, z) || 1; let a = n[i] * (1 - f) + (x + .05) / l * f, b = n[i + 1] * (1 - f) + y / l * f, c = n[i + 2] * (1 - f) + z / l * f; const q = Math.hypot(a, b, c) || 1; n[i] = a / q; n[i + 1] = b / q; n[i + 2] = c / q; } }
    g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('normal', new T.BufferAttribute(n, 3)); g.setAttribute('aHull', new T.BufferAttribute(hull, 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(raw(o.u)), 2)); g.setIndex(new T.BufferAttribute(new Uint32Array(raw(teil ? o.i2 : o.i)), 1));
    if (o.j) { g.setAttribute('skinIndex', new T.BufferAttribute(new Uint8Array(raw(o.j)), 4)); g.setAttribute('skinWeight', new T.BufferAttribute(new Uint8Array(raw(o.w)), 4, true)); }
    return g;
  }
  const VS = `#include <common>
#include <skinning_pars_vertex>
varying vec2 vU; varying vec3 vN; varying vec3 vP; varying vec3 vB;
void main(){ vU=uv; vB=position; vec3 objectNormal=normal; vec3 transformed=position;
#include <skinbase_vertex>
#include <skinnormal_vertex>
#include <skinning_vertex>
vN=normalize(normalMatrix*objectNormal); vec4 mv=modelViewMatrix*vec4(transformed,1.); vP=mv.xyz; gl_Position=projectionMatrix*mv; }`;
  const FS = `uniform sampler2D map; uniform float uGlow; uniform float uFlash; uniform float uLift; uniform float uProp; uniform sampler2D uFace; uniform float uMien; uniform vec3 uZau; uniform vec3 uTint; uniform float uOp; uniform float uSkin; uniform float uFremd; varying vec2 vU; varying vec3 vN; varying vec3 vP; varying vec3 vB;
void main(){ vec3 c=texture2D(map,vU).rgb; float auge=0.;
  if(uProp<.5 && abs(vB.z)<.099 && vB.y>1.861 && vB.y<2.009 && vB.x>.07 && vB.x<(vB.y<1.915?.17:.1425)){ vec2 f=vec2((.1-vB.z)/.2,(vB.y-1.86)/.15); vec4 g4=textureLod(uFace,vec2((f.x+uMien)/5.,f.y),0.); c=mix(c,pow(clamp(g4.rgb/max(g4.a,.004),0.,1.),vec3(2.2)),g4.a); auge=g4.a; } vec3 n=normalize(vN); if(!gl_FrontFacing) n=-n; vec3 v=normalize(-vP);
  float lu=dot(c,vec3(.3,.59,.11)); c=mix(vec3(lu),c,1.42); c=max(c,0.); c=pow(c,vec3(uLift));
  vec3 L=normalize(vec3(-.42,.72,.62)); float d=dot(n,L)*.5+.5;
  float a=smoothstep(.47,.505,d), b=smoothstep(.80,.84,d);
  vec3 sh=c*mix(vec3(.46,.36,.50),vec3(.66,.58,.74),smoothstep(.15,.6,lu));
  vec3 o=mix(sh,c*1.06,a); o+=c*.10*b; float wh=smoothstep(.62,.85,lu)*(1.-smoothstep(.08,.2,max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b)))); 
  /* Haar: Lavendelschatten, Glanzband, unter der Kapuze dunkler */
  float ha=wh*(1.-uProp)*(1.-auge)*step(1.84,vB.y); float ring=smoothstep(.030,.012,abs(vB.y-2.058-.012*sin(vB.z*95.)-.006*sin(vB.z*230.)))*smoothstep(.04,.10,vB.x); float tief=smoothstep(-.02,.11,vB.x)*(1.-.55*smoothstep(2.10,2.17,vB.y));
  vec3 hc=mix(vec3(.43,.42,.60),vec3(.80,.82,.84),a)*mix(.62,1.,tief)*pow(lu,2.2); hc=mix(hc,vec3(.52,.50,.70),.35*smoothstep(1.97,1.90,vB.y)); hc+=vec3(.26,.27,.24)*ring*a; o=mix(o,hc,ha*.95); o=mix(o,c*mix(vec3(.60,.52,.66),vec3(.97),a)+vec3(.05)*b,wh*.8*(1.-uProp)*(1.-ha)*(1.-auge));
  float fr=1.-max(dot(n,v),0.); float rim=smoothstep(.62,.74,fr)*smoothstep(-.1,.5,n.y*.75+n.x*.45); o+=(c*.6+vec3(.035,.04,.028))*rim*(1.-.8*smoothstep(.45,.75,lu));
  float lime=smoothstep(.16,.34,c.g-c.b)*smoothstep(.0,.10,c.g-c.r*mix(.93,.80,uProp))*smoothstep(mix(.22,.42,uProp),mix(.42,.56,uProp),c.g); vec3 g=uZau*(.45+.75*smoothstep(.1,.75,lu)); o=mix(o,mix(c,g,mix(.82,1.,uFremd))*(.88+min(uGlow,2.)*.22),lime);
  { vec4 diffuseColor=vec4(o,1.); ${SKIN_GLSL} o=mix(diffuseColor.rgb,o,lime); }
  o*=uTint*1.04; o=mix(o,vec3(1.),uFlash); gl_FragColor=vec4(o,uOp);
  #include <tonemapping_fragment>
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
  /* Fünf gemalte Gesichter: ruhig, Augen zu, Kampfschrei, Lachen, Schmerz */
  function gesicht() {
    const c = document.createElement('canvas'); c.width = 3200; c.height = 480; const g = c.getContext('2d'), haut = '206,183,181', ink = '#2b1a1c', P = (f, w, col) => { g.beginPath(); f(); if (w) { g.lineWidth = w; g.strokeStyle = col; g.lineCap = g.lineJoin = 'round'; g.stroke(); } else { g.fillStyle = col; g.fill(); } };
    const fleck = (x, y, rx, ry) => { g.save(); g.translate(x, y); g.scale(rx, ry); const q = g.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, `rgba(${haut},1)`); q.addColorStop(.72, `rgba(${haut},1)`); q.addColorStop(1, `rgba(${haut},0)`); g.fillStyle = q; g.fillRect(-1, -1, 2, 2); g.restore(); };
    for (let m = 0; m < 5; m++) { g.save(); g.beginPath(); g.rect(m * 640, 0, 640, 480); g.clip(); g.translate(m * 640, 0);
      for (const s of [-1, 1]) { const X = 320 + s * 172; fleck(X, 128, 138, 78); g.save(); g.translate(X, 132); g.scale(s, 1); /* +x zeigt nach außen */
        const wut = m === 2, auf = m === 0 ? 1 : m === 2 ? .92 : m === 4 ? .42 : 0;
        if (auf) { const o = 46 * auf, lid = () => { g.moveTo(-88, 14); g.bezierCurveTo(-62, -o * (wut ? .55 : .95), 6, -o * 1.32, 84, -o * .62); }, form = () => { lid(); g.bezierCurveTo(72, 20 * auf + 8, 24, 42 * auf, -26, 38 * auf); g.bezierCurveTo(-58, 35 * auf, -80, 26 * auf, -88, 14); };
          P(form, 0, '#f3f1ec'); g.save(); g.beginPath(); form(); g.clip(); P(() => { lid(); g.lineTo(84, -60); g.lineTo(-88, -60); }, 17, 'rgba(92,70,104,.42)');
          const ix = m === 4 ? 4 : -4, iy = -3; P(() => g.ellipse(ix, iy, 39, 45, 0, 0, 7), 0, '#21400e'); const q = g.createLinearGradient(0, iy - 42, 0, iy + 42); q.addColorStop(0, '#2c6412'); q.addColorStop(.45, '#6fc41d'); q.addColorStop(1, '#d9ff6a'); P(() => g.ellipse(ix, iy, 35, 41, 0, 0, 7), 0, q); P(() => g.ellipse(ix, iy - 1, 14, 20, 0, 0, 7), 0, '#12240a'); P(() => g.ellipse(ix, iy + 24, 21, 10, 0, 0, 7), 0, 'rgba(238,255,170,.75)'); P(() => g.ellipse(ix - 13 * s, iy - 17, 10, 12, 0, 0, 7), 0, '#fff'); P(() => g.ellipse(ix + 13 * s, iy + 14, 5, 6, 0, 0, 7), 0, '#fff'); g.restore();
          P(lid, 13, ink); P(() => { g.moveTo(52, -o * .98 - 4); g.quadraticCurveTo(86, -o * .78, 112, -o * .95 - 12); g.quadraticCurveTo(98, -o * .35, 76, -o * .35); }, 0, ink); P(() => { g.moveTo(66, 12 * auf + 4); g.quadraticCurveTo(34, 42 * auf, -24, 40 * auf); }, 4.5, '#7b4f4c'); P(() => { g.moveTo(-58, -o * .95 - 10); g.bezierCurveTo(-24, -o * 1.3 - 15, 26, -o * 1.35 - 15, 70, -o - 17); }, 3.5, '#a07a78'); }
        else if (m === 3) P(() => { g.moveTo(-76, 16); g.bezierCurveTo(-40, -34, 34, -38, 80, 6); g.moveTo(80, 6); g.lineTo(100, -8); }, 13, ink);
        else P(() => { g.moveTo(-82, 2); g.bezierCurveTo(-44, 34, 36, 32, 82, -2); g.moveTo(82, -2); g.lineTo(104, -2); g.moveTo(56, 15); g.lineTo(70, 27); }, 12, ink);
        P(() => { if (wut) { g.moveTo(-84, -46); g.quadraticCurveTo(-10, -84, 88, -96); } else if (m === 4) { g.moveTo(-76, -88); g.quadraticCurveTo(0, -84, 84, -62); } else { g.moveTo(-70, -80); g.quadraticCurveTo(6, -106, 88, -80); } }, 8, '#9a8b98'); g.restore();
        if (m === 3 || m === 0) { const w = g.createRadialGradient(X + s * 20, 218, 4, X + s * 20, 218, 54); w.addColorStop(0, `rgba(214,128,128,${m ? .5 : .28})`); w.addColorStop(1, 'rgba(214,128,128,0)'); P(() => g.arc(X + s * 20, 218, 54, 0, 7), 0, w); } }
      fleck(318, 384, 205, 96); fleck(318, 400, 205, 96); const my = 380;
      if (m === 2 || m === 3) { const w = m === 2 ? 44 : 50, h = m === 2 ? 46 : 36; const f = () => { g.moveTo(318 - w, my - 12); g.quadraticCurveTo(318, my - (m === 2 ? 20 : 2), 318 + w, my - 12); g.bezierCurveTo(318 + w * .8, my + h, 318 - w * .8, my + h, 318 - w, my - 12); }; P(f, 0, '#5a1f26'); g.save(); g.beginPath(); f(); g.clip(); P(() => g.ellipse(318, my + h * .78, 30, 18, 0, 0, 7), 0, '#c9686c'); P(() => { g.moveTo(318 - w, my - 22); g.lineTo(318 + w, my - 22); g.lineTo(318 + w, my - 5); g.lineTo(318 - w, my - 5); }, 0, '#fbf8f0'); for (const s of [-1, 1]) P(() => { g.moveTo(318 + s * 30, my - 8); g.lineTo(318 + s * 16, my - 8); g.lineTo(318 + s * 23, my + 12); }, 0, '#fbf8f0'); g.restore(); P(f, 5, ink); }
      else if (m === 4) P(() => { g.moveTo(284, my + 4); g.lineTo(300, my - 6); g.lineTo(318, my + 4); g.lineTo(336, my - 6); g.lineTo(352, my + 4); }, 6, '#5b2b30');
      else { P(() => { g.moveTo(280, my - 4); g.quadraticCurveTo(300, my + 8, 322, my + 2); g.quadraticCurveTo(346, my + 2, 360, my - 11); }, 6, '#5b2b30'); P(() => { g.moveTo(334, my + 2); g.lineTo(349, my - 1); g.lineTo(343, my + 15); }, 0, '#fdfaf2'); P(() => { g.moveTo(302, my + 30); g.quadraticCurveTo(318, my + 35, 334, my + 30); }, 4, 'rgba(150,104,104,.7)'); }
      g.restore(); }
    const t = new T.CanvasTexture(c); t.colorSpace = T.NoColorSpace; t.premultiplyAlpha = true; t.generateMipmaps = false; t.minFilter = T.LinearFilter; return t;
  }
  const ease = t => t * t * (3 - 2 * t);
  let TX = null; window.Weg2 = { laden() { const D = window.Weg2Daten; return Promise.all([texOf(D.hero.t), texOf(D.stab.t), texOf(D.besen.t)]).then(t => { TX = t; }); }, make() {
    const D = window.Weg2Daten, [th, ts, tb] = TX;
    const root = new T.Group(), inner = new T.Group(); root.add(inner); const inks = [], mats = [], res = new T.Vector2(1280, 720); let px = 0; const GEM = { uTint: { value: new T.Color(1, 1, 1) }, uOp: { value: 1 }, uSkin: { value: 0 } }; const zau = new T.Vector3(.42, .95, .05);
    const miene = merk('miene', gesicht), mat = (map, lift, glow, pr = 0) => { const m = new T.ShaderMaterial({ uniforms: { map: { value: map }, uGlow: { value: glow }, uFlash: { value: 0 }, uLift: { value: lift }, uProp: { value: pr }, uFace: { value: miene }, uMien: { value: 0 }, uZau: { value: zau }, uFremd: { value: 0 }, ...GEM }, vertexShader: VS, fragmentShader: FS, side: T.DoubleSide }); m.g0 = glow; mats.push(m); return m; };
    const ink = map => { const m = new T.ShaderMaterial({ uniforms: { map: { value: map }, uInk: U.uInk, uPx: { value: px }, uRes: { value: res } }, vertexShader: IVS, fragmentShader: IFS, side: T.BackSide }); inks.push(m); return m; };
    /* Skelett */
    const bones = D.bones.map(b => { const o = new T.Bone(); o.name = b[0]; o.position.fromArray(b[2]); o.quaternion.fromArray(b[3]); return o; }); D.bones.forEach((b, i) => b[1] < 0 ? inner.add(bones[i]) : bones[b[1]].add(bones[i]));
    inner.updateMatrixWorld(true); const sk = new T.Skeleton(bones), B = {}; bones.forEach(b => B[b.name] = b);
    const gh = geo(D.hero, true), body = new T.SkinnedMesh(gh, mat(th, .80, .35)), bi = new T.SkinnedMesh(gh, ink(th)); for (const m of [body, bi]) { m.bind(sk, new T.Matrix4()); m.frustumCulled = false; inner.add(m); } body.castShadow = true;
    const prop = (o, t, lift, glow, pv) => { const g = new T.Group(), q = geo(o), m = new T.Mesh(q, mat(t, lift, glow, 1)), i = new T.Mesh(q, ink(t)); m.castShadow = true; m.frustumCulled = i.frustumCulled = false; g.add(m, i); inner.add(g); if (o.i2) { const k = new T.Group(), q2 = geo(o, false, true, pv); const a = new T.Mesh(q2, m.material), b = new T.Mesh(q2, i.material); a.castShadow = true; a.frustumCulled = b.frustumCulled = false; k.add(a, b); k.position.copy(pv); g.add(k); g.teil = k; } return g; };
    const staff = prop(D.stab, ts, .85, .75, V(0, 1.06, -.06)), broom = prop(D.besen, tb, 1.7, .5, V(0, -.055, -.66));
    const gtex = fr => merk('glanz' + fr, () => { const gc = document.createElement('canvas'); gc.width = gc.height = 128; const c = gc.getContext('2d'), r = c.createRadialGradient(64, 64, 2, 64, 64, 64); r.addColorStop(0, fr ? 'rgba(240,205,255,.95)' : 'rgba(220,255,150,.95)'); r.addColorStop(.25, fr ? 'rgba(190,100,255,.5)' : 'rgba(182,242,60,.5)'); r.addColorStop(1, fr ? 'rgba(140,40,230,0)' : 'rgba(120,220,20,0)'); c.fillStyle = r; c.fillRect(0, 0, 128, 128); return new T.CanvasTexture(gc); }), gt = gtex(0);
    const glow = (par, p, s) => { const q = new T.Sprite(new T.SpriteMaterial({ map: gt, blending: T.AdditiveBlending, depthWrite: false, transparent: true, opacity: .5 })); q.position.copy(p); q.scale.setScalar(s); q.s0 = s; par.add(q); return q; };
    const lantern = new T.Object3D(); lantern.position.set(0, -.33, -.075); staff.teil.add(lantern); const g1 = glow(staff.teil, lantern.position, .95), g2 = glow(broom, V(0, .30, -1.0), .5);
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
    const AIM = { idle: [1, V(-.04, 1, .16), V(.15, 0, 1)], run: [.9, V(.42, 1, .30), V(.5, 0, 1)], q: [1, V(-.05, 1, .1), V(-.3, 0, 1)], w: [1, V(.04, 1, .05), V(.55, 0, 1)], a: [1, V(-.28, 1, .1), V(.4, 0, 1)], a2: [1, V(1.05, 1, -.12), V(.5, 0, 1)], e: [1, V(.62, 1, .25), V(1, 0, .1)], r: [.9, V(.35, 1, .1), V(1, 0, .2)], r2: [.9, V(-.05, 1, .1), V(1, 0, .2)], hit: [.6, V(-.3, 1, .3), V(1, 0, .4)], death: [.1, V(1, .2, .3), V(0, 0, 1)], victory: [.8, V(.1, 1, .15), V(.6, 0, 1)] }; let griff = -.24;
    const bob = V(0, 0, 0), bv = V(0, 0, 0), bw = V(), bl_ = V(), bd = V(), b0 = V(0, -.66, -.14).normalize(); let bobAn = false, blinz = 2, lidT = 0;
    const up = V(0, 1, 0), lan = V(1, 0, 0), m4 = new T.Matrix4(), e1 = V(), e2 = V(), e3 = V(), inv = new T.Matrix4(); let aw = 1;
    const local = (b, o) => o.setFromMatrixPosition(b.matrixWorld).applyMatrix4(inv);
    const BR = { idle: [V(-.62, 1.32, -.30), new T.Euler(.0, -.95, .42)], run: [V(-.75, 1.25, -.25), new T.Euler(0, -1.35, .2)], e: [V(.30, 1.05, 0), new T.Euler(0, -Math.PI / 2, 0)] }, bp = BR.idle[0].clone(), bq = new T.Quaternion().setFromEuler(BR.idle[1]), tq = new T.Quaternion();
    let tauch = -1, frei = 0, qd = null; { const c = D.clips.q; qd = { n: c.n, d: c.d, b: new Float32Array(raw(c.b)) }; } const fp = V(-.78, 1.42, .38), qz = V(0, 0, -1), QS = 1.35; let cur = null, ct = 0, bl = 1, time = 0, rt = 0, rw = 0, lie = 0, flash = 0;
    const hero = { root, lantern, busy: false, mats, body, GEM, get clip() { return cur; }, setT(t) { ct = t; }, zauber(a, b, c) { zau.set(a, b, c); }, height: 2.4, tauchZeit: 1.75, besen: broom,
      faerben(fr) { zau.set(...(fr ? [.66, .22, 1] : [.42, .95, .05])); for (const m of mats) m.uniforms.uFremd.value = fr ? 1 : 0; for (const g of [g1, g2]) { g.material.map = gtex(fr ? 1 : 0); g.material.needsUpdate = true; } },
      /* eigener Fisch in groß für die Ulti, gleiche Oberfläche wie der Besen */
      fisch() { if (hero.gross) return hero.gross; const g = new T.Group(), k = broom.clone(true); k.visible = true; k.position.set(0, 0, 0); k.quaternion.identity(); k.scale.setScalar(1); g.add(k); g.k = k; g.teil = k.children.find(c => c.isGroup); return hero.gross = g; }, clips: Object.keys(CL), holdDeath: false, stats: { tris: D.hero.nt + D.stab.nt + D.besen.nt, bones: NB },
      setOutline(p) { px = p; for (const m of inks) m.uniforms.uPx.value = p; inner.traverse(o => { if (o.material && inks.includes(o.material)) o.visible = p > 0; }); }, setFlash(f) { flash = f; }, setResolution(w, h) { res.set(w, h); },
      play(n) { if (n === 'idle') { copy(O, P); bl = 0; cur = null; hero.busy = false; return; } if (!CL[n] || CL[n].l) return; copy(O, P); bl = 0; cur = n; ct = 0; lie = 0; hero.busy = true; if (n === 'r') tauch = 0; else if (tauch >= 0 && n !== 'hit' && n !== 'w' && n !== 'a') { tauch = -1; } },
      update(dt, o) { o = o || {}; dt = Math.min(dt, .1); time += dt; const sp = o.speed || 0, mv = o.moving ?? sp > .1; rw += ((mv ? 1 : 0) - rw) * (1 - Math.exp(-dt * 12)); rt += dt * clamp(sp / 4.2, .55, 1.5);
        sample(CL.idle, time, A); if (rw > .01) { sample(CL.run, rt, R); mix(A, R, ease(clamp(rw, 0, 1)), A); }
        if (cur) { const c = CL[cur]; ct += dt; if (ct >= c.d) { if (cur === 'death' && (hero.holdDeath || (lie += dt) < 1) && !mv) ct = c.d; else { copy(O, P); bl = 0; cur = null; hero.busy = false; } } if (cur) { sample(CL[cur], ct, R); if (mv && cur !== 'e' && cur !== 'death') { R.q[0].copy(A.q[0]); for (let i = 0; i < NB; i++) if (/UpLeg|Leg|Foot|Toe/.test(bones[i].name)) R.q[i].copy(A.q[i]); R.h.copy(A.h); } copy(R, A); } }
        bl = Math.min(1, bl + dt / (cur === 'e' ? .07 : .12)); if (bl < 1) mix(P, A, ease(bl), O); else copy(A, O);
        for (let i = 0; i < NB; i++) bones[i].quaternion.copy(O.q[i]); bones[0].position.copy(O.h);
        root.updateMatrixWorld(true); springs(dt); inv.copy(inner.matrixWorld).invert();
        /* Stab */
        const nm = cur || (rw > .5 ? 'run' : 'idle'), a = AIM[cur === 'r' && ct > .58 ? 'r2' : cur === 'a' && ct > .15 && ct < .44 ? 'a2' : nm], kk = 1 - Math.exp(-dt * (cur === 'a' ? 30 : 16)); aw += (a[0] - aw) * kk; up.lerp(e1.copy(a[1]).normalize(), kk).normalize(); griff += ((nm === 'w' ? -.46 : -.24) - griff) * kk; lan.lerp(a[2], kk); frei += ((cur === 'q' && ct < .46 ? 1 : 0) - frei) * (1 - Math.exp(-dt * (cur === 'q' ? 26 : 12)));
        const ix = local(B.RightHandIndex1, e1), pk = local(B.RightHandPinky1, e2), ha = ix.clone().sub(pk).normalize(); if (ha.dot(up) < 0 && nm !== 'death') ha.negate(); const grip = local(B.RightHandMiddle2, e3).clone().lerp(pk.add(ix).multiplyScalar(.5), .45), u = ha.lerp(up, aw).normalize(), z = lan.clone().addScaledVector(u, -lan.dot(u)).normalize().negate(), x = u.clone().cross(z).normalize(); m4.makeBasis(x, u, z); staff.quaternion.setFromRotationMatrix(m4); staff.position.copy(grip).addScaledVector(u, griff); if (frei > .01) staff.position.lerp(fp, frei); /* beim Schlag schwebt der Stab hinter ihr */
        /* Laterne pendelt an ihrem Ring */
        { const h = Math.min(dt, .033), L = .5, g = staff.teil; staff.updateWorldMatrix(false, true); bw.setFromMatrixPosition(g.matrixWorld); if (!bobAn || bob.distanceTo(bw) > 3) { bob.copy(bw); bob.y -= L; bv.set(0, 0, 0); bobAn = true; } bl_.copy(bob); bv.y -= 24 * h; bv.multiplyScalar(Math.exp(-4.2 * h)); bob.addScaledVector(bv, h); bd.subVectors(bob, bw); if (bd.lengthSq() < 1e-6) bd.set(0, -1, 0); bd.normalize(); { const m = -.45; if (bd.y > m) { const w = Math.hypot(bd.x, bd.z) || 1e-3, f = Math.sqrt(1 - m * m) / w; bd.set(bd.x * f, m, bd.z * f); } } bd.setLength(L); bob.copy(bw).add(bd); if (h > 0) bv.subVectors(bob, bl_).divideScalar(h).clampLength(0, 14);
          bd.normalize(); staff.getWorldQuaternion(wq).invert(); bd.applyQuaternion(wq); g.quaternion.setFromUnitVectors(b0, bd); }
        /* Besen */
        const br = BR[cur === 'e' ? 'e' : rw > .5 ? 'run' : 'idle'], kb = 1 - Math.exp(-dt * (cur === 'e' ? 45 : 7)); let gr = 1, ki = -.07 - .05 * Math.sin(time * 1.9) - Math.max(0, Math.sin(time * 1.1)) ** 24 * .16 * Math.abs(Math.sin(time * 26)), weg = cur === 'death';
        if (tauch >= 0) { /* Ulti: Fisch taucht kopfüber ab und kommt später wieder hoch */ tauch += dt; const t = tauch; if (t < .42) { const k = clamp(t / .14, 0, 1), f = clamp((t - .12) / .28, 0, 1); bp.lerp(e1.set(-.35, 1.75, -.72), k * .5); bq.slerp(tq.setFromAxisAngle(e2.set(1, 0, 0), -Math.PI / 2), .12 + k * .45); bp.y = bp.y * (1 - f * f) - 1.6 * f * f; ki = -.5; } else if (t < hero.tauchZeit) { weg = true; bp.set(-.45, -1.5, -.62); bq.setFromAxisAngle(e2.set(1, 0, 0), Math.PI / 2); } else { const f = clamp((t - hero.tauchZeit) / .5, 0, 1), g = 1 - (1 - f) ** 3; e1.copy(br[0]); bp.set(e1.x, -1.5 + (e1.y + 1.65) * g, e1.z); bq.slerp(tq.setFromEuler(br[1]), f * .2); ki = -.4 * (1 - f); if (f >= 1) tauch = -1; } }
        else if (cur === 'q') { const f = clamp(ct / qd.d, 0, 1) * (qd.n - 1), i = Math.min(qd.n - 2, f | 0), k = f - i, v = o => qd.b[i * 6 + o] + (qd.b[i * 6 + 6 + o] - qd.b[i * 6 + o]) * k, ein = clamp(ct / .09, 0, 1), aus = clamp((ct - .44) / .16, 0, 1), w = ein * (1 - aus); e2.set(v(3), v(4), v(5)).normalize(); gr = 1 + (QS - 1) * w; e1.set(v(0), v(1), v(2)).addScaledVector(e2, .10 * gr); /* Kopf zeigt nach außen, Rücken bleibt oben */ m4.lookAt(e2, e3.set(0, 0, 0), T.Object3D.DEFAULT_UP); tq.setFromRotationMatrix(m4); tq.multiply(wq2.setFromAxisAngle(e3.set(0, 1, 0), Math.PI)); const kw = ct < .09 ? ein : 1 - Math.exp(-dt * (90 - 84 * aus)); bp.lerp(e1, kw); bq.slerp(tq, kw); ki = ct < .17 ? -.75 * clamp(ct / .12, 0, 1) : ct < .24 ? -.75 * (1 - (ct - .17) / .07) : 0; }
        else { e1.copy(br[0]); if (cur !== 'e') e1.y += Math.sin(time * 1.9) * .05; bp.lerp(e1, kb); bq.slerp(tq.setFromEuler(br[1]), kb); if (cur === 'e') ki = -.55 * Math.sin(Math.min(1, ct / .3) * Math.PI) - .05; }
        broom.position.copy(bp); broom.quaternion.copy(bq); broom.scale.setScalar(gr); broom.visible = !weg; broom.teil.rotation.x += (ki - broom.teil.rotation.x) * (1 - Math.exp(-dt * 45));
        blinz -= dt; if (blinz < 0) { blinz = 1.8 + Math.random() * 3.2; lidT = .13; } lidT -= dt; const mi = cur === 'death' ? (ct > .5 ? 1 : 4) : cur === 'hit' ? 4 : cur === 'victory' ? 3 : cur === 'e' ? 3 : cur === 'q' ? (ct > .1 && ct < .45 ? 2 : 0) : cur === 'r' ? (ct > .55 && ct < 1.35 ? 2 : 0) : cur === 'w' ? (ct > .14 && ct < .5 ? 3 : 0) : lidT > 0 ? 1 : 0; for (const m of mats) m.uniforms.uMien.value = hero.miene ?? mi;
        const pu = .5 + .5 * Math.sin(time * 2.6), boost = cur === 'w' ? 1.6 * Math.sin(clamp(ct / .6, 0, 1) * Math.PI) : cur === 'r' ? .6 : cur === 'a' ? 1.1 * Math.sin(clamp(ct / .45, 0, 1) * Math.PI) : 0; for (const m of mats) { m.uniforms.uGlow.value = m.g0 * (1 + .25 * pu + boost); m.uniforms.uFlash.value = flash; } g1.scale.setScalar(g1.s0 * (1 + .08 * pu + boost * .5)); g2.scale.setScalar(g2.s0 * (1 + .1 * pu)); } };
    hero.setOutline(0); hero.update(0, {}); return hero;
  } };
})();
