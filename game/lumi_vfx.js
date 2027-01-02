/* Effekte der Laternenhexe */
(() => {
  const V = View.prototype, alt = V.event, tick = V.vfxTick;
  const L = '#b6f23c', H = '#f0ffc8';
  const bogen = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: 2, blending: 2, uniforms: { k: { value: 0 } }, vertexShader: 'varying vec2 p; void main(){ p=position.xz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec2 p; uniform float k; void main(){ float r=length(p), a=atan(-p.y,p.x), q=(a+1.25)/2.5, v=min(1.,k*2.4); float d=(v*1.15-q); float s=smoothstep(0.,.05,d)*(1.-smoothstep(.25,.75,d))*smoothstep(1.1,2.9,r)*(1.-smoothstep(3.45,3.7,r)); float e=smoothstep(.10,0.,abs(r-3.35-.12*sin(a*9.)))*smoothstep(0.,.05,d)*(1.-smoothstep(.2,.6,d)); gl_FragColor=vec4(mix(vec3(.45,.9,.12),vec3(1.),e)*(s*.9+e*1.2)*(1.-smoothstep(.5,1.,k)),1.); }' });
  const geo = new THREE.RingGeometry(1, 3.75, 48, 1, -1.35, 2.7).rotateX(-Math.PI / 2);
  V.event = function (e, S) {
    const [, k, a, b, c, d] = e, x = a / 100, z = b / 100;
    if (k === 'fire2') { this.burst(x, 1.2, z, 16, [H, L], { sp: 5, life: .35, size: .4, g: 0 }); this.flash(x, z, L, 20, 5); return; }
    if (k === 'lumiQ') { const m = new THREE.Mesh(geo, bogen.clone()); m.position.set(x, .85, z); m.rotation.y = -d / 100; m.renderOrder = 5; this.dyn.add(m); (this.lum = this.lum || []).push({ t: 0, d: .42, o: m, f: q => { m.material.uniforms.k.value = q; } }); this.flash(x + Math.cos(d / 100) * 2, z + Math.sin(d / 100) * 2, L, 26, 6); for (let i = 0; i < 18; i++) { const w = d / 100 + 1.1 - i / 18 * 2.2; this.pt(x + Math.cos(w) * 3.2, .9, z + Math.sin(w) * 3.2, Math.sin(w) * 5, .6, -Math.cos(w) * 5, .35, .4, i % 2 ? L : H); } return; }
    if (k === 'lumiW') { this.ring(x, z, 2, L, .5); this.flash(x, z, L, 40, 8, 3); this.burst(x, 2.9, z, 26, [H, L], { sp: 4, life: .5, size: .4, g: 0 }); return; }
    if (k === 'lumiR') {
      const i = d - 1, h = this.heroes[i], u = S.U[i]; if (!h || !h.hexe) return; const bx = u.x, bz = u.z; this.burst(bx, .2, bz, 14, ['#6a7a6a', '#a8b8a0'], { sp: 3, life: .6, size: .8, g: 1 }); this.ring(bx, bz, 1, L, .4);
      const f = h.hexe.fisch(), g = new THREE.Group(), n = new THREE.Group(); let biss = 0, hoch0 = 0; f.k.rotation.set(Math.PI / 2, 0, 0); f.scale.setScalar(4.6); f.rotation.y = Math.PI / 2; f.position.y = -9; n.add(f); g.add(n); g.position.set(x, 0, z); g.rotation.y = -.35; this.dyn.add(g);
      (this.lum = this.lum || []).push({ t: 0, d: 1.75, o: g, f: (q, dt) => { const t = q * 1.75 - .53; if (t < 0) { f.position.y = -9; if (Math.random() < dt * 30) { const w = Math.random() * 6.28; this.pt(x + Math.cos(w) * 1.8, .1, z + Math.sin(w) * 1.8, 0, 2.5, 0, .5, .5, L); } return; }
        if (!hoch0) { hoch0 = 1; this.chunks(x, z, 9, 7); this.scorch(x, z, 2.5, '#12200e', L); this.ring(x, z, 2.9, L, .5); this.burst(x, .3, z, 40, ['#6a7a6a', '#a8b8a0', L], { sp: 7, life: .7, size: .9, g: 4 }); this.jolt(x, z, .4); }
        const hoch = t < .2 ? 1 - (1 - t / .2) ** 3 : t > .8 ? Math.max(0, 1 - ((t - .8) / .4) ** 2) : 1, auf = t < .2 ? .35 + .85 * Math.min(1, t / .14) : t < .27 ? 1.2 * (1 - (t - .2) / .07) : Math.max(0, Math.sin((t - .27) * 38)) * .2 * Math.exp(-(t - .27) * 6); f.teil.rotation.x = -auf; f.position.y = -6.6 + 4.5 * hoch; n.rotation.z = t < .2 ? .16 : .16 - .5 * Math.min(1, (t - .2) / .12);
        if (t > .27 && !biss) { biss = 1; this.flash(x, z, H, 60, 10); this.burst(x, 1.8, z, 40, [H, L, '#ffffff'], { sp: 9, life: .45, size: .55, g: 2 }); this.jolt(x, z, .6); } } });
      return; }
    return alt.call(this, e, S);
  };
  V.vfxTick = function (S) { const n = performance.now(), dt = Math.min(.1, (n - (this.lumT || n)) / 1000); this.lumT = n; const Z = this.time, dz = Math.min(.1, Math.max(0, Z - (this.lumZ ?? Z))); this.lumZ = Z; if (this.lumR !== this.dyn) { this.lumR = this.dyn; this.lum = []; } this.lum = (this.lum || []).filter(e => { e.t += dz || dt; if (e.t >= e.d) { this.dyn.remove(e.o); if (e.o.material) e.o.material.dispose(); return false; } e.f(e.t / e.d, dz); return true; }); return tick.call(this, S); };
})();
