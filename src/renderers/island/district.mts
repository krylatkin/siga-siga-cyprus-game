// Local vector miniatures. Names and user data never enter the SVG markup.
const landmarks = [
  '<path fill="#608b70" d="M0 50V26L23 10l21 24L69 18l31 26v6Z"/><path fill="#fff1d2" d="M13 18l10-8 9 10-10-4Z"/>',
  '<path fill="#fffdf3" d="M58 39l17-26v26Zm20-17 10 17H78Z"/><path fill="#a55332" d="M54 41h38l-8 6H61Z"/>',
  '<path fill="#b46f43" d="M0 14h21l4 14 17 10 4 11H0Z"/><path fill="#fff0bc" d="M0 14h22l1 5H0Z"/>',
  '<path fill="#e1af71" d="M55 44V19h7v25h8V19h7v25h8V19h7v25ZM50 18l24-12 23 12Z"/>',
  '<path fill="#bc7e53" d="M0 45V19h7v6h6v-6h7v6h7v-6h7v17h14v9Z"/><path fill="#ffe5ae" d="M12 45v-8a5 5 0 0 1 10 0v8Z"/>',
  '<path stroke="#794832" stroke-width="3" d="M75 26v22"/><path fill="#e45536" d="M53 28q22-30 44 0Z"/><path fill="#fff8d5" d="M68 28q7-28 14 0Z"/>',
  '<path fill="#518799" d="M0 42V23h13v19h4V9h12v33h4V29h12v13Z"/><path stroke="#fff3cd" stroke-width="5" stroke-dasharray="3 4" d="M23 13v28"/>',
  '<path fill="#447489" d="M60 43V13l12-9v39h5V21l15-9v31Z"/><path stroke="#adf1eb" stroke-width="6" stroke-dasharray="3 4" d="M66 14v25m18-18v19"/>',
];

function villa(x: number, y: number, scale: number) {
  return `<g transform="translate(${x} ${y}) scale(${scale})">
    <path fill="#fff9df" d="M2 14h36v22H2Z"/><path fill="#dbb284" d="M29 14h9v22h-9Z"/>
    <path fill="var(--lot)" stroke="#4b3529" stroke-width="1" d="M0 15 9 3h22l9 12Z"/>
    <path fill="#165665" d="M7 20h6v7H7Zm11 16V23a4 4 0 0 1 8 0v13Z"/>
  </g>`;
}

const buildings = [
  '',
  villa(26, 16, 1.2),
  villa(44, 13, 1) + villa(10, 23, 1),
  villa(30, 2, 1) + villa(8, 24, 1) + villa(51, 24, 1),
  villa(17, 1, .84) + villa(51, 1, .84) + villa(8, 22, .84) + villa(60, 22, .84) +
    '<ellipse cx="51" cy="58" rx="26" ry="8" fill="#12bfdb" stroke="#fffdf0" stroke-width="3"/>',
  `<path fill="#fff8da" d="M10 60V25h20V11h40v14h20v35Z"/>
   <path fill="var(--lot)" d="M6 28l7-9h74l7 9ZM24 14l9-10h34l9 10Z"/>
   <path stroke="#20617b" stroke-width="6" stroke-dasharray="6 4" d="M17 34h67M17 45h67M37 20h27"/>
   <path fill="#124b56" d="M40 60v-4a10 7 0 0 1 20 0v4Z"/>
   <path stroke="#00b6c8" stroke-width="5" d="M23 65h54"/>`,
];

export function district(group: number, level: number, owned: boolean) {
  const inland = group === 0 || group === 4;
  return `<svg viewBox="0 0 100 72" aria-hidden="true" focusable="false">
    <rect width="100" height="72" fill="var(--air,#a8e1eb)"/>
    <circle cx="${group % 2 ? 22 : 76}" cy="18" r="11" fill="#ffe799"/>
    <path fill="${inland ? '#8db477' : '#2faab4'}" d="M0 33h100v39H0Z"/>
    ${landmarks[group]}
    <path fill="#f3ce88" d="M0 45q30 10 58 2t42-1v26H0Z"/>
    <path fill="#588d53" d="M0 62q14-14 40 0t60-9v19H0Z"/>
    <path fill="#206453" d="M6 58Q-2 49 9 22q12 33 2 36Zm80 4q-5-7 6-29 10 25 3 29Z"/>
    ${buildings[level]}
    ${owned ? '<path stroke="#3b3430" stroke-width="3" d="M9 35V4"/><path fill="var(--holder)" stroke="#fff" stroke-width="2" d="M9 5h24l-5 8 5 8H9Z"/>' : ''}
  </svg>`;
}
