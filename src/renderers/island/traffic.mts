// The roads share the 640 × 640 coordinates of their respective harbour.
export function traffic(tilted: boolean) {
  const route = tilted ? 'M108 321L303 424 504 316' : 'M-25 399L253 383 292 387';
  const car = tilted
    ? `<rect x="-14" y="-7" width="28" height="14" rx="5" fill="currentColor"/>
       <path fill="#154355" d="M-9-5H7l3 2v6L7 5H-9Z"/>
       <rect x="-6" y="-5" width="10" height="10" rx="2" fill="currentColor"/>
       <path stroke="#fff4b7" stroke-width="3" d="M12-5v3m0 4v3"/>`
    : `<path fill="currentColor" d="M-18 1v-8l5-1 5-9H7l7 9 6 2v7Z"/>
       <path fill="#18455a" d="M-10-9l4-6h5v6Zm12 0v-6h4l5 6Z"/>
       <circle cx="-10" r="4" fill="#172f3d"/><circle cx="12" r="4" fill="#172f3d"/>
       <path stroke="#fff8b6" stroke-width="3" d="M16-4h4"/>`;
  return `<g class="traffic">
    <path d="${route}" fill="none" stroke="#6b665e" stroke-width="${tilted ? 17 : 10}"/>
    <path d="${route}" fill="none" stroke="#fff3c8" stroke-dasharray="11 8" stroke-width="2"/>
    <g class="island-car" style="offset-path:path('${route}')" color="#e9472f">${car}</g>
    <g class="island-car return-car" style="offset-path:path('${route}')" color="#ffc33e">${car}</g>
  </g>`;
}
