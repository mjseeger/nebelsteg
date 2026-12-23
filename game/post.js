/* Nebelsteg – Nachbearbeitung: helle Stellen leuchten über, Farbstimmung, dunkler Bildrand */
'use strict';
class Post {
  constructor(r) {
    this.r = r; this.on = true; this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.q.frustumCulled = false; this.sc = new THREE.Scene(); this.sc.add(this.q); this.L = [];
    const v = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', M = (f, un, o = {}) => new THREE.ShaderMaterial({ vertexShader: v, fragmentShader: 'varying vec2 u;uniform sampler2D a;uniform vec2 px;' + f, uniforms: { a: { value: null }, px: { value: new THREE.Vector2() }, ...un }, depthTest: false, depthWrite: false, toneMapped: false, ...o });
    this.pre = M('void main(){vec3 c=min(texture2D(a,u+px*vec2(.5,.5)).rgb,vec3(9.))+min(texture2D(a,u+px*vec2(-.5,.5)).rgb,vec3(9.))+min(texture2D(a,u+px*vec2(.5,-.5)).rgb,vec3(9.))+min(texture2D(a,u-px*.5).rgb,vec3(9.));c*=.25;float l=max(c.r,max(c.g,c.b));float k=clamp(l-1.0,0.,.6);k=k*k/1.2;c*=max(k,l-1.3)/max(l,1e-4);gl_FragColor=vec4(c,1.);}');
    this.dn = M('void main(){vec3 c=texture2D(a,u).rgb*4.;c+=texture2D(a,u+px*vec2(1.,1.)).rgb+texture2D(a,u+px*vec2(-1.,1.)).rgb+texture2D(a,u+px*vec2(1.,-1.)).rgb+texture2D(a,u-px).rgb;gl_FragColor=vec4(c/8.,1.);}');
    this.up = M('uniform float s;void main(){vec3 c=texture2D(a,u+px*vec2(-1.,0.)).rgb+texture2D(a,u+px*vec2(1.,0.)).rgb+texture2D(a,u+px*vec2(0.,1.)).rgb+texture2D(a,u+px*vec2(0.,-1.)).rgb;c=c*2.+texture2D(a,u+px*.7).rgb+texture2D(a,u-px*.7).rgb+texture2D(a,u+px*vec2(.7,-.7)).rgb+texture2D(a,u+px*vec2(-.7,.7)).rgb;gl_FragColor=vec4(c/12.*s,1.);}', { s: { value: .9 } }, { blending: 2 });
    this.fin = M(`uniform sampler2D b;uniform float k,low;void main(){vec3 c=max(texture2D(a,u).rgb,0.)+texture2D(b,u).rgb*k;float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,1.14);c=mix(c*vec3(.95,.97,1.09),c*vec3(1.05,1.01,.94),smoothstep(.04,.75,l));c=max(c,0.);c=pow(c/.20,vec3(1.07))*.20;
      vec2 q=u-.5;c*=1.-smoothstep(.32,.86,length(q*vec2(1.05,1.)))*.52;c=mix(c,c*vec3(1.2,.35,.30)+vec3(.10,.0,.0),low*smoothstep(.34,.78,length(q)));gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`, { b: { value: null }, k: { value: .40 }, low: { value: 0 } }, { toneMapped: true });
  }
  size() {
    const s = this.r.getDrawingBufferSize(this.v = this.v || new THREE.Vector2()), w = Math.max(16, s.x), h = Math.max(16, s.y); if (this.w === w && this.h === h) return; this.w = w; this.h = h; this.drop(); const o = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false };
    this.rt = new THREE.WebGLRenderTarget(w, h, { ...o, samples: 4 }); for (let i = 1; i < 7; i++) this.L.push(new THREE.WebGLRenderTarget(Math.max(4, w >> i), Math.max(4, h >> i), { ...o, depthBuffer: false }));
  }
  drop() { if (this.rt) this.rt.dispose(); for (const l of this.L) l.dispose(); this.L = []; }
  pass(m, a, to, clear) { this.q.material = m; m.uniforms.a.value = a.texture; m.uniforms.px.value.set(1 / a.width, 1 / a.height); this.r.setRenderTarget(to); this.r.autoClear = clear; this.r.render(this.sc, this.cam); }
  render(sc, cam) {
    this.size(); const r = this.r, L = this.L; r.autoClear = true; r.setRenderTarget(this.rt); r.render(sc, cam); const sh = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false;
    this.pass(this.pre, this.rt, L[0], true); for (let i = 1; i < 6; i++) this.pass(this.dn, L[i - 1], L[i], true); for (let i = 5; i > 0; i--) this.pass(this.up, L[i], L[i - 1], false); this.fin.uniforms.b.value = L[0].texture; this.pass(this.fin, this.rt, null, true); r.autoClear = true; r.shadowMap.autoUpdate = sh;
  }
}
