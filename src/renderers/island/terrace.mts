// Orthographic miniatures, drawn back to front. The CSS camera then projects
// each piece with the same perspective as its clickable plot.
function house(x: number, y: number, size: number, floors = 1) {
  const height = floors * 19;
  const windows = Array.from({ length: floors }, (_, i) => `
    <g transform="translate(0 ${i * 19})" fill="var(--windows,#155767)">
      <path d="M5 8l6 3v9l-6-3Zm11 6 6 3v9l-6-3Zm19 2 6-3v9l-6 3Zm11-6 6-3v9l-6 3Z"/>
      <path d="M2 19l26 13 27-14" stroke="#ad805b" fill="none" stroke-width="2"/>
    </g>`).join('');
  return `<g transform="translate(${x} ${y}) scale(${size})">
    <path d="M0 0 29 15v${height}L0 ${height}Z" fill="#ffefca"/>
    <path d="M29 15 57 0v${height}L29 ${height + 15}Z" fill="#db995c"/>
    ${windows}
    <path fill="var(--lot,#e56339)" stroke="#874e37" stroke-width="1.6" d="M-4 0 22-15l17-4 22 19-32 17Z"/>
    <path fill="#fff" opacity=".32" d="M-4 0 22-15l17-4-10 36Z"/>
    <path fill="#5d2f28" opacity=".25" d="M29 17 39-19 61 0Z"/>
    <path fill="none" stroke="#ffedba" stroke-width="2" d="M-4 0 29 17 61 0"/>
  </g>`;
}

const stages = [
  '', house(18, 19, 1.12),
  house(39, 10, .87) + house(6, 28, .9),
  house(30, 2, .75, 2) + house(4, 25, .79) + house(51, 26, .76),
  house(6, 5, .76, 2) + house(50, 5, .76, 2) + house(26, 22, .76) +
    '<path d="M14 54 46 43 85 53 51 66Z" fill="#18c5de" stroke="#fff4d3" stroke-width="4"/>',
  house(2, 20, .7, 2) + house(57, 20, .7, 2) + house(27, -5, .82, 3) +
    '<path fill="#ffe576" stroke="#955022" d="M50 0l3 6 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1Z"/>',
];

export function terraceLot(level: number, owned: boolean) {
  return `<svg viewBox="0 -22 100 104" aria-hidden="true">
    <path fill="#9f6947" d="M1 43v14l47 24 51-24V43Z"/>
    <path fill="#e1aa63" d="M1 43v14l47 24V67Z"/>
    <path fill="#97c263" stroke="#486c49" stroke-width="2" d="M1 43 51 19 99 43 48 67Z"/>
    <path fill="#1b684e" d="M8 45Q0 24 12 4q13 35 2 41Zm74-3q-7-17 4-44 12 38 3 44Z"/>
    ${stages[level]}
    ${owned ? '<path stroke="#513e31" stroke-width="3" d="M11 45V-10"/><path fill="var(--holder)" stroke="#fff" stroke-width="2" d="M10-10h27L30 0l7 8H10Z"/>' : ''}
  </svg>`;
}

const town = [
  [245,251,.86], [310,246,.95], [366,268,.76], [179,276,.96],
  [253,300,1.08], [392,304,1.04], [151,327,.9], [212,353,.96],
  [313,349,1.12], [380,374,.86], [262,390,1],
].map(([x,y,size]) => house(x,y,size)).join('');

