/* Nebelsteg – gezeichnete Bodenmarkierungen (Kreise, Zielkreuz, Richtungsanzeige). Weiß gezeichnet, die Farbe kommt aus dem Material. */
'use strict';
const Marks = (() => {
  const TAU = Math.PI * 2, tex = {};
  const make = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); draw(x, w, h); const t = new THREE.CanvasTexture(c); t.anisotropy = 8; return t; };
  /* Kreise: Radius 1 = Bildkante. dark legt eine dunkle Kontur darunter, damit die Linie auf jedem Boden lesbar ist. */
  const round = (size, draw) => make(size, size, x => { x.translate(size / 2, size / 2); x.scale(size / 2, size / 2); draw(x); });
  const arc = (x, r, w, a = 1, from = 0, to = TAU) => { x.beginPath(); x.arc(0, 0, r, from, to); x.lineWidth = w; x.strokeStyle = `rgba(255,255,255,${a})`; x.stroke(); };
  const line = (x, r, w, a = 1, from, to) => { x.beginPath(); x.arc(0, 0, r, from ?? 0, to ?? TAU); x.lineWidth = w * 2.1; x.strokeStyle = 'rgba(0,0,0,.55)'; x.stroke(); arc(x, r, w, a, from, to); };
  const glow = (x, r0, a) => { const g = x.createRadialGradient(0, 0, r0, 0, 0, .99); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, `rgba(255,255,255,${a})`); x.fillStyle = g; x.beginPath(); x.arc(0, 0, .99, 0, TAU); x.fill(); };
  const tri = (x, a, r, len, wide) => { x.save(); x.rotate(a); x.beginPath(); x.moveTo(r - len, 0); x.lineTo(r, -wide); x.lineTo(r - len * .35, 0); x.lineTo(r, wide); x.closePath(); x.lineWidth = .035; x.strokeStyle = 'rgba(0,0,0,.6)'; x.stroke(); x.fillStyle = '#fff'; x.fill(); x.restore(); };
  const D = {
    range: () => round(1024, x => { glow(x, .86, .2); line(x, .982, .011); for (let i = 0; i < 72; i++) { x.save(); x.rotate(i * TAU / 72); x.fillStyle = `rgba(255,255,255,${i % 6 ? .35 : .9})`; x.fillRect(i % 6 ? .945 : .915, -.003, i % 6 ? .025 : .055, .006); x.restore(); } }),
    area: () => round(512, x => { glow(x, .45, .34); line(x, .955, .032); arc(x, .84, .012, .7); for (let i = 0; i < 4; i++) tri(x, i * TAU / 4 + TAU / 8, .72, .2, .08); }),
    unit: () => round(256, x => { glow(x, .5, .55); for (let i = 0; i < 3; i++) line(x, .86, .075, .95, i * TAU / 3 + .22, i * TAU / 3 + 1.9); }),
    self: () => round(256, x => { glow(x, .55, .75); line(x, .84, .085); arc(x, .62, .035, .8); for (let i = 0; i < 4; i++) tri(x, i * TAU / 4, .995, .26, .13); }),
    target: () => round(512, x => { glow(x, .6, .4); for (let i = 0; i < 4; i++) { line(x, .84, .05, 1, i * TAU / 4 + .42, i * TAU / 4 + 1.15); tri(x, i * TAU / 4, .62, -.36, .17); } }),
    hover: () => round(256, x => { line(x, .9, .055); }),
    echo: () => round(512, x => { glow(x, .45, .35); line(x, .95, .025); for (let i = 0; i < 12; i++) { x.save(); x.rotate(i * TAU / 12); x.fillStyle = '#fff'; x.fillRect(.76, -.012, i % 3 ? .1 : .17, .024); x.restore(); } x.strokeStyle = '#fff'; x.lineCap = 'round'; x.lineWidth = .05; x.beginPath(); x.moveTo(0, -.55); x.lineTo(0, 0); x.lineTo(.34, .18); x.stroke(); }),
    lane: () => make(256, 128, (x, w, h) => { const g = x.createLinearGradient(0, 0, w, 0); g.addColorStop(0, 'rgba(255,255,255,.08)'); g.addColorStop(1, 'rgba(255,255,255,.55)'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(0,0,0,.5)'; x.fillRect(0, 0, w, 14); x.fillRect(0, h - 14, w, 14); x.fillStyle = '#fff'; x.fillRect(0, 3, w, 7); x.fillRect(0, h - 10, w, 7); x.fillRect(w - 7, 3, 7, h - 6); }),
    head: () => make(128, 128, x => { x.beginPath(); x.moveTo(124, 64); x.lineTo(18, 6); x.lineTo(48, 64); x.lineTo(18, 122); x.closePath(); x.lineWidth = 9; x.strokeStyle = 'rgba(0,0,0,.6)'; x.stroke(); x.fillStyle = '#fff'; x.fill(); }),
  };
  const geo = {};
  /* Fläche 2 × 2 (skalieren = Radius); lane läuft von 0 bis 1 in x, head ist 1 × 1 */
  const mesh = (kind, color, opacity = 1) => {
    const shape = kind === 'lane' ? 'lane' : kind === 'head' ? 'head' : 'round';
    if (!geo[shape]) { const g = new THREE.PlaneGeometry(shape === 'round' ? 2 : 1, shape === 'round' ? 2 : 1); g.rotateX(-Math.PI / 2); if (shape === 'lane') g.translate(.5, 0, 0); geo[shape] = g; }
    const m = new THREE.Mesh(geo[shape], new THREE.MeshBasicMaterial({ map: tex[kind] || (tex[kind] = D[kind]()), color, transparent: true, opacity, depthWrite: false, fog: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2 })); m.position.y = .07; m.renderOrder = 3; return m;
  };
  return { mesh };
})();
