/* Turm aus Meshy (eigener Entwurf): Sandstein, Bronze, Kristall in Teamfarbe. Ohne Schlagschatten. */
window.towerModel = (t, k) => {
  const n = 'tower0_' + t, mat = Fig.matT('#8a7a70', Fig.data[n].tex), m = new THREE.Mesh(Fig.geom(n), mat);
  mat.color.set('#f4ede6'); mat.envMapIntensity = .5; mat.metalness = .15; m.receiveShadow = true;
  const g = new THREE.Group(), orb = new THREE.Group(); g.add(m); g.add(orb);
  g.userData = { orb, mat, body: m, h: 5 }; return g;
};
