'use strict';
/* Nebelwacht: Turm aus demselben Stein und Bronze wie der Boden. Gestufter Sockel, behauene Blöcke,
   drei gebogene Steinkrallen, dazwischen schwebt ein Kristall in Teamfarbe. Wirft keinen Schatten. */
(function () {
  let noise;
  function stoneTex() {
    if (noise) return noise;
    const c = document.createElement('canvas'); c.width = c.height = 256; const q = c.getContext('2d'); let s = 91; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
    q.fillStyle = '#c4c4c4'; q.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 900; i++) { const x = R() * 256, y = R() * 256, r = 2 + R() * R() * 26, v = R() < .5 ? 90 + R() * 70 : 205 + R() * 50; q.fillStyle = `rgba(${v},${v},${v},.22)`; q.beginPath(); q.ellipse(x, y, r, r * (.4 + R() * .6), R() * 3.14, 0, 6.29); q.fill(); }
    for (let i = 0; i < 38; i++) { let x = R() * 256, y = R() * 256; q.strokeStyle = 'rgba(40,30,30,.5)'; q.lineWidth = .6 + R(); q.beginPath(); q.moveTo(x, y); for (let k = 0; k < 5; k++) q.lineTo(x += (R() - .5) * 22, y += R() * 14); q.stroke(); }
    noise = new THREE.CanvasTexture(c); noise.wrapS = noise.wrapT = THREE.RepeatWrapping; noise.anisotropy = 8; return noise;
  }
  /* Kanten leicht verbeulen, damit nichts wie ein glatter Grundkörper aussieht. Gleiche Ecke, gleicher Versatz. */
  function rough(g, a) {
    const p = g.attributes.position, h = (x, y, z, k) => { const v = Math.sin(x * 127.1 + y * 311.7 + z * 74.7 + k * 53.3) * 43758.5453; return v - Math.floor(v) - .5; };
    for (let i = 0; i < p.count; i++) { const x = Math.round(p.getX(i) * 50) / 50, y = Math.round(p.getY(i) * 50) / 50, z = Math.round(p.getZ(i) * 50) / 50; p.setXYZ(i, p.getX(i) + h(x, y, z, 1) * a, p.getY(i) + h(x, y, z, 2) * a * .6, p.getZ(i) + h(x, y, z, 3) * a); }
    g.computeVertexNormals(); return g;
  }
  const STONE = '#968472', DARK = '#5d4d4c', PALE = '#ab9880', MOSS = '#62782c', BRONZE = '#b08640', TAU = Math.PI * 2;
  window.towerModel = function (team, k) {
    const a = [], glow = [], big = k ? 1 : 0, l = ['#8fd6ff', '#ff9a7a'][team], d = ['#0f55d8', '#d8201a'][team];
    const add = (kind, args, col, pos, rot, sc, low, bump = .05) => a.push(rough(P(kind, args, col, pos, rot, sc, low), bump));
    // Sockel in zwei Stufen mit losen Platten
    add('cyl', [1.42, 1.56, .24, 8], STONE, [0, .12, 0], [0, .39, 0], 1, DARK);
    add('cyl', [1.12, 1.24, .28, 8], PALE, [0, .36, 0], [0, 0, 0], 1, DARK);
    for (let i = 0; i < 8; i++) { const q = i * TAU / 8 + .2; add('box', [.42, .14, .3], i % 3 ? STONE : MOSS, [Math.cos(q) * 1.47, .08, Math.sin(q) * 1.47], [0, -q + (i % 2) * .3, 0]); }
    // Schaft aus gedrehten Blöcken, nach oben schmaler
    let y = .5;
    [[.84, .98, .7], [.66, .8, .66], [.58, .66, .54]].forEach(([top, bot, h], i) => {
      add('cyl', [top, bot, h - .05, 7], i % 2 ? STONE : PALE, [0, y + h / 2, 0], [0, i * .45, 0], 1, DARK, .07); y += h;
    });
    // Bronzereifen mit Zeichen
    for (const [yy, r] of [[1.22, .86]]) { a.push(P('tor', [r, .075, 6, 24], BRONZE, [0, yy, 0], [1.5708, 0, 0])); for (let i = 0; i < 6; i++) { const q = i * TAU / 6 + yy; a.push(P('box', [.08, .22, .2], BRONZE, [Math.cos(q) * (r + .03), yy, Math.sin(q) * (r + .03)], [0, -q, 0])); glow.push(P('oct', [.07], l, [Math.cos(q) * (r + .1), yy, Math.sin(q) * (r + .1)], [0, -q, 0], [.7, 1.5, 1], d)); } }
    for (let i = 0; i < 4; i++) { const q = i * TAU / 4 + .78, rr = .8; a.push(P('box', [.07, .86, .4], d, [Math.cos(q) * rr, 1.9, Math.sin(q) * rr], [0, -q, 0])); a.push(P('box', [.11, .09, .5], BRONZE, [Math.cos(q) * rr, 2.34, Math.sin(q) * rr], [0, -q, 0])); glow.push(P('oct', [.1], l, [Math.cos(q) * (rr + .06), 1.92, Math.sin(q) * (rr + .06)], [0, -q, 0], [.5, 1.9, 1], d)); }
    // Kranz
    add('cyl', [.86, .62, .34, 8], STONE, [0, y + .14, 0], [0, .2, 0], 1, DARK);
    // Moos und Efeu
    for (const [q, yy, r, s] of [[.5, .52, 1.08, .26], [2.7, .5, 1.1, .2], [4.1, 1.45, .76, .17], [1.7, 2.55, .66, .14], [5.4, .9, .9, .2]]) add('dod', [s], MOSS, [Math.cos(q) * r, yy, Math.sin(q) * r], [0, q, 0], [1.2, .55, 1.2], '#38481c', .08);
    // Drei Krallen, die den Kristall einfassen
    const base = y + .34, reach = big ? 1.12 : .98;
    for (let c = 0; c < 3; c++) {
      const q = c * TAU / 3 + .52, seg = [[.74, .1, .48, .56], [1.02, .48, .4, .52], [1.1, .96, .32, .52], [.94, 1.4, .24, .46]];
      seg.forEach(([r, h, w, len], i) => { const rr = r * reach, tilt = [-.7, -.3, .12, .6][i]; const g = P('box', [w, len, w * 1.25], i % 2 ? STONE : PALE, [0, 0, 0], [0, 0, 0], 1, DARK); g.rotateZ(tilt); g.translate(rr, base + h * (big ? 1.08 : 1), 0); g.rotateY(-q); a.push(rough(g, .05)); });
      const tip = P('cone', [.1, .34, 4], BRONZE, [0, 0, 0]); tip.rotateZ(.95); tip.translate(.72 * reach, base + 1.72 * (big ? 1.08 : 1), 0); tip.rotateY(-q); a.push(tip);
      if (big) { const g = P('box', [.16, .5, .2], BRONZE, [0, 0, 0]); g.rotateZ(-.3); g.translate(1.0, base - .12, 0); g.rotateY(-q); a.push(g); }
    }
    const u = { uFlash: { value: 0 }, uTint: { value: new THREE.Color(1, 1, 1) } };
    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9, metalness: .05, envMapIntensity: .25 }); mat.userData.u = u;
    mat.onBeforeCompile = s => {
      s.uniforms.uFlash = u.uFlash; s.uniforms.uStone = { value: stoneTex() };
      s.vertexShader = 'varying vec3 oP,oN;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\noP=position;oN=normal;');
      s.fragmentShader = 'varying vec3 oP,oN;uniform sampler2D uStone;uniform float uFlash;\n' + s.fragmentShader
        .replace('#include <color_fragment>', '#include <color_fragment>\nvec3 w=pow(abs(normalize(oN)),vec3(4.));w/=w.x+w.y+w.z;float st=texture2D(uStone,oP.zy*.55).r*w.x+texture2D(uStone,oP.xz*.55).r*w.y+texture2D(uStone,oP.xy*.55).r*w.z;diffuseColor.rgb*=st*1.55;')
        .replace('#include <opaque_fragment>', 'outgoingLight+=diffuseColor.rgb*.34;outgoingLight=mix(outgoingLight,vec3(1.,.93,.85),uFlash);\n#include <opaque_fragment>');
    };
    const g = new THREE.Group(), body = new THREE.Mesh(merge(a), mat); body.receiveShadow = true; g.add(body); body.add(new THREE.Mesh(merge(glow), glowMat));
    const oy = base + 1.0, cry = [P('oct', [big ? .46 : .4], l, [0, 0, 0], [0, 0, 0], [1, 1.75, 1], d)];
    for (let i = 0; i < 3; i++) { const q = i * TAU / 3; cry.push(P('oct', [.12], l, [Math.cos(q) * .6, i % 2 ? .12 : -.14, Math.sin(q) * .6], [0, q, .3], [1, 1.9, 1], d)); }
    const orb = new THREE.Mesh(merge(cry), glowMat); orb.position.y = oy; g.add(orb);
    g.userData = { orb, mat, body, h: 5.9 }; return g;
  };
})();
