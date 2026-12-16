// DuoScrolls mark: two screens sharing the same moment.
const screens = `
  <rect x="120" y="104" width="180" height="264" rx="44" fill="#ffffff" fill-opacity="0.5" transform="rotate(-9 210 236)"/>
  <rect x="207" y="139" width="190" height="274" rx="46" fill="#ffffff" stroke="#b5665f" stroke-width="12" transform="rotate(7 302 276)"/>
  <path d="M278 233 L344 276 L278 319 Z" fill="#b5605a" stroke="#b5605a" stroke-width="18" stroke-linejoin="round" transform="rotate(7 302 276)"/>
`;

export function logoSvg({ maskable = false } = {}) {
  const art = maskable
    ? `<g transform="translate(256 256) scale(0.84) translate(-256 -256)">${screens}</g>`
    : screens;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#d38a82"/><stop offset="1" stop-color="#a85f58"/>
  </linearGradient></defs>
  <rect width="512" height="512" rx="${maskable ? 0 : 113}" fill="url(#bg)"/>${art}</svg>`;
}