export const archipelago = `<svg viewBox="0 0 640 640" aria-hidden="true">
  <defs>
    <linearGradient id="lagoon" x2=".28" y2="1">
      <stop stop-color="var(--surf)"/><stop offset=".62" stop-color="var(--sea)"/><stop offset="1" stop-color="#124868"/>
    </linearGradient>
    <pattern id="water-lines" width="102" height="72" patternUnits="userSpaceOnUse">
      <path d="M6 22h23m8 0h6M61 49h32M32 63h10" stroke="#ffffdb" stroke-width="3" stroke-linecap="round"/>
    </pattern>
    <g id="cypress">
      <ellipse cx="9" cy="0" rx="17" ry="5" fill="#274237" opacity=".36"/>
      <path d="M0 0v-22" stroke="#583f2c" stroke-width="5"/>
      <path fill="#17544b" d="M0-69Q29-7 0-5-29-8 0-69"/>
      <path fill="#589553" d="M0-69Q-25-10-3-9Z"/>
    </g>
    <g id="skiff">
      <ellipse rx="40" ry="8" fill="#073b54" opacity=".5"/>
      <path fill="#fff2c4" d="M-36-14h74L25 1h-48ZM-3-83-33-19H-3Z"/>
      <path fill="#fc8852" d="M2-70 31-19H2Z"/>
      <path fill="#183c57" d="M-36-12h74l-6 7h-62Z"/>
    </g>
  </defs>
  <rect width="640" height="640" fill="url(#lagoon)"/>
  <path class="sea-glints" d="M-110 0h760v640h-760Z" fill="url(#water-lines)" opacity=".32"/>
  <g transform="translate(316 357)">
    <ellipse rx="268" ry="158" fill="var(--surf)" opacity=".56"/>
    <ellipse class="breakers" rx="252" ry="142" fill="none" stroke="#fffadb" stroke-width="6" stroke-dasharray="48 12 6 9"/>
  </g>
  <path fill="#895339" d="M72 331 282 238 555 317v54L343 481l-85-7-186-99Z"/>
  <path fill="#c38750" d="M72 331 297 424v54l-39-4-186-99Z"/>
  <path fill="#ffda91" d="M72 331 298 202 555 317 302 454Z"/>
  <path fill="#71aa60" d="M87 323 295 215 529 315 299 433Z"/>
  <path fill="#3c7855" d="M138 302 290 215 445 292 289 373 138 317Z"/>
  <path fill="#a3c85d" d="M138 302 288 209 445 277 289 353Z"/>
  <path stroke="#ffe8b7" stroke-width="14" fill="none" d="M110 319 303 420 505 312M200 368l179-98M218 273l169 96"/>
  <g fill="#bf793c" stroke="#71432e" stroke-width="3">
    <path d="M361 429 385 415 528 491 506 503Z"/>
    <path d="M481 508 536 478 551 487 496 518Z"/>
  </g>
  <use href="#cypress" x="225" y="266"/><use href="#cypress" x="315" y="238"/>
  <use href="#cypress" x="424" y="293"/><use href="#cypress" x="446" y="308"/>
  ${town}
  <use href="#cypress" x="141" y="341"/><use href="#cypress" x="196" y="362"/>
  <use href="#cypress" x="366" y="392"/><use href="#cypress" x="241" y="410"/>
  <g transform="translate(477 340)">
    <path fill="#113b52" opacity=".3" d="M-12 11 20-8l46 17-28 15Z"/>
    <path fill="#fff4db" d="M-25 0-14-112h28L25 0Q0 18-25 0"/>
    <path fill="#d95239" d="M-21-35l3-24q18 9 36 0l3 24q-21 10-42 0M-16-84l2-19h28l2 19q-16 8-32 0"/>
    <path fill="#402c36" opacity=".2" d="M4-112H14L25 0 4 8Z"/>
    <path fill="#12364a" d="M-20-112h40v8h-40Zm4 0v-26l16-18 16 18v26Z"/>
    <path fill="#ffdc71" d="M-10-133h20v17h-20Z"/>
    <g transform="translate(0 -124)"><path class="beacon" d="M0 0-185-37v74Z" fill="#fff6a6" fill-opacity=".42"/></g>
  </g>
  <g transform="translate(117 481)"><g class="yacht"><use href="#skiff"/></g></g>
  <g transform="translate(434 555)"><g class="sailing"><use href="#skiff"/></g></g>
  <path class="twilight" d="M0 0h640v640H0z" fill="#0d143b"/>
  <path class="lights" d="M95 374 290 474 374 449 509 513" stroke="#ffde76" stroke-width="6" fill="none" stroke-linecap="round" stroke-dasharray="1 17"/>
</svg>`;
