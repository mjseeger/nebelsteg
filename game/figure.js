/* Nebelsteg – modellierte Figuren: entpacken, Gelenke, Material mit Metall und Leuchten */
'use strict';
/* Skins: faerben die Textur im Shader um. 1 Frost, 2 Schatten, 3 Gold. Hauttoene bleiben weitgehend erhalten. */
const SKIN_GLSL = `if(uSkin>.5){vec3 g=pow(max(diffuseColor.rgb,vec3(0.)),vec3(1./2.2));float mx=max(g.r,max(g.g,g.b)),mn=min(g.r,min(g.g,g.b)),sa=(mx-mn)/max(mx,.001),v=dot(g,vec3(.299,.587,.114)),hu=(g.g-g.b)/max(g.r-g.b,.001);
float sk=step(g.g,g.r)*step(g.b,g.g)*smoothstep(.18,.28,sa)*(1.-smoothstep(.6,.72,sa))*smoothstep(.5,.62,mx)*smoothstep(.3,.42,hu)*(1.-smoothstep(.72,.85,hu));vec3 t;
if(uSkin<1.5){t=mix(vec3(.04,.09,.24),vec3(.24,.66,.92),smoothstep(.08,.52,v));t=mix(t,vec3(.93,.98,1.),smoothstep(.52,.88,v));}
else if(uSkin<2.5){t=mix(vec3(.035,.025,.06),vec3(.24,.16,.40),smoothstep(.06,.75,v));t=mix(t,vec3(1.,.16,.56)*(.55+v*.6),smoothstep(.55,.82,sa)*smoothstep(.3,.5,mx));}
else{t=mix(vec3(.16,.07,.01),vec3(.86,.54,.08),smoothstep(.05,.5,v));t=mix(t,vec3(1.,.9,.52),smoothstep(.5,.9,v));}
diffuseColor.rgb=pow(mix(t,g,sk*.9),vec3(2.2));}`;
const Fig = {
  data: {}, geo: {}, env: null,
  add(n, d) { this.data[n] = d; },
  /* Bilder für Figuren mit echter Textur (Farbe, Metall/Rauheit, Relief). ready: alle Bilder sind entpackt */
  tex: {}, wait: [], addTex(n, d) { const T = this.tex[n] = {}; for (const k in d) { const im = new Image(), t = T[k] = new THREE.Texture(im); t.flipY = false; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; if (k === 'map' || k.startsWith('c_')) t.colorSpace = THREE.SRGBColorSpace; im.src = d[k]; this.wait.push(im.decode().then(() => { t.needsUpdate = true; })); } },
  ready() { return Promise.all(this.wait); },
  b(s, T) { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new T(u.buffer); },
  geom(n) {
    if (this.geo[n]) return this.geo[n]; const d = this.data[n]; if (d.alias) return this.geo[n] = this.geom(d.alias); const p = this.b(d.p, Int16Array), N = d.n, P = new Float32Array(N * 3), E = new Float32Array(N), nr = this.b(d.q, Int8Array), c = d.uv ? null : this.b(d.c, Uint8Array), C = new Uint8Array(N * 3), M = new Float32Array(N * 2), Q = new Int8Array(N * 3), f = d.s / 32767;
    for (let i = 0; i < N; i++) { for (let k = 0; k < 3; k++) { P[i * 3 + k] = p[i * 4 + k] * f; Q[i * 3 + k] = nr[i * 4 + k]; if (c) C[i * 3 + k] = c[i * 4 + k]; } M[i * 2] = c ? c[i * 4 + 3] / 255 : 0; M[i * 2 + 1] = p[i * 4 + 3] / 32767; }
    if (d.uv) return this.geo[n] = this.geomT(d, p, nr, N, f);
    const g = new THREE.BufferGeometry(), A = (a, n, t) => new THREE.BufferAttribute(a, n, t); g.setAttribute('position', A(P, 3)); g.setAttribute('normal', A(Q, 3, true)); g.setAttribute('color', A(C, 3, true)); g.setAttribute('aMat', A(M, 2)); g.setAttribute('skinIndex', A(new Uint16Array(this.b(d.j, Uint8Array)), 4)); g.setAttribute('skinWeight', A(this.b(d.w, Uint8Array), 4, true)); g.setIndex(new THREE.BufferAttribute(this.b(d.i, Uint32Array), 1)); g.computeBoundingSphere(); g.boundingSphere.radius *= 1.6; d.p = d.q = d.c = d.j = d.w = d.i = null; return this.geo[n] = g;
  },
  geomT(d, p, nr, N, f) { const g = new THREE.BufferGeometry(), A = (a, n, t) => new THREE.BufferAttribute(a, n, t), P = new Float32Array(N * 3), Q = new Int8Array(N * 3), G = new Float32Array(N); for (let i = 0; i < N; i++) { for (let k = 0; k < 3; k++) { P[i * 3 + k] = p[i * 4 + k] * f; Q[i * 3 + k] = nr[i * 4 + k]; } G[i] = p[i * 4 + 3] / 32767; } g.setAttribute('position', A(P, 3)); g.setAttribute('normal', A(Q, 3, true)); g.setAttribute('uv', A(this.b(d.uv, Float32Array), 2)); g.setAttribute('aGl', A(G, 1)); g.setAttribute('skinIndex', A(new Uint16Array(this.b(d.j, Uint8Array)), 4)); g.setAttribute('skinWeight', A(this.b(d.w, Uint8Array), 4, true)); g.setIndex(A(this.b(d.i, Uint32Array), 1)); g.computeBoundingSphere(); g.boundingSphere.radius *= 1.6; d.p = d.q = d.uv = d.j = d.w = d.i = null; return g; },
  matT(rim, n) {
    const T = this.tex[n], m = new THREE.MeshStandardMaterial({ side: 2, shadowSide: 2, map: T.map, roughnessMap: T.mr, metalnessMap: T.mr, normalMap: T.nrm, roughness: 1, metalness: .9, envMap: this.env, envMapIntensity: .8 }), u = { uRim: { value: new THREE.Color(rim) }, uFlash: { value: 0 }, uTint: { value: new THREE.Color(1, 1, 1) }, uGlow: { value: 2.6 }, uSkin: { value: 0 }, uRimK: { value: .75 } }; m.userData.u = u;
    m.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.vertexShader = 'attribute float aGl;varying float vG;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvG=aGl;'); s.fragmentShader = 'varying float vG;uniform vec3 uRim,uTint;uniform float uFlash,uGlow,uRimK,uSkin;\n' + s.fragmentShader
      .replace('#include <map_fragment>', '#include <map_fragment>\n' + SKIN_GLSL + '\nvec3 pc=diffuseColor.rgb;')
      .replace('#include <opaque_fragment>', 'vec3 vn=normalize(normal);float rm=pow(1.-min(abs(dot(vn,normalize(vViewPosition))),1.),3.);outgoingLight+=uRim*rm*(.18+.5*saturate(vn.y*.6+.4))*uRimK;outgoingLight+=pc*.10;outgoingLight=mix(outgoingLight*uTint,pc*uGlow,vG);outgoingLight=mix(outgoingLight,vec3(1.,.93,.85),uFlash);\n#include <opaque_fragment>'); }; return m;
  },
  /* Spiegelumgebung im Farbton des Abendhimmels, damit Metall glänzt */
  init(r) { const s = new THREE.Scene(), m = new THREE.Mesh(new THREE.SphereGeometry(10, 24, 16), new THREE.ShaderMaterial({ side: 1, vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 p;void main(){vec3 k=mix(vec3(.30,.20,.24),vec3(.95,.62,.52),smoothstep(-.5,.05,p.y));k=mix(k,vec3(.42,.52,.95),smoothstep(.05,.9,p.y));k+=vec3(7.,5.,3.)*pow(max(dot(p,normalize(vec3(.4,.8,-.45))),0.),40.);k+=vec3(1.6,1.8,2.6)*pow(max(dot(p,normalize(vec3(-.7,.3,.6))),0.),14.);gl_FragColor=vec4(k,1.);}' })); s.add(m); const g = new THREE.PMREMGenerator(r); this.env = g.fromScene(s, .02).texture; },
  mat(rim = '#ffe6cf') {
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .72, metalness: 1, envMap: this.env, envMapIntensity: .8 }), u = { uRim: { value: new THREE.Color(rim) }, uFlash: { value: 0 }, uTint: { value: new THREE.Color(1, 1, 1) }, uGlow: { value: 2.1 }, uSkin: { value: 0 }, uRimK: { value: .75 } }; m.userData.u = u;
    m.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.vertexShader = 'attribute vec2 aMat;varying vec2 vM;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvM=aMat;'); s.fragmentShader = 'varying vec2 vM;uniform vec3 uRim,uTint;uniform float uFlash,uGlow,uRimK,uSkin;\n' + s.fragmentShader
      .replace('#include <color_fragment>', '#if defined(USE_COLOR)\nvec3 pc=pow(max(vColor,vec3(0.)),vec3(2.2));diffuseColor.rgb*=pc;\n#endif\n' + SKIN_GLSL)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(roughness,.30,vM.x);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vM.x*.85;')
      .replace('#include <opaque_fragment>', 'vec3 vn=normalize(normal);float rm=pow(1.-saturate(dot(vn,normalize(vViewPosition))),3.);outgoingLight+=uRim*rm*(.18+.5*saturate(vn.y*.6+.4))*uRimK;outgoingLight+=pc*.16;outgoingLight=mix(outgoingLight*uTint,pc*uGlow,vM.y);outgoingLight=mix(outgoingLight,vec3(1.,.93,.85),uFlash);\n#include <opaque_fragment>'); }; return m;
  },
  skin(m, k) { m.skin = k; for (const mat of [m.mat, ...(m.more || [])]) { const u = mat.userData.u; if (u) u.uSkin.value = k; } },
  make(n, o = {}) {
    const g = this.geom(n), J = this.data[n].J, dt = this.data[n], mat = o.mat || (dt.tex ? this.matT(o.rim || '#ffe6cf', dt.tex) : this.mat(o.rim)), m = new THREE.SkinnedMesh(g, mat), B = J.map(j => { const b = new THREE.Bone(); b.name = j[0]; return b; }), j = {}; J.forEach((q, i) => { const p = q[2] < 0 ? [0, 0, 0] : J[q[2]][1]; B[i].position.set(q[1][0] - p[0], q[1][1] - p[1], q[1][2] - p[2]); if (q[2] >= 0) B[q[2]].add(B[i]); j[q[0]] = B[i]; B[i].userData.p = B[i].position.clone(); });
    m.add(B[0]); m.updateMatrixWorld(true); m.bind(new THREE.Skeleton(B)); m.castShadow = true; m.receiveShadow = !!o.recv; const root = new THREE.Group(); root.add(m); root.scale.setScalar(o.sc || 1); const more = []; if (dt.att) for (const [w, b, p] of dt.att) { const f = this.make(w, { rim: o.rim }); f.root.position.set(...p); Object.assign(f.mat.userData.u, { uTint: mat.userData.u.uTint, uFlash: mat.userData.u.uFlash }); j[b].add(f.root); more.push(f.mat); } return { root, mesh: m, mat, more, j, sc: o.sc || 1 };
  }
};
