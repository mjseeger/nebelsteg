/* Nebelsteg – Turnier-Ränge. Alle Zeichen sind eigene Entwürfe. */
'use strict';
const Rank = (() => {
  const R = [['Nebel', 0, '#c3cbd8', '#5d6a80'], ['Tau', 30, '#8ff0e4', '#127f8c'], ['Brise', 75, '#b9f58a', '#2f8a4a'],
    ['Gewitter', 150, '#d3a8ff', '#5a2fb0'], ['Morgenrot', 250, '#ffc061', '#d2361f'], ['Sternenkrone', 400, '#fff3b0', '#c98a12'],
    ['Elohell', -Infinity, '#ff7a5c', '#4a0a12']];   // unter 0 Punkten, steht am Ende der Liste, ist aber der unterste Rang
  const TOP = 5, HELL = 6;
  const of = tp => { if (tp < 0) return { i: HELL, name: R[HELL][0], min: -Infinity, next: 0, nextName: R[0][0] }; let i = 0; while (i < TOP && tp >= R[i + 1][1]) i++; return { i, name: R[i][0], min: R[i][1], next: i < TOP ? R[i + 1][1] : null, nextName: i < TOP ? R[i + 1][0] : '' }; };
  const poly = (n, a, b, rot = -90) => { let p = ''; for (let k = 0; k < n * 2; k++) { const q = (rot + k * 180 / n) * Math.PI / 180, r = k % 2 ? b : a; p += (k ? 'L' : 'M') + (50 + Math.cos(q) * r).toFixed(1) + ' ' + (50 + Math.sin(q) * r).toFixed(1); } return p + 'Z'; };
  const wing = (s, n, c) => Array.from({ length: n }, (_, k) => `<path d="M${50 + s * 20} ${46 + k * 9}Q${50 + s * 38} ${40 + k * 9} ${50 + s * (48 - k * 4)} ${22 + k * 13}Q${50 + s * 44} ${52 + k * 9} ${50 + s * 22} ${56 + k * 9}Z" fill="${c}" stroke="#2a1424" stroke-width="2"/>`).join('');
  const BACK = [
    () => `<circle cx="50" cy="50" r="34"/>`,
    () => `<path d="${poly(3, 40, 34.6)}"/>`,
    c => wing(-1, 2, c) + wing(1, 2, c) + `<circle cx="50" cy="52" r="30"/>`,
    () => `<path d="${poly(4, 49, 27)}"/>`,
    c => `<path d="${poly(9, 49, 33)}"/>`,
    c => wing(-1, 3, c) + wing(1, 3, c) + `<path d="${poly(8, 40, 29)}"/><path d="M30 22L32 3L42 13L50 0L58 13L68 3L70 22Z"/>`,
    c => `<path d="M24 36Q6 24 10 6Q18 22 36 22ZM76 36Q94 24 90 6Q82 22 64 22Z"/><circle cx="50" cy="54" r="33"/>`,
  ];
  const MARK = [
    `<path d="M30 40q10-7 20 0t20 0M26 52q12-7 24 0t24 0M32 64q9-6 18 0t18 0" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/>`,
    `<path d="M50 28C58 40 66 49 66 59a16 16 0 0 1-32 0C34 49 42 40 50 28Z" fill="#fff"/><path d="M41 60q2 9 10 10" fill="none" stroke="#2aa6b0" stroke-width="4" stroke-linecap="round"/>`,
    `<path d="M30 45h27a8 8 0 1 0-8-8M28 55h38a9 9 0 1 1-9 9M34 65h12" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/>`,
    `<path d="M56 24L34 55h13l-6 23 26-35H53Z" fill="#fff" stroke="#3a1a70" stroke-width="2.5" stroke-linejoin="round"/>`,
    `<path d="M35 55a15 15 0 0 1 30 0Z" fill="#fff"/><path d="M50 27v7M30 37l5 5M70 37l-5 5" stroke="#fff" stroke-width="4.5" stroke-linecap="round"/><path d="M27 70q23-22 46 0M27 58h46" fill="none" stroke="#fff" stroke-width="4.5" stroke-linecap="round"/>`,
    `<path d="${poly(5, 23, 10)}" fill="#fff" stroke="#8a5a08" stroke-width="2.5" stroke-linejoin="round"/><circle cx="50" cy="50" r="4.5" fill="#e8a020"/>`,
    `<path d="M50 28c3 10 17 17 17 31a17 17 0 0 1-34 0c0-9 5-13 8-18 1 6 3 8 6 9-3-8 0-16 3-22Z" fill="#ffd27a" stroke="#4a0a12" stroke-width="2.5" stroke-linejoin="round"/>`,
  ];
  let n = 0;
  const svg = tp => { const i = of(tp).i, id = 'rg' + (++n), [, , a, b] = R[i]; return `<svg class="emb" viewBox="0 0 100 100" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><g fill="url(#${id})" stroke="#2a1424" stroke-width="2.5" stroke-linejoin="round">${BACK[i](`url(#${id})`)}</g><circle cx="50" cy="${i === 2 ? 52 : 50}" r="24" fill="${b}" stroke="${a}" stroke-width="3"/>${MARK[i]}</svg>`; };
  /* Große Karte mit Zeichen, Rang, Punkten und Fortschritt */
  const card = (tp, name) => { const r = of(tp), p = r.next === null ? 100 : tp < 0 ? Math.max(4, 100 + tp) : (tp - r.min) / (r.next - r.min) * 100; return `<div class="rankcard rk${r.i}">${svg(tp)}<div>${name ? `<small class="who">${name}</small>` : ''}<b>${r.name}</b><strong>${tp} <span>RP</span></strong><u><i style="width:${p}%"></i></u><small>${r.next === null ? 'Höchster Rang' : 'Noch ' + (r.next - tp) + ' RP bis ' + r.nextName}</small></div></div>`; };
  /* Bot-Rang: eigene Punkte gegen schwere Computergegner, getrennt von den Turnierpunkten */
  const B = [['Lehrling', 0, '#c9b08a', '#6b4a2a'], ['Tüftler', 40, '#9fe3c0', '#1f6a55'], ['Schraubenbrecher', 100, '#8fd0ff', '#1d4f8c'], ['Stahlbezwinger', 200, '#e3e8f2', '#56627a'], ['Uhrwerkmeister', 350, '#ffb37a', '#9a3a12'], ['Botschreck', 550, '#ff9ad0', '#7a1050']];
  const botOf = bp => { let i = 0; while (i < B.length - 1 && bp >= B[i + 1][1]) i++; return { i, name: B[i][0], min: B[i][1], next: B[i + 1] ? B[i + 1][1] : null, nextName: B[i + 1] ? B[i + 1][0] : '' }; };
  const botSvg = i => { const [, , a, b] = B[i], id = 'bg' + (++n); return `<svg class="emb" viewBox="0 0 100 100" aria-hidden="true"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><path d="${poly(8 + i, 46, 36)}" fill="url(#${id})" stroke="#2a1424" stroke-width="3" stroke-linejoin="round"/><circle cx="50" cy="50" r="27" fill="${b}" stroke="${a}" stroke-width="3"/><path d="M50 30v-8" stroke="#fff" stroke-width="4" stroke-linecap="round"/><rect x="33" y="33" width="34" height="30" rx="8" fill="#fff"/><circle cx="43" cy="46" r="5" fill="${b}"/><circle cx="57" cy="46" r="5" fill="${b}"/><path d="M42 56h16" stroke="${b}" stroke-width="3.5" stroke-linecap="round"/>${i > 1 ? `<path d="M26 74L74 26" stroke="#2a1424" stroke-width="9" stroke-linecap="round"/><path d="M26 74L74 26" stroke="${a}" stroke-width="4" stroke-linecap="round"/>` : ''}</svg>`; };
  const botCard = bp => { const r = botOf(bp), [, , a] = B[r.i], p = r.next === null ? 100 : (bp - r.min) / (r.next - r.min) * 100; return `<div class="rankcard bot" style="--rc:${a}">${botSvg(r.i)}<div><small class="who">Bot-Rang</small><b>${r.name}</b><strong>${bp} <span>BP</span></strong><u><i style="width:${p}%"></i></u><small>${r.next === null ? 'Höchster Rang' : 'Noch ' + (r.next - bp) + ' BP bis ' + r.nextName}</small></div></div>`; };
  return { of, svg, card, R, B, botOf, botSvg, botCard };
})();
