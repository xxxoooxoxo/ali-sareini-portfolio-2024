// Tiny two-tone sprites, aligned to the same 16px grid as the radar markings.
const sprites = {
  radio: `<path d="M2 6h1V5h2V4h2V3h2V2h2V1h3v1h-2v1h-2v1H8v1H6v1h8v1h1v8H1V7h1z" fill="#e9ce93"/>
    <path d="M2 7h12v2H2zm1 3h6v4H3zm8 0h2v3h-2z" fill="#283835"/>
    <path d="M9 7h1v2H9z" fill="#ff9958"/><path d="M4 11h4v1H4zm0 2h4v1H4z" fill="#879886"/>`,
  phone: `<path d="M10 0h2v3h1v12h-1v1H4v-1H3V3h1V2h6z" fill="#d4d3bf"/>
    <path d="M5 4h6v5H5z" fill="#476657"/><path d="M6 5h4v2H6z" fill="#c6e6ae"/>
    <path d="M5 10h2v1H5zm4 0h2v1H9zm-4 2h2v1H5zm4 0h2v1H9z" fill="#364341"/> `,
  bag: `<path d="M2 5h2V3h2V1h4v2h2v2h2v7h-1v3H3v-3H2z" fill="#cc955e"/>
    <path d="M4 5h8v1H4zM2 8h12v2H2zM4 13h8v1H4z" fill="#70462d"/>
    <path d="M6 8h4v3H6zM6 2h4v1H6z" fill="#ffedbd"/>`,
  cat: `<path d="M1 2h2v1h2v2h6V3h2V2h2v10h-2v2H3v-2H1z" fill="#d99b59"/>
    <path d="M1 3h1v2h1v2H1zm14 0h-1v2h-1v2h2zM6 5h1v3H6zm3 0h1v3H9z" fill="#945739"/>
    <path d="M4 8h2v2H4zm6 0h2v2h-2z" fill="#28272a"/>
    <path d="M4 11h8v2h-2v1H6v-1H4z" fill="#fff1ce"/><path d="M7 10h2v2H7z" fill="#623634"/>`,
  gear: `<path d="M1 3h14v11H1zm5-2h4v2H6z" fill="#a6b1a8"/><path d="M1 7h14v2H1zm2 5h10v1H3z" fill="#465656"/><path d="M6 6h4v4H6z" fill="#ffdd91"/>`,
  'lawn-flyer': `<path d="M2 1h12v14H2z" fill="#fff3c8"/><path d="M3 2h10v3H3z" fill="#b4482c"/>
    <path d="M4 8h1V7h2V6h2v1h2v1h1v1H4zm0 2h1v2H4zm3 0h2v2H7zm4 0h1v2h-1zm-8 3h10v1H3z" fill="#794637"/>`,
  'carnival-pin': `<path d="M5 0h6v1h2v2h2v2h1v6h-1v2h-2v2h-2v1H5v-1H3v-2H1v-2H0V5h1V3h2V1h2z" fill="#efc670"/>
    <circle cx="8" cy="8" r="6.7" fill="#25675b"/><path d="M8 3v10M3 5l10 6M3 11l10-6M6 4l2 2 2-2M6 12l2-2 2 2" stroke="#e8f8dd" fill="none" stroke-width="1.4"/>`,
  'yc-marker': `<g transform="rotate(40 8 8)"><path d="M5 0h6v15H5z" fill="#ffe7c2"/>
    <path d="M5 0h6v6H5zm0 13h6v2H5z" fill="#ff742a"/><path d="M6 7h4v4H6z" fill="#454541"/><path d="M6 1h1v4H6z" fill="#ffd486"/></g>`,
  'sea-glass': `<path d="M1 9L6 2l6 1 3 8-7 4-6-2z" fill="#67d5b6"/>
    <path d="M1 9l6 2 8 0-7 4-6-2zM12 3l3 8H7z" fill="#339987"/>
    <path d="M1 9l5-7 6 1-6 2zM5 8l2-2-1 3z" fill="#e2ffe8"/>`,
  'office-badge': `<path d="M5 0h2v3h2V0h2v4H5z" fill="#62ddd1"/><path d="M3 3h10v12H3z" fill="#e9eedf"/>
    <path d="M3 4h10v3H3zM5 9h3v3H5zm4 0h2v1H9zm0 2h2v1H9z" fill="#195578"/>`,
  tape: `<path d="M0 2h16v12H0z" fill="#263430"/><path d="M1 3h14v6H1z" fill="#e8c471"/>
    <path d="M3 5h10v3H3zM2 10h12v1H2z" fill="#b14b33"/><path d="M3 5h3v3H3zm7 0h3v3h-3z" fill="#ffefd4"/>`,
};

export function icon(id) {
  return `<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" shape-rendering="crispEdges">${sprites[id]}</svg>`;
}
