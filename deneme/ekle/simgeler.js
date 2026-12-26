// Tür seçerken görünen küçük çizimler. Mobilyanınki gerçek şablondan çizilir (cizim.js).
const s = ic => `<svg viewBox="0 0 96 72" aria-hidden="true">${ic}</svg>`;

export const SIMGE = {
  vazo: s('<path d="M40 8h16l-2 11c0 5 13 12 13 27 0 11-6 18-10 20H39c-4-2-10-9-10-20 0-15 13-22 13-27z" fill="#2f7f86"/><path d="M40 8h16l-2 11c0 3 5 7 9 13H33c4-6 9-10 9-13z" fill="#efe4cf"/>'),
  saksi: s('<path d="M27 18h42l-6 48H33z" fill="#c8704a"/><path d="M23 9h50v13H23z" fill="#d98560"/>'),
  kase: s('<path d="M16 26h64c0 20-13 32-26 34H42C29 58 16 46 16 26z" fill="#7a9b76"/><ellipse cx="48" cy="26" rx="32" ry="6" fill="#dfe8d6"/>'),
  abajur: s('<path d="M36 8h24l13 30H23z" fill="#e8d9b8"/><path d="M45 38h6v6c7 3 9 8 9 13 0 5-3 8-5 9H41c-2-1-5-4-5-9 0-5 2-10 9-13z" fill="#5f8f7a"/>'),
  tablo: s('<path d="M14 8h68v56H14z" fill="#3b4a40"/><path d="M20 14h56v44H20z" fill="#e9dcc3"/><path d="M20 58V46l16-15 14 13 9-8 17 15v7z" fill="#5f8f7a"/><circle cx="61" cy="25" r="5" fill="#f2b632"/>'),
  hali: s('<path d="M24 14h48l16 44H8z" fill="#b4553a"/><path d="M28 19h40l11 34H17z" fill="none" stroke="#f0d9b5" stroke-width="3"/><path d="M48 25l13 11-13 11-13-11z" fill="#f0d9b5"/>'),
  'hali-yuvarlak': s('<ellipse cx="48" cy="38" rx="40" ry="22" fill="#c29a5b"/><ellipse cx="48" cy="38" rx="28" ry="15" fill="none" stroke="#f3e3c3" stroke-width="3"/><ellipse cx="48" cy="38" rx="14" ry="7.500" fill="none" stroke="#f3e3c3" stroke-width="3"/>'),
  kutu: s('<path d="M20 24h42v40H20z" fill="#d0a869"/><path d="M20 24L32 10h42L62 24z" fill="#e4c48f"/><path d="M62 24l12-14v38L62 64z" fill="#a9824a"/>'),
};

// Kapak seçenekleri: menteşe hangi yanda, kulp nerede
const dolap = ic => `<svg viewBox="0 0 40 34" aria-hidden="true"><path d="M3 2h34v30H3z" fill="none" stroke="currentColor" stroke-width="2.500"/>${ic}</svg>`;
const kulp = x => `<circle cx="${x}" cy="17" r="2.300" fill="currentColor"/>`;
export const KAPAK = {
  yok: dolap(''),
  sol: dolap(`<path d="M5 4h30v26H5z" fill="currentColor" opacity=".18"/>${kulp(31)}`),
  sag: dolap(`<path d="M5 4h30v26H5z" fill="currentColor" opacity=".18"/>${kulp(9)}`),
  cift: dolap(`<path d="M5 4h30v26H5z" fill="currentColor" opacity=".18"/><path d="M20 2v30" stroke="currentColor" stroke-width="2"/>${kulp(16)}${kulp(24)}`),
};

const alt = ic => `<svg viewBox="0 0 40 34" aria-hidden="true"><path d="M4 2h32v18H4z" fill="currentColor" opacity=".18"/><path d="M4 2h32v18H4z" fill="none" stroke="currentColor" stroke-width="2.500"/>${ic}<path d="M0 32.500h40" stroke="currentColor" stroke-width="1.500" opacity=".5"/></svg>`;
export const TABAN = {
  yok: `<svg viewBox="0 0 40 34" aria-hidden="true"><path d="M4 13h32v18H4z" fill="currentColor" opacity=".18"/><path d="M4 13h32v18H4z" fill="none" stroke="currentColor" stroke-width="2.500"/><path d="M0 32.500h40" stroke="currentColor" stroke-width="1.500" opacity=".5"/></svg>`,
  ayak: alt('<path d="M9 21l1.500 10M31 21l-1.500 10" stroke="currentColor" stroke-width="3"/>'),
  baza: alt('<path d="M7 21h26v10H7z" fill="currentColor" opacity=".55"/>'),
};
