/* Zauberbilder, gezeichnet im 48er-Raster */
'use strict';
const Symbol_ = (() => {
  const S = [
    '<path d="M31 17c9 3 13 12 9 19-4 6-13 8-19 4-7-4-9-13-4-19 3-4 8-6 14-4z" fill="#ffd060"/><path d="M4 8c12 0 20 2 27 9-7-1-11 1-14 5C13 15 9 12 4 8zM10 24c3 1 6 1 8 0-3 4-3 8-1 12-5-3-7-7-7-12z" fill="#ff7a24"/><circle cx="29" cy="28" r="6" fill="#fff6d0"/>',
    '<path d="M29 3L12 26h11L17 45l20-26H26z" fill="#dff6ff"/><path d="M8 14l5 3M36 34l6 3M7 34l6-3" stroke="#8fd8ff" stroke-width="3"/>',
    '<circle cx="33" cy="17" r="8" fill="#fffbd0"/><path d="M26 22C20 30 8 26 8 36c0 7 10 8 15 3" stroke="#ffe45c" stroke-width="4" fill="none"/><circle cx="33" cy="17" r="13" stroke="#ffe45c" stroke-width="2.500" fill="none"/>',
    '<path d="M44 4L26 14l8 8z" fill="#ffe0f8"/><path d="M29 19L6 42" stroke="#ff8ae0" stroke-width="5"/><path d="M12 24l6 2M24 36l-2-6M6 30l5 1M18 43l-1-5" stroke="#ffc0f0" stroke-width="3"/>',
    '<path d="M24 4l7 14-7 26-7-26z" fill="#e6fbff"/><path d="M10 14l6 12-3 14-6-12zM38 14l3 14-6 12-3-14z" fill="#7fe8ff"/><path d="M24 4v40" stroke="#7fd0ea" stroke-width="2"/>',
    '<path d="M30 20l4 7 8 1-6 6 2 8-8-4-7 4 1-8-6-6 8-1z" fill="#fff0b0"/><path d="M4 4l16 18M14 3l12 14M3 15l12 13" stroke="#ffae3a" stroke-width="4"/>',
    '<path d="M10 34c-7-2-7-12 1-13 1-9 14-11 18-4 9-2 14 8 8 13-2 5-20 7-27 4z" fill="#8fe04a"/><circle cx="18" cy="26" r="3" fill="#2f5a14"/><circle cx="29" cy="25" r="3" fill="#2f5a14"/><path d="M19 32h9" stroke="#2f5a14" stroke-width="3"/><circle cx="14" cy="41" r="3" fill="#8fe04a"/><circle cx="33" cy="42" r="2.500" fill="#8fe04a"/>',
    '<circle cx="24" cy="24" r="17" fill="#4a3a80" stroke="#d8c8ff" stroke-width="3"/><path d="M24 12v12l8 5" stroke="#fff" stroke-width="3.500" fill="none"/><path d="M24 4v5M24 39v5M4 24h5M39 24h5" stroke="#b79bff" stroke-width="3"/>',
    '<path d="M24 5l16 6c0 16-4 26-16 33C12 37 8 27 8 11z" fill="#5a9ac8" stroke="#e8f8ff" stroke-width="3"/><path d="M30 14L17 28" stroke="#fff" stroke-width="5" opacity=".85"/><path d="M33 21l-9 10" stroke="#fff" stroke-width="3" opacity=".6"/>',
    '<circle cx="24" cy="24" r="6" fill="#fff"/><circle cx="24" cy="24" r="12" stroke="#dff0ff" stroke-width="3" fill="none"/><path d="M24 2v8M24 38v8M2 24h8M38 24h8M8 8l6 6M34 34l6 6M40 8l-6 6M14 34l-6 6" stroke="#9fd0ff" stroke-width="3.500"/>',
    '<path d="M14 8l12-4 12 7 4 15-8 14-15 4-11-8L6 20z" fill="#a88a62"/><path d="M14 8l8 12 16-9M22 20l-3 24M22 20l20 6M6 20l16 0" stroke="#5a4630" stroke-width="2.500" fill="none"/>',
    '<path d="M15 42V14l8-10 9 7 2 31z" fill="#b8a890"/><path d="M23 4l1 38" stroke="#6a5c4a" stroke-width="2.500"/><path d="M6 43h36" stroke="#e0d4c0" stroke-width="4"/><path d="M8 34l4 5M40 32l-4 6" stroke="#b8a890" stroke-width="3"/>',
    '<circle cx="13" cy="33" r="8" stroke="#c9a0ff" stroke-width="3" stroke-dasharray="5 4" fill="none"/><circle cx="35" cy="14" r="8" fill="#eadcff"/><path d="M19 27l8-7" stroke="#c9a0ff" stroke-width="3.500"/><path d="M35 2v4M35 22v4M23 14h4M43 14h4" stroke="#fff" stroke-width="2.500"/>',
    '<path d="M44 24L28 10v8H16v12h12v8z" fill="#ffe0b0"/><path d="M3 16h9M1 24h10M3 32h9" stroke="#ffb45a" stroke-width="4"/>',
    '<path d="M4 18h24c8 0 8-11 1-11-4 0-6 3-5 6M4 26h33c8 0 8 12 0 12-5 0-6-4-5-7M4 34h17c6 0 6 9 0 9" stroke="#bff8e8" stroke-width="4" fill="none"/>',
    '<path d="M5 43L26 22" stroke="#d8c48a" stroke-width="4" stroke-dasharray="6 3"/><path d="M26 22l6-6M32 16c-6-8 2-15 9-11M32 16c8 6 15-2 11-9" stroke="#fff0c8" stroke-width="5" fill="none"/>',
    '<circle cx="12" cy="24" r="7" fill="#ff6ad0"/><circle cx="36" cy="24" r="7" fill="#ffd0f0"/><path d="M12 11c8-7 17-7 23-1M35 4v7h-7M36 37c-8 7-17 7-23 1M13 44v-7h7" stroke="#fff" stroke-width="3.500" fill="none"/>',
    '<circle cx="24" cy="24" r="8" fill="#0c0618" stroke="#c8b0ff" stroke-width="2.500"/><path d="M24 7c12 0 18 10 15 19M24 41C12 41 6 31 9 22M8 12c5-6 10-8 16-7M40 36c-5 6-10 8-16 7" stroke="#8a5cff" stroke-width="4" fill="none"/>',
    '<path d="M24 3l5 11 11-4-4 11 10 4-10 5 4 11-11-4-5 9-5-9-11 4 4-11-10-5 10-4L8 10l11 4z" fill="#ff5a2a"/><circle cx="24" cy="25" r="8" fill="#ffe08a"/>'
  ];
  const H = [['#8a3418', '#2e0f0a'], ['#8a5a18', '#2e1a0a'], ['#33566e', '#101e2c'], ['#4e3a80', '#181030'], ['#6e2f62', '#240e24'], ['#8a2a14', '#2a0a08']];
  return (s, k) => `<svg viewBox="0 0 48 48" aria-hidden="true"><defs><radialGradient id="zg${k}" cx=".4" cy=".3" r=".9"><stop offset="0" stop-color="${H[k < 0 ? 5 : k][0]}"/><stop offset="1" stop-color="${H[k < 0 ? 5 : k][1]}"/></radialGradient></defs><rect width="48" height="48" fill="url(#zg${k})"/><g stroke-linecap="round" stroke-linejoin="round" fill="none">${S[s]}</g></svg>`;
})();
