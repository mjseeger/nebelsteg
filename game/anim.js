/* Champions mit Skelett und fertigen Bewegungen aus Meshy (fig/<name>_anim.js). In der Auswahl mit V umschalten. */
const easeOut = x => 1 - Math.pow(1 - Math.max(0, Math.min(1, x)), 3);
(function () {
  if (!window.ANIM) return;
  const F = (s, T = Float32Array) => new T(Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer), cache = {};
  /* Griff je Waffe: Richtung des Griffs (zum Daumen), Richtung der Knöchel, Radius */
  const BLADE = { u: [1, 0, 0], s: [0, 1, 0], r: .035 }, STAFF = { u: [0, 1, 0], s: [1, 0, 0], r: .042 };
  const GRIP = { w_fenna: { u: [0, 1, 0], s: [1, 0, 0], r: .045 }, w_ignara: STAFF, w_nyra: STAFF, w_borrik: { u: [0, 1, 0], s: [1, 0, 0], r: .05 },
    w_arik: BLADE, w_bjarne: BLADE, w_fynn: BLADE, w_morr: BLADE, nox_w: BLADE, w_pip: { u: [.45, .9, 0], s: [1, 0, 0], r: .045 }, w_rasko: { u: [.45, .9, 0], s: [1, 0, 0], r: .045 }, w_zita: { u: [.9, .45, 0], s: [.45, -.9, 0], r: .04 } };
  const FINGER = /Hand(Thumb|Index|Middle|Ring|Pinky)\d/;
  /* Finger in der Ausgangshaltung beugen (c = 1: Faust um den Griff, kleiner: locker). Liefert den Rahmen der Hand oder nichts, wenn sie keine Finger hat. */
  function curl(N, side, c) {
    const bone = x => N.find(b => b.name === side + 'Hand' + x), pos = b => b.getWorldPosition(new THREE.Vector3()), hand = bone('');
    const chains = ['Index', 'Middle', 'Ring', 'Pinky'].map(f => [1, 2, 3].map(i => bone(f + i)).filter(Boolean)).filter(a => a.length);
    if (!hand || !chains.length) return null;
    const H = pos(hand), mcp = chains.reduce((v, a) => v.add(pos(a[0])), new THREE.Vector3()).divideScalar(chains.length), f = mcp.clone().sub(H).normalize();
    const th = [1, 2, 3].map(i => bone('Thumb' + i)).filter(Boolean), idx = chains[0], last = chains[chains.length - 1];
    const k = chains.length > 1 ? pos(idx[0]).sub(pos(last[0])) : th.length ? pos(th[0]).sub(mcp) : new THREE.Vector3(0, 0, 1);
    k.addScaledVector(f, -k.dot(f)).normalize();
    const n = side === 'Right' ? new THREE.Vector3().crossVectors(k, f) : new THREE.Vector3().crossVectors(f, k);
    const turn = (b, axis, a) => { const q = b.getWorldQuaternion(new THREE.Quaternion()).invert(); b.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(axis.clone().applyQuaternion(q), a)); b.updateMatrixWorld(true); };
    const ax = new THREE.Vector3().crossVectors(f, n).normalize();
    for (const ch of chains) ch.forEach((b, i) => turn(b, ax, c * [1.25, 1.45, 1.05][i]));
    const to = n.clone().addScaledVector(f, .8).addScaledVector(k, -.6).normalize();
    th.forEach((b, i) => { const next = th[i + 1] || b.children[0], d = next ? pos(next).sub(pos(b)).normalize() : f.clone(), x = new THREE.Vector3().crossVectors(d, to); if (x.lengthSq() > 1e-6) turn(b, x.normalize(), c * [.45, .6, .6][i]); });
    const seg = idx.length > 1 ? pos(idx[1]).distanceTo(pos(idx[0])) : H.distanceTo(mcp) * .5;
    return { H, mcp, f, k, n, seg };
  }
  function load(n) {
    if (cache[n]) return cache[n]; const A = ANIM[n], g = new THREE.BufferGeometry(), B = (a, k) => new THREE.BufferAttribute(a, k), P = F(A.p);
    g.setAttribute('position', B(P, 3)); g.setAttribute('normal', B(F(A.n), 3)); g.setAttribute('uv', B(F(A.uv), 2)); g.setAttribute('aGl', B(new Float32Array(P.length / 3), 1));
    g.setAttribute('skinIndex', B(F(A.si, Uint16Array), 4)); g.setAttribute('skinWeight', B(F(A.sw), 4)); g.setIndex(B(F(A.i, Uint32Array), 1)); g.computeBoundingSphere(); g.boundingSphere.radius *= 1.8;
    const clips = {}; for (const k in A.clips) { const c = A.clips[k]; clips[k] = new THREE.AnimationClip(k, c.d, c.t.filter(([i]) => n.startsWith('min') || !FINGER.test(A.nodes[i][0])).map(([i, p, t, v]) => p === 'rotation' ? new THREE.QuaternionKeyframeTrack(A.nodes[i][0] + '.quaternion', F(t), F(v)) : new THREE.VectorKeyframeTrack(A.nodes[i][0] + '.position', F(t), F(v)))); }
    /* So groß wie die bisherige Figur */
    const old = Fig.geom(n); old.computeBoundingBox(); g.computeBoundingBox();
    return cache[n] = { g, clips, k: old.boundingBox.max.y / g.boundingBox.max.y, ibm: F(A.ibm) };
  }
  /* Arm, der eine Waffe trägt, nach dem Clip nachführen. fore/up: Richtung von Unterarm und Griff (vor, hoch, nach außen), w: Stärke in Ruhe, atk: dasselbe beim Schlag */
  const AIM = { bow: { fore: [1, -.35, .35], k: [.25, 1, .1], w: 1, atk: { arm: [1, -.12, .25], fore: [1, .02, .05], k: [0, 1, .15], w: 1 } },
    staff: { fore: [1, -.15, .4], k: [.12, 1, .12], w: .95 }, gun: { fore: [.75, -.68, .5], k: [0, 1, 0], b: [1, 0, .06], w: 1, atk: { fore: [1, -.2, .2], k: [0, 1, 0], b: [1, 0, 0], w: .85 } },
    blade: { fore: [.8, -.6, .35], k: [.8, .6, .15], w: .75 }, hammer: { fore: [.9, -.45, .45], k: [.3, 1, .2], w: .85 } };
  const KIND = { w_fenna: 'bow', w_ignara: 'staff', w_nyra: 'staff', w_borrik: 'hammer', w_pip: 'gun', w_rasko: 'gun', w_zita: 'gun', w_arik: 'blade', w_bjarne: 'blade', w_fynn: 'blade', w_morr: 'blade', nox_w: 'blade' };
  const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), rq = new THREE.Quaternion(), dq = new THREE.Quaternion(), pq = new THREE.Quaternion();
  /* Knochen im Weltraum so drehen, dass dir (Anteil w) auf die Zielrichtung zeigt */
  function aim(b, dir, to, side, w) {
    v3.set(to[0], to[1], to[2] * side).normalize().applyQuaternion(rq); dq.setFromUnitVectors(dir.normalize(), v3); pq.identity().slerp(dq, w);
    b.parent.getWorldQuaternion(dq); b.quaternion.premultiply(dq).premultiply(pq).premultiply(dq.invert()); b.updateMatrixWorld(true);
  }
  function hold(root, a, hit) {
    root.updateWorldMatrix(true, true); root.getWorldQuaternion(rq);
    for (const h of a.hold) {
      const A = h.aim, B = A.atk, x = B ? hit : 0, wIdle = A.w * (B ? 1 : 1 - hit), mix = (p, q) => x ? p.map((v, i) => v + (q[i] - v) * x) : p, w = x ? wIdle + (B.w - wIdle) * x : wIdle;
      h.bones.forEach((b, i) => h.save[i].copy(b.quaternion)); if (w <= .001) continue;
      const [up, fore, hand] = h.bones;
      if (B && B.arm && x) aim(up, fore.getWorldPosition(v1).sub(up.getWorldPosition(v2)), B.arm, h.side, x);
      aim(fore, hand.getWorldPosition(v1).sub(fore.getWorldPosition(v2)), mix(A.fore, B ? B.fore : A.fore), h.side, w);
      /* Gewehre: erst den Lauf nach vorn, dann um den Lauf drehen, bis oben oben ist */
      if (A.b) aim(hand, v1.copy(h.b).applyQuaternion(hand.getWorldQuaternion(dq)), mix(A.b, B ? B.b : A.b), h.side, w);
      aim(hand, v1.copy(h.k).applyQuaternion(hand.getWorldQuaternion(dq)), mix(A.k, B ? B.k : A.k), h.side, w);
    }
  }
  const restore = a => { for (const h of a.hold) if (h.used) h.bones.forEach((b, i) => b.quaternion.copy(h.save[i])); };
  /* Hände ohne brauchbare Fingerknochen (ein einziger Strang an den Fingerspitzen): die Finger direkt im Netz um einen Griff vom Radius R biegen */
  const mitten = N => !N.some(b => /HandIndex1$/.test(b.name)) && N.some(b => /HandMiddle1$/.test(b.name));
  function fist(g, N, joints, ibm, side, R, c) {
    const bone = x => N.find(b => b.name === side + 'Hand' + x), hand = bone(''), id = joints.indexOf(N.indexOf(hand)), ids = ['', 'Middle1', 'Middle2', 'Middle3'].map(x => joints.indexOf(N.indexOf(bone(x))));
    const H = hand.getWorldPosition(new THREE.Vector3()), f = bone('Middle1').getWorldPosition(new THREE.Vector3()).sub(H).normalize();
    const M = hand.matrixWorld.clone().multiply(new THREE.Matrix4().fromArray(ibm, id * 16)), Mi = M.clone().invert(), Q = new THREE.Quaternion(), S = new THREE.Vector3(); M.decompose(S.clone(), Q, S);
    const pos = g.attributes.position, nor = g.attributes.normal, si = g.attributes.skinIndex.array, sw = g.attributes.skinWeight.array, v = new THREE.Vector3(), m = new THREE.Vector3(), list = [];
    let tip = 0;
    for (let i = 0; i < pos.count; i++) {
      let w = 0; for (let j = 0; j < 4; j++) if (ids.includes(si[i * 4 + j])) w += sw[i * 4 + j];
      if (w < .6) continue;
      v.fromBufferAttribute(pos, i).applyMatrix4(M).sub(H); list.push([i, v.clone()]); tip = Math.max(tip, v.dot(f));
    }
    /* Handfläche = dünnste Richtung quer zu den Fingern; sie zeigt bei diesen Figuren nach vorn oben */
    const e1 = new THREE.Vector3(0, 1, 0).addScaledVector(f, -f.y).normalize(), e2 = new THREE.Vector3().crossVectors(f, e1);
    let aa = 0, bb = 0, ab = 0, ma = 0, mb = 0; for (const [, p] of list) { ma += p.dot(e1); mb += p.dot(e2); } ma /= list.length; mb /= list.length;
    for (const [, p] of list) { const a = p.dot(e1) - ma, b = p.dot(e2) - mb; aa += a * a; bb += b * b; ab += a * b; }
    const th = .5 * Math.atan2(2 * ab, aa - bb) + Math.PI / 2, n = e1.clone().multiplyScalar(Math.cos(th)).addScaledVector(e2, Math.sin(th));
    if (n.y + n.z < 0) n.negate();
    const k = side === 'Right' ? new THREE.Vector3().crossVectors(f, n) : new THREE.Vector3().crossVectors(n, f), ax = new THREE.Vector3().crossVectors(f, n).normalize();
    const x0 = tip * .4, near = list.filter(([, v]) => Math.abs(v.dot(f) - x0) < tip * .1), h0 = near.reduce((a, [, v]) => a + v.dot(n), 0) / (near.length || 1), K = H.clone().addScaledVector(f, x0).addScaledVector(n, h0);
    for (const [i, p] of list) {
      const x = p.dot(f) - x0; if (x <= 0) continue;
      const h = p.dot(n) - h0, side2 = p.dot(ax), a = Math.min(3.6, x / R * c), rest = x - a * R / c, r = R / c - h;
      v.copy(K).addScaledVector(f, r * Math.sin(a) + rest * Math.cos(a)).addScaledVector(n, R / c - r * Math.cos(a) + rest * Math.sin(a)).addScaledVector(ax, side2 - K.clone().sub(H).dot(ax)).applyMatrix4(Mi); pos.setXYZ(i, v.x, v.y, v.z);
      m.fromBufferAttribute(nor, i).applyQuaternion(Q).applyAxisAngle(ax, a).applyQuaternion(Q.clone().invert()); nor.setXYZ(i, m.x, m.y, m.z);
      si.set([id, 0, 0, 0], i * 4); sw.set([1, 0, 0, 0], i * 4);
    }
    pos.needsUpdate = nor.needsUpdate = g.attributes.skinIndex.needsUpdate = g.attributes.skinWeight.needsUpdate = true;
    return { H, mcp: K, f, k, n, c: K.clone().addScaledVector(n, R * .85) };
  }
  Fig.makeAnim = function (n, o) {
    const A = ANIM[n], { g, clips, k, ibm } = load(n), mat = this.matT(o.rim, n + '_anim');
    const N = A.nodes.map(q => { const b = new THREE.Bone(); b.name = q[0]; b.position.set(...q[2]); b.quaternion.set(...q[3]); b.scale.set(...q[4]); return b; }), root = new THREE.Group(), inner = new THREE.Group();
    A.nodes.forEach((q, i) => { if (!A.mesh.includes(i)) (q[1] >= 0 ? N[q[1]] : inner).add(N[i]); });
    const mesh = new THREE.SkinnedMesh(g, mat); inner.add(mesh); root.add(inner); root.updateMatrixWorld(true);
    mesh.bind(new THREE.Skeleton(A.joints.map(i => N[i]), A.joints.map((_, i) => new THREE.Matrix4().fromArray(ibm, i * 16))), new THREE.Matrix4()); mesh.castShadow = true; mesh.receiveShadow = !!o.recv; mesh.frustumCulled = false;
    /* dicke dunkle Kontur nur für Champions: Rückseiten des Netzes, ein Stück nach außen gezogen */
    let outline = null; if (!n.startsWith('min')) { const om = new THREE.MeshBasicMaterial({ color: '#160a14', side: THREE.BackSide, fog: false }), w = { value: .032 / k }; om.onBeforeCompile = s => { s.uniforms.olw = w; s.vertexShader = 'uniform float olw;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed += normalize(normal) * olw;'); }; outline = new THREE.SkinnedMesh(g, om); outline.bind(mesh.skeleton, new THREE.Matrix4()); outline.frustumCulled = false; inner.add(outline); }
    /* Waffen der bisherigen Figur an die Handknochen hängen (noch in der Bindepose, ohne Drehung des Modells) */
    const more = [], holds = [], V = a => new THREE.Vector3(...a), att = this.data[n].att || [], hands = {};
    if (!n.startsWith('min')) for (const side of ['Left', 'Right']) {
      const own = att.find(a => (a[1] === 'handL') === (side === 'Left')), c = own ? 1 : .3;
      if (!mitten(N)) { hands[side] = curl(N, side, c); continue; }
      const C = cache[n], R = own ? (GRIP[own[0]] || STAFF).r / k + .028 : .08;
      hands[side] = (C.fist || (C.fist = {}))[side] || (C.fist[side] = fist(g, N, A.joints, ibm, side, R, c));
    }
    for (const [wn, hb] of att) {
      const side = hb === 'handL' ? 'Left' : 'Right', hand = N.find(b => b.name === side + 'Hand'), w = this.make(wn, { rim: o.rim }), q = new THREE.Quaternion(), s = new THREE.Vector3(), h = hands[side], G = GRIP[wn] || STAFF;
      Object.assign(w.mat.userData.u, { uTint: mat.userData.u.uTint, uFlash: mat.userData.u.uFlash }); hand.getWorldPosition(s); const at = s.clone(); hand.getWorldQuaternion(q); hand.getWorldScale(s); q.invert();
      let Q, P;
      if (h) {
        const u = V(G.u).normalize(), v = V(G.s); v.addScaledVector(u, -v.dot(u)).normalize();
        const B = (a, b) => new THREE.Matrix4().makeBasis(a, b, new THREE.Vector3().crossVectors(a, b));
        Q = new THREE.Quaternion().setFromRotationMatrix(B(h.k, h.f).multiply(B(u, v).transpose()));
        /* Griffmitte: unter den Fingerwurzeln, von der Faust umschlossen */
        P = (h.c ? h.c.clone() : h.mcp.clone().addScaledVector(h.n, G.r / k * .5 + h.seg * .45).addScaledVector(h.f, h.seg * .1)).sub(at);
      } else { Q = new THREE.Quaternion().setFromAxisAngle(V([0, 1, 0]), -Math.PI / 2); P = V(A.palm[side]); }
      const bones = ['Arm', 'ForeArm', 'Hand'].map(x => N.find(b => b.name === side + x));
      if (h && KIND[wn] && bones.every(Boolean)) holds.push({ aim: AIM[KIND[wn]], bones, save: bones.map(b => b.quaternion.clone()), side: side === 'Left' ? -1 : 1, k: KIND[wn] === 'gun' ? V([0, 1, 0]).applyQuaternion(Q).applyQuaternion(q) : h.k.clone().applyQuaternion(q), b: V([1, 0, 0]).applyQuaternion(Q).applyQuaternion(q), used: false });
      w.root.quaternion.copy(q).multiply(Q); w.root.scale.setScalar(1 / (s.x * k)); w.root.position.copy(P).applyQuaternion(q).divideScalar(s.x); hand.add(w.root); more.push(w.mat);
    }
    inner.rotation.y = Math.PI / 2; inner.scale.setScalar(k);
    const mixer = new THREE.AnimationMixer(inner), act = {}; for (const c in clips) { act[c] = mixer.clipAction(clips[c]); act[c].play(); act[c].setEffectiveWeight(0); }
    root.scale.setScalar(o.sc || 1);
    return { root, mesh, outline, mat, more, j: {}, sc: o.sc || 1, anim: { hold: holds, mixer, act, peak: A.peak.best, after: A.peak.best > .8 && n !== 'bjarne' ? .2 : .45, dur: A.clips.Running.d, run: 0, hit: 0, ph: 0 } };
  };
  /* Stehen: Anfang des Angriffsclips. Angriff: Ausschnitt um den schnellsten Punkt der Hand; bei at = .19 trifft er. */
  Fig.poseAnim = function (m, dt, o, t) {
    const a = m.anim, sp = o.sp || 0, at = o.at ?? 9, hitting = (o.an === 1 && at < .55) || (o.an >= 2 && at < .65) || !!o.spin, moving = sp > .3 && !hitting;
    const to = (v, x, r) => dt ? v + (x - v) * (1 - Math.exp(-dt * r)) : x;
    a.hit = to(a.hit, hitting ? 1 : 0, hitting ? 28 : 9); a.run = to(a.run, moving ? 1 : 0, 10); a.ph = (a.ph + dt * Math.max(.5, Math.min(1.3, sp / 4.6))) % a.dur;
    a.act.Running.time = a.ph; a.act.Running.setEffectiveWeight(a.run * (1 - a.hit));
    const S = a.act.Attack;
    if (hitting) S.time = o.spin ? a.peak : Math.max(0, at < .19 ? a.peak - .45 + easeOut(at / .19) * .45 : a.peak + easeOut((at - .19) / .36) * a.after);
    else if (a.hit < .02) S.time = .03 + (Math.sin(t * 1.8) + 1) * .06;
    /* Im Stehen nur zum Teil: der Rest ist die aufrechte Ausgangshaltung */
    S.setEffectiveWeight((1 - a.run * (1 - a.hit)) * (1 - .45 * (1 - a.hit) * (1 - a.run)));
    restore(a); a.mixer.update(0); if (a.hold.length) { hold(m.root, a, a.hit); for (const h of a.hold) h.used = true; }
  };
  /* Minions: Figur mit Skelett, wenn es eine gibt (das Geschütz bleibt wie es ist) */
  Fig.minion = (n, o) => ANIM[n] ? Fig.makeAnim(n, o) : Fig.make(n, o);
  /* Gehen folgt der Schrittphase, der Schlag trifft bei at = .16 */
  Fig.poseMinionAnim = function (m, t) {
    const a = m.f.anim, at = m.at ?? 9, hit = at < .5 ? 1 : Math.max(0, 1 - (at - .5) / .15), run = m.wk * (1 - hit), S = a.act.Attack;
    a.act.Running.time = (m.ph / 6.2832 * a.dur) % a.dur; a.act.Running.setEffectiveWeight(run);
    if (hit > 0) S.time = Math.max(0, at < .16 ? a.peak - .4 + easeOut(at / .16) * .4 : a.peak + easeOut((at - .16) / .34) * a.after);
    else S.time = .03 + (Math.sin(t * 1.8 + m.id) + 1) * .06;
    S.setEffectiveWeight((1 - run) * (1 - .45 * (1 - hit) * (1 - run))); a.mixer.update(0);
  };
})();
