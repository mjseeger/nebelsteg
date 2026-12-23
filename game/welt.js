/* Nebelsteg – die Welt: Boden, Mauern, Bäume, Inseln, Gras. Bauteile aus fig/welt.js, Texturen aus fig/welt_tex.js */
'use strict';
{
const D = new THREE.Object3D(), Q = (x) => new THREE.Color(x);
/* viele gleiche Bauteile auf einmal, in Abschnitte geteilt, damit nur Sichtbares gezeichnet wird */
View.prototype.inst = function (n, L, o = {}) {
  const B = new Map(); for (const l of L) { const k = o.far ? 0 : Math.floor((l.x + 60) / 20) + (l.z > 0 ? 100 : 0); B.has(k) || B.set(k, []); B.get(k).push(l); }
  const mat = o.mat || Fig.mat('#ffd9c4'); if (!o.mat) mat.userData.u.uGlow.value = o.glow || 2.4;
  for (const l of B.values()) { const m = new THREE.InstancedMesh(o.geo || Fig.geom(n), mat, l.length); l.forEach((p, i) => { D.position.set(p.x, p.y || 0, p.z); D.rotation.set(p.rx || 0, p.ry || 0, p.rz || 0); D.scale.set(p.sx || p.s || 1, p.sy || p.s || 1, p.sz || p.s || 1); D.updateMatrix(); m.setMatrixAt(i, D.matrix); if (p.c) m.setColorAt(i, Q(p.c)); }); m.computeBoundingSphere(); m.castShadow = !o.far && !o.nosh; m.receiveShadow = !o.far; this.sc.add(m); }
};
/* Karten mit Blättern: Normalen zeigen vom Kern weg, das gibt weiches Licht wie bei gemalten Baumkronen */
function cards(L) {
  const n = L.length, P = new Float32Array(n * 12), N = new Float32Array(n * 12), U = new Float32Array(n * 8), C = new Float32Array(n * 12), I = new Uint32Array(n * 6), a = new THREE.Vector3(), b = new THREE.Vector3(), nn = new THREE.Vector3(), e = new THREE.Euler();
  L.forEach((l, i) => { e.set(l.rx || 0, l.ry || 0, l.rz || 0, 'YXZ'); a.set(l.w / 2, 0, 0).applyEuler(e); b.set(0, l.h, 0).applyEuler(e); const c = Q(l.c || '#fff'), k = l.k ?? 1, k0 = l.k0 ?? k; [[-1, 0], [1, 0], [1, 1], [-1, 1]].forEach(([u, v], q) => { const o = i * 12 + q * 3, y = l.mid ? v - .5 : v; const x = l.x + a.x * u + b.x * y, yy = l.y + a.y * u + b.y * y, z = l.z + a.z * u + b.z * y; P[o] = x; P[o + 1] = yy; P[o + 2] = z; nn.set(...(l.n || [0, 1, 0])); if (l.o) nn.set(x - l.o[0], yy - l.o[1], z - l.o[2]).normalize(); N[o] = nn.x; N[o + 1] = nn.y; N[o + 2] = nn.z; const f = v ? k : k0; C[o] = c.r * f; C[o + 1] = c.g * f; C[o + 2] = c.b * f; U[i * 8 + q * 2] = (u + 1) / 2; U[i * 8 + q * 2 + 1] = 1 - v; }); const q = i * 4; I.set([q, q + 1, q + 2, q, q + 2, q + 3], i * 6); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setIndex(new THREE.BufferAttribute(I, 1)); g.computeBoundingSphere(); return g;
}
View.prototype.leafMat = function (k, em, wind) { const m = new THREE.MeshStandardMaterial({ map: Fig.tex.welt[k], vertexColors: true, side: 2, alphaTest: .45, roughness: .95, emissive: em, emissiveMap: Fig.tex.welt[k], emissiveIntensity: .22 }); m.onBeforeCompile = s => { s.uniforms.uW = this.uW; s.vertexShader = 'uniform float uW;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat wp=position.x*1.3+position.z*1.7;\n#ifdef USE_INSTANCING\nwp+=instanceMatrix[3].x;\n#endif\ntransformed.x+=sin(uW*1.7+wp)*' + wind + '*max(position.y,0.);transformed.z+=cos(uW*1.3+wp)*' + wind + '*.7*max(position.y,0.);'); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize(vNormal);'); }; return m; };
View.prototype.bladeMat = function () { const m = new THREE.MeshStandardMaterial({ vertexColors: true, side: 2, roughness: .9, envMapIntensity: .2, emissive: '#0b1c08' });
  const uH = this.uH = this.uH || { value: [0, 1, 2, 3].map(() => new THREE.Vector2(999, 999)) };
  m.onBeforeCompile = s => { s.uniforms.uW = this.uW; s.uniforms.uH = uH; s.vertexShader = 'uniform float uW;uniform vec2 uH[4];\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
    float hy=max(position.y,0.), wp=position.x*.9+position.z*1.3;
    transformed.x+=sin(uW*1.6+wp)*.07*hy*hy; transformed.z+=cos(uW*1.2+wp*1.4)*.05*hy*hy;
    for(int i=0;i<4;i++){vec2 d=position.xz-uH[i];float l=length(d);if(l<1.2){float f=(1.-l/1.2)*min(hy,1.3);transformed.xz+=d/max(l,.05)*f*.55;transformed.y-=f*.22;}}`); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal=normalize(vNormal);'); };
  return m; };
View.prototype.bushMat = function () { return this.bladeMat(); };
/* Sammler für Halme und Blüten: alles wird zu einer Form zusammengefügt */
function blades() {
  const P = [], N = [], C = [], I = [], lo = new THREE.Color(), hi = new THREE.Color(), c = new THREE.Color();
  const v = (x, y, z, nx, ny, nz, col) => { P.push(x, y, z); N.push(nx, ny, nz); C.push(col.r, col.g, col.b); return P.length / 3 - 1; };
  return {
    tuft(x, z, h, n, R, tall) {
      const g = R(); lo.set(tall ? '#15321c' : '#25471f'); hi.set(g < .33 ? '#5f9a3a' : g < .66 ? '#4a8a40' : '#76a63c');
      for (let k = 0; k < n; k++) {
        const a = R() * TAU, dx = Math.cos(a), dz = Math.sin(a), px = -dz, pz = dx, bx = x + dx * R() * .16, bz = z + dz * R() * .16, hh = h * (.6 + R() * .5), lean = .12 + R() * .5, w = (tall ? .055 : .035) + R() * .03, k2 = .8 + R() * .4;
        const at = t => [bx + dx * lean * t * t * hh, hh * (t - .28 * lean * t * t * t), bz + dz * lean * t * t * hh];
        const nn = [dx * .35, .92, dz * .35], q = [];
        for (const [t, ww] of [[0, .75], [.4, 1], [.74, .68]]) { const p = at(t); c.copy(lo).lerp(hi, Math.min(1, t * 1.15)).multiplyScalar(k2); q.push(v(p[0] - px * w * ww, p[1], p[2] - pz * w * ww, ...nn, c), v(p[0] + px * w * ww, p[1], p[2] + pz * w * ww, ...nn, c)); }
        const p = at(1); c.copy(hi).multiplyScalar(k2 * 1.25); const tip = v(p[0], p[1], p[2], ...nn, c);
        I.push(q[0], q[1], q[3], q[0], q[3], q[2], q[2], q[3], q[5], q[2], q[5], q[4], q[4], q[5], tip);
      }
    },
    flower(x, z, col, R) {
      const y = .12 + R() * .12, r = .055 + R() * .035; c.set(col); const m = v(x, y + .02, z, 0, 1, 0, hi.set('#ffe27a')), q = [];
      for (let k = 0; k < 10; k++) { const a = k * TAU / 10, rr = k % 2 ? r * .45 : r; q.push(v(x + Math.cos(a) * rr, y, z + Math.sin(a) * rr, 0, 1, 0, c)); }
      for (let k = 0; k < 10; k++) I.push(m, q[(k + 1) % 10], q[k]);
    },
    done() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeBoundingSphere(); return g; }
  };
}
/* Die Spur: zwei scharfe Bilder aus gemalten Erdkacheln (Meshy), am Rand wächst Gras hinein */
function laneTex(H, x0) {
  const L = 56, D = 22, px = 56, W = L * px, Hh = D * px, cv = document.createElement('canvas'); cv.width = W; cv.height = Hh; const g = cv.getContext('2d'), R = rng(311), X = x => (x - x0) * px, Z = z => (z + D / 2) * px, pick = a => a[R() * a.length | 0];
  const wid = x => Math.min(H(x) * .76, 7.6), edge = (x, s) => s * (wid(x) + Math.sin(x * .47 + s) * .55 + Math.sin(x * 1.31 + 2 * s) * .3 + Math.sin(x * 3.1 - s) * .12);
  // Kacheln mit weichen Kanten, abwechselnd und gespiegelt, damit keine Naht und kein Muster auffällt
  const TS = 12 * px, patch = ['a', 'b'].map(k => { const c = document.createElement('canvas'); c.width = c.height = TS; const q = c.getContext('2d'); q.drawImage(Fig.tex.boden[k].image, 0, 0, TS, TS); q.globalCompositeOperation = 'destination-in'; for (const [x1, y1] of [[TS, 0], [0, TS]]) { const gr = q.createLinearGradient(0, 0, x1, y1); gr.addColorStop(0, '#0000'); gr.addColorStop(.2, '#000'); gr.addColorStop(.8, '#000'); gr.addColorStop(1, '#0000'); q.fillStyle = gr; q.fillRect(0, 0, TS, TS); } return c; });
  g.fillStyle = '#6e5f3c'; g.fillRect(0, 0, W, Hh);
  const T = rng(57); for (let i = -12; i <= 12; i++) for (let j = -2; j <= 2; j++) { const cx = i * 8.4 + (j & 1) * 4 + (T() - .5) * 1.5, cz = j * 7.6 + (T() - .5) * 1.5, k = T() * 2 | 0, f = T() < .5 ? -1 : 1, v = T() < .5 ? -1 : 1; if (cx < x0 - 7 || cx > x0 + L + 7) continue; g.save(); g.translate(X(cx), Z(cz)); g.scale(f, v); g.drawImage(patch[k], -TS / 2, -TS / 2); g.restore(); }
  // Steinplatten an Basen und Türmen
  const S = rng(71), stone = (x, z, r) => { const n = 5 + (S() * 3 | 0), a0 = S() * 6, p = []; for (let k = 0; k < n; k++) { const a = a0 + k / n * TAU, q = r * (.8 + S() * .3); p.push([Math.cos(a) * q, Math.sin(a) * q * .82]); }
    const col = ['#77705a', '#6c6650', '#7f775f', '#645f4c'][S() * 4 | 0]; if (x < x0 - 2 || x > x0 + L + 2) return;
    const path = (ox, oz, f) => { g.beginPath(); p.forEach((q, i) => g[i ? 'lineTo' : 'moveTo'](X(x + q[0] * f + ox), Z(z + q[1] * f + oz))); g.closePath(); };
    g.fillStyle = 'rgba(30,22,10,.7)'; path(.04, .09, 1.07); g.fill(); g.fillStyle = '#a39a7c'; path(-.02, -.035, 1); g.fill(); g.fillStyle = col; path(.02, .03, .93); g.fill(); };
  for (const s of [-1, 1]) {
    for (let x = 41; x <= 54; x += 1.3) for (let z = -8.4; z <= 8.4; z += 1.25) if (S() < (x > 43 ? .88 : .4)) stone(s * x + (S() - .5) * .3, z + (S() - .5) * .3, .66 + S() * .14);
    for (const [tx, tz] of [[15, 3.4], [31, -3.4]]) for (let i = 0; i < 34; i++) { const a = S() * TAU, r = Math.sqrt(S()) * 2.9; stone(s * tx + Math.cos(a) * r, s * tz + Math.sin(a) * r, .38 + S() * .26); }
  }
  // Rand ausschneiden, weich
  const lane = new Path2D(); for (let x = x0 - 2; x <= x0 + L + 2; x += .3) lane.lineTo(X(x), Z(edge(x, -1))); for (let x = x0 + L + 2; x >= x0 - 2; x -= .3) lane.lineTo(X(x), Z(edge(x, 1))); lane.closePath();
  const mk = document.createElement('canvas'); mk.width = W; mk.height = Hh; const m = mk.getContext('2d'); m.filter = 'blur(26px)'; m.fill(lane); g.globalCompositeOperation = 'destination-in'; g.drawImage(mk, 0, 0); g.globalCompositeOperation = 'source-over';
  // Gras, das vom Rand hineinwächst
  const soft = (x, z, r, al) => { const q = g.createRadialGradient(X(x), Z(z), 0, X(x), Z(z), r * px); q.addColorStop(0, `rgba(55,76,30,${al})`); q.addColorStop(1, 'rgba(55,76,30,0)'); g.fillStyle = q; g.fillRect(X(x - r), Z(z - r), 2 * r * px, 2 * r * px); };
  g.lineCap = 'round';
  const clump = (x, z, n, spread) => { const near = x > x0 - 2 && x < x0 + L + 2; if (near) soft(x, z, spread * 1.6, .8); for (let i = 0; i < n; i++) { const bx = X(x + (R() - .5) * spread * 1.8), by = Z(z + (R() - .5) * spread * 1.2), a = -1.57 + (R() - .5) * 2.3, l = 12 + R() * 24, col = pick(['#425a24', '#566f28', '#6a822e', '#364f20', '#7b9038']), w = 3.5 + R() * 3.5, b = (R() - .5) * .9; if (!near) continue; g.fillStyle = col; g.beginPath(); g.moveTo(bx - w / 2, by); g.quadraticCurveTo(bx + Math.cos(a) * l * .6 - w / 3, by + Math.sin(a) * l * .6, bx + Math.cos(a + b) * l, by + Math.sin(a + b) * l); g.quadraticCurveTo(bx + Math.cos(a) * l * .5 + w / 3, by + Math.sin(a) * l * .5, bx + w / 2, by); g.fill(); } };
  for (let x = -57; x <= 57; x += .6) for (const s of [-1, 1]) if (Math.abs(x) < 42) clump(x + (R() - .5) * .5, edge(x, s) + s * (R() * .7 - .25), 20 + (R() * 24 | 0), .4 + R() * .55);
  for (let i = 0; i < 90; i++) { const x = (R() - .5) * 80, s = R() < .5 ? -1 : 1; clump(x, edge(x, s) * (.72 + R() * .2), 7 + (R() * 9 | 0), .2 + R() * .25); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
/* Der Boden wird einmal beim Start gemalt: Wiese, Weg, Platten, Schatten am Rand */
const GW = 144, GD = 76;
function groundTex(H) {
  const W = 4096, D = 2048, cv = document.createElement('canvas'); cv.width = W; cv.height = D; const g = cv.getContext('2d'), R = rng(311), sx = W / GW, sz = D / GD, X = x => (x + GW / 2) * sx, Z = z => (z + GD / 2) * sz, pick = a => a[R() * a.length | 0];
  const blob = (x, z, rx, rz, col, al = 1, rot = R() * 3.14) => { g.globalAlpha = al; g.fillStyle = col; g.beginPath(); g.ellipse(X(x), Z(z), rx * sx, rz * sz, rot, 0, 7); g.fill(); g.globalAlpha = 1; };
  const soft = (x, z, r, col, al) => { const q = g.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, col); q.addColorStop(1, col + '00'); g.save(); g.translate(X(x), Z(z)); g.scale(r * sx, r * sz); g.globalAlpha = al; g.fillStyle = q; g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill(); g.restore(); };
  g.fillStyle = '#35542a'; g.fillRect(0, 0, W, D);
  for (let i = 0; i < 1500; i++) soft((R() - .5) * GW, (R() - .5) * GD, 1 + R() * 4, pick(['#1f3a20', '#4b6e2c', '#2b4c30', '#5d7a2e', '#274322']), .55);
  g.lineCap = 'round';
  for (let i = 0; i < 46000; i++) { const x = R() * W, y = R() * D, a = -1.57 + (R() - .5) * 1.7, l = 5 + R() * 11; g.strokeStyle = pick(['#28461f', '#4f7a2e', '#6c9638', '#3f6a34', '#1f3a1c']); g.globalAlpha = .5 + R() * .4; g.lineWidth = 1.2 + R() * 1.8; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l * .5, y + Math.sin(a) * l * .5, x + Math.cos(a + (R() - .5)) * l, y + Math.sin(a + (R() - .5)) * l); g.stroke(); }
  g.globalAlpha = 1;
  // Schatten unter den Felsen und im Wald
  for (let x = -56; x <= 56; x += .8) for (const s of [-1, 1]) soft(x, s * (H(x) + .9), 1.7, '#0c160d', .42);
  for (let i = 0; i < 900; i++) { const x = (R() - .5) * GW, s = R() < .5 ? -1 : 1; soft(x, s * (H(x) + 4 + R() * 24), 1.5 + R() * 3, '#0f1d10', .5); }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
/* Bodenbild aus der 2x2-Tafel: 0 Druckwelle, 1 Zauberkreis, 2 Brandfleck, 3 Füllung */
const DG = [0, 1, 2, 3].map(c => { const g = new THREE.PlaneGeometry(2, 2); g.rotateX(-Math.PI / 2); const u = g.attributes.uv; for (let i = 0; i < 4; i++) u.setXY(i, (c % 2 + u.getX(i)) / 2, ((c >> 1) + u.getY(i)) / 2); return g; });
View.prototype.dec = function (c, col, o = .8, add = 1) { const m = new THREE.Mesh(DG[c], new THREE.MeshBasicMaterial({ color: col, alphaMap: Fig.tex.welt.d_boden, transparent: true, opacity: o, depthWrite: false, blending: add ? 2 : 1, fog: false, polygonOffset: true, polygonOffsetFactor: -3, side: 2 })); m.position.y = .06; m.renderOrder = add ? 3 : 2; return m; };
View.DG = DG;

View.prototype.world = function () {
  const R = rng(77), W = this.sc, H = Sim.halfW, T = Fig.tex.welt; this.uW = { value: 0 }; for (const k in T) { T[k].anisotropy = 8; if (k[0] === 'c' && k !== 'c_boden') T[k].wrapS = T[k].wrapT = THREE.ClampToEdgeWrapping; }
  // Himmel
  const sky = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 20), new THREE.ShaderMaterial({ side: 1, depthWrite: false, fog: false, uniforms: { t: this.uW }, vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 p;uniform float t;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}float f(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*n(p);p=p*2.1+3.;a*=.5;}return s;}
    void main(){vec3 d=normalize(p);float y=d.y;vec3 k=mix(vec3(1.05,.62,.46),vec3(.66,.36,.60),smoothstep(-.02,.22,y));k=mix(k,vec3(.14,.17,.46),smoothstep(.14,.75,y));vec3 sd=normalize(vec3(.8,.16,-.5));float s=max(dot(d,sd),0.);k+=vec3(1.,.55,.25)*(pow(s,260.)*5.+pow(s,14.)*.38+pow(s,4.)*.08);
    vec2 q=d.xz/(abs(y)+.18);float c=smoothstep(.48,.80,f(q*1.1+vec2(t*.006,0.)))*smoothstep(.0,.10,y);k=mix(k,mix(vec3(.62,.30,.46),vec3(1.5,.92,.66),smoothstep(-.2,1.,s)),c*.62);float st=step(.9975,h(floor(d.xz*220.)))*smoothstep(.35,.8,y);k+=st*.8;gl_FragColor=vec4(k,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }` })); sky.renderOrder = -2; W.add(sky); this.sky = sky;
  // Waldboden weit unten, damit am Rand nirgends Himmel durchscheint
  this.clouds = new THREE.Mesh(new THREE.PlaneGeometry(520, 520), new THREE.ShaderMaterial({ uniforms: { t: { value: 0 } }, vertexShader: 'varying vec2 u;void main(){vec4 w=modelMatrix*vec4(position,1.);u=w.xz;gl_Position=projectionMatrix*viewMatrix*w;}', fragmentShader: `varying vec2 u;
    float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
    void main(){float a=n(u*.11)*.65+n(u*.43)*.35;vec3 c=mix(vec3(.012,.028,.018),vec3(.05,.10,.045),a);gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
    }` })); this.clouds.rotation.x = -Math.PI / 2; this.clouds.position.y = -.4; W.add(this.clouds);
  // Gemalter Boden: Wiese, Erdweg, alte Steinplatten
  const gm = new THREE.MeshStandardMaterial({ map: groundTex(H), roughness: .96, envMapIntensity: .12 });
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(GW, GD), gm); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; W.add(fl);
  for (const x0 of [-56, 0]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(56, 22), new THREE.MeshStandardMaterial({ map: laneTex(H, x0), transparent: true, depthWrite: false, roughness: .96, envMapIntensity: .12, polygonOffset: true, polygonOffsetFactor: -1 })); m.rotation.x = -Math.PI / 2; m.position.set(x0 + 28, .004, 0); m.receiveShadow = true; m.renderOrder = -1; W.add(m); }
  // Lichtflecken auf dem Weg, wie Sonne durch ziehende Wolken
  { const c = document.createElement('canvas'); c.width = c.height = 512; const q = c.getContext('2d'), L = rng(5);
    for (let i = 0; i < 26; i++) { const x = L() * 512, y = L() * 512, r = 28 + L() * 70; for (const dx of [-512, 0, 512]) for (const dy of [-512, 0, 512]) { const g = q.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r); g.addColorStop(0, 'rgba(255,214,150,.75)'); g.addColorStop(1, 'rgba(255,214,150,0)'); q.fillStyle = g; q.fillRect(x + dx - r, y + dy - r, r * 2, r * 2); } }
    const t = this.sunT = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(5, 1); t.colorSpace = THREE.SRGBColorSpace;
    const fade = document.createElement('canvas'); fade.width = 2; fade.height = 64; const f = fade.getContext('2d'), fg = f.createLinearGradient(0, 0, 0, 64); fg.addColorStop(0, '#000'); fg.addColorStop(.3, '#fff'); fg.addColorStop(.7, '#fff'); fg.addColorStop(1, '#000'); f.fillStyle = fg; f.fillRect(0, 0, 2, 64);
    const sm = new THREE.Mesh(new THREE.PlaneGeometry(112, 20), new THREE.MeshBasicMaterial({ map: t, alphaMap: new THREE.CanvasTexture(fade), transparent: true, opacity: .17, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -2 })); sm.rotation.x = -Math.PI / 2; sm.position.y = .018; sm.renderOrder = 0; W.add(sm); }
  // Medaillonpaare schräg auf dem Weg
  const mg = new THREE.PlaneGeometry(3.9, 3.9); mg.rotateX(-Math.PI / 2);
  const mm = [0, 1, 2, 3].map(k => { const t = Fig.tex.boden['m' + k]; t.colorSpace = THREE.SRGBColorSpace; t.flipY = true; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.needsUpdate = true; return new THREE.MeshStandardMaterial({ map: t, color: '#b9c0ae', emissive: '#33281a', emissiveMap: t, transparent: true, depthWrite: false, roughness: .9, envMapIntensity: .12, polygonOffset: true, polygonOffsetFactor: -2 }); });
  for (const [x, z, k] of [[0, 0, 0], [-23, .3, 2], [23, -.3, 2]]) for (const q of [-1, 1]) { const o = new THREE.Mesh(mg, mm[q < 0 ? k : k + 1]); o.position.set(x + q * 1.35, .012 + (q + 1) * .001, z - q * 1.12); o.receiveShadow = true; W.add(o); }
  // Startkreise in Teamfarbe
  this.pads = [0, 1].map(v => { const g = new THREE.Group(); for (const s of [-1, 1]) { const q = (s < 0 ? 0 : 1) ^ v, a = this.dec(1, ['#2f8dff', '#ff4a30'][q], .85), b = this.dec(3, ['#2f8dff', '#ff4a30'][q], .28); a.scale.setScalar(4.3); b.scale.setScalar(4.3); a.position.set(s * 49, .05, 0); b.position.set(s * 49, .045, 0); g.add(a, b); } g.visible = !v; W.add(g); return g; });
  this.lamps = [];
  // Rand: moosige Felsen, in den Basen alte Mauern und Säulen
  const rock = [], m0 = [], tone = () => ['#8f9a9c', '#7c8a86', '#99a08e', '#72808a'][R() * 4 | 0];
  for (const s of [-1, 1]) {
    for (let x = -54; x < 54; x += .85) { const z = s * (H(x) + .55 + R() * .3); if (Math.abs(x) > 41 && R() < .8) continue; rock.push({ x: x + (R() - .5) * .4, y: -.12, z, s: .55 + R() * .55, sy: .4 + R() * .55, ry: R() * 6, c: tone() }); if (R() < .45) rock.push({ x: x + R() - .5, y: -.1, z: z + s * (.7 + R() * .8), s: .5 + R() * .9, sy: .4 + R() * .8, ry: R() * 6, c: tone() }); }
    for (let x = -52.8; x < 53; x += 2.2) if (Math.abs(x) > 42) { const dz = (H(x + 1.1) - H(x - 1.1)) * s; m0.push({ x, z: s * (H(x) + .45), ry: -Math.atan2(dz, 2.2) + (R() < .5 ? Math.PI : 0), s: .92 }); }
  }
  for (let i = 0; i < 150; i++) { const s = R() < .5 ? -1 : 1, x = (R() - .5) * 120; rock.push({ x, y: -.15, z: s * (H(x) + 2.5 + R() * 14), s: .7 + R() * 1.6, sy: .5 + R(), ry: R() * 6, c: tone() }); }
  this.inst('fels0', rock); this.inst('mauer0', m0);
  const sa = []; for (const s of [-1, 1]) for (const q of [-1, 1]) for (const x of [44, 52.4]) sa.push({ x: s * x, z: q * (H(s * x) + .5), s: 1.05, ry: R() }); this.inst('saeule', sa, { glow: 2.6 });
  // Wald rundherum: vorne Abstand, damit kein Baum die Spur verdeckt
  const near = [], far = [];
  for (const s of [-1, 1]) for (const [off, step, L] of [[5.6, 4.6, near], [10.5, 4.2, near], [16, 4.4, far], [22, 4.8, far]]) for (let x = -68; x <= 68; x += step) L.push({ x: x + (R() - .5) * 2.6, y: -.1, z: s * (H(x) + off + (R() - .5) * 2.4), s: .78 + R() * .5, ry: R() * 6, c: ['#ffffff', '#cfe6b4', '#a9cfa0', '#e8efb0'][R() * 4 | 0] });
  for (const s of [-1, 1]) for (let z = -9; z <= 9; z += 4.5) far.push({ x: s * (59 + R() * 4), y: -.1, z, s: 1 + R() * .4, ry: R() * 6, c: '#cfe6b4' });
  const bl = [[0, 3.35, 0, 1.15], [1.05, 2.9, .45, .95], [-1.0, 3.0, .75, .95], [-.35, 2.95, -1.05, .98], [.75, 3.55, -.75, .8], [-.7, 3.75, .1, .75], [.35, 3.8, .7, .7]], Lc = []; for (let i = 0; i < 120; i++) { const b = bl[i % 7], u = R() * 2 - .75, a = R() * TAU, q = Math.sqrt(Math.max(0, 1 - Math.min(1, u) ** 2)), d = [Math.cos(a) * q, Math.min(1, u), Math.sin(a) * q], r = b[3] * (.62 + R() * .36), y = b[1] + d[1] * r * .82, k = .45 + .5 * Math.min(1, Math.max(0, (y - 2.1) / 2.2)) + R() * .08; Lc.push({ x: b[0] + d[0] * r, y, z: b[2] + d[2] * r, w: 1.4 + R() * .5, h: 1.4 + R() * .5, mid: 1, rx: (R() - .5) * 2.4, ry: R() * TAU, rz: R() * TAU, k, o: [0, 2.5, 0] }); }
  const cg = cards(Lc), cm = this.leafMat('c_laub', '#3f7030', '.012'), nc = L => L.map(({ c, ...a }) => a);
  this.inst('stamm', near.map(l => ({ ...l, c: '#8a9a66' }))); this.inst('stamm', far.map(l => ({ ...l, c: '#8a9a66' })), { far: 1 }); this.inst(0, near, { geo: cg, mat: cm }); this.inst(0, far, { geo: cg, mat: cm, far: 1 });
  // Grasbüschel und Blumen
  const gm2 = this.bladeMat(), chunks = new Map(), ch = x => { const k = Math.floor((x + 70) / 14); chunks.has(k) || chunks.set(k, blades()); return chunks.get(k); };
  for (const s of [-1, 1]) {
    for (let x = -54; x < 54; x += .7) if (Math.abs(x) < 41) { const z = s * (H(x) - .15 + (R() - .5) * .5); if (R() < .8) ch(x).tuft(x + (R() - .5) * .5, z, .24 + R() * .3, 7, R); }
    for (let i = 0; i < 520; i++) { const x = (R() - .5) * 116, z = s * (H(x) + .9 + R() * R() * 9); ch(x).tuft(x, z, .35 + R() * .6, 8, R); }
    for (let i = 0; i < 70; i++) { const x = (R() - .5) * 96, z = s * (H(x) - .4 - R() * 1.7), c = ['#e9eef5', '#f2cf52', '#7fa8ff', '#d98ad0'][R() * 4 | 0]; for (let k = 0, n = 2 + R() * 4; k < n; k++) ch(x).flower(x + (R() - .5) * .8, z + (R() - .5) * .6, c, R); }
  }
  for (const b of chunks.values()) { const m = new THREE.Mesh(b.done(), gm2); m.receiveShadow = true; W.add(m); }
  // Hohes Gras zum Verstecken: lange gebogene Halme
  this.bush = Sim.MAP.bushes.map(b => { const g = blades(), step = .4; for (let u = -b.rx; u <= b.rx; u += step) for (let t = -b.rz; t <= b.rz; t += step) { const x = u + (R() - .5) * .3, z = t + (R() - .5) * .3, e = (x / b.rx) ** 2 + (z / b.rz) ** 2; if (e < 1.02) g.tuft(b.x + x, b.z + z, (1.05 + R() * .55) * (1 - .25 * e), 11, R, 1); }
    const m = new THREE.Mesh(g.done(), this.bushMat()); m.castShadow = true; m.receiveShadow = true; m.renderOrder = 1; W.add(m); return m; });
  // Heilkräuter
  this.relics = Sim.MAP.relics.map(r => { const o = new THREE.Group(), p = new THREE.Mesh(this.padG = this.padG || merge([P('cyl', [1.02, 1.14, .12, 20], '#6d5a4e', [0, .06, 0]), ...[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => { const q = i * .6283; return P('box', [.5, .16, .3], i % 2 ? '#a8927a' : '#96816c', [Math.cos(q) * .84, .14, Math.sin(q) * .84], [0, -q + 1.5708, 0]); }), P('cyl', [.62, .66, .1, 20], '#5f7434', [0, .14, 0])]), this.pMat = this.pMat || new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95 })); p.receiveShadow = true; o.add(p); const f = new THREE.Group(); f.add(new THREE.Mesh(merge([P('oct', [.24], '#eaffc8', [0, 0, 0], [0, 0, 0], [1, 1.5, 1], '#6fe06a'), ...[0, 1, 2, 3, 4].map(i => P('sph', [.17, 9, 7], '#8ff07a', [Math.cos(i * 1.257) * .36, -.12, Math.sin(i * 1.257) * .36], [0, 0, 0], [1, .45, 1], '#3fae5a'))]), glowMat)); f.position.y = .9; o.add(f); o.position.set(r.x, 0, r.z); W.add(o); o.userData.f = f; return o; });
  // Weiche Leuchtscheibe und Laternenschein
  const gc = document.createElement('canvas'); gc.width = gc.height = 64; const gg = gc.getContext('2d'), gr = gg.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.35, 'rgba(255,255,255,.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); gg.fillStyle = gr; gg.fillRect(0, 0, 64, 64); this.gtx = new THREE.CanvasTexture(gc);
  this.marks();
};
}
