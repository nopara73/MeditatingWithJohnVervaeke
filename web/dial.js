// A family of continuously changing closed curves. The undulations are
// decorative, deliberately independent of breathing or exercise pace.
const tau = Math.PI * 2;
let lines;
export function renderDial() {
  if (!lines) {
    const count = 58,
      segments = 240;
    const contours = [];
    for (let k = 0; k < count; k++) {
      const t = k / (count - 1),
        offset = 2.7 * t;
      const points = [];
      for (let n = 0; n < segments; n++) {
        const a = (tau * n) / segments;
        const swell =
          Math.sin(a * 3 - offset + 0.5) * 0.069 +
          Math.sin(a * 2 + offset * 1.3 - 1.2) * 0.073 +
          Math.cos(5 * a - offset * 0.46) * 0.031;
        const r = 117 + 36 * t + 96 * swell + Math.sin(t * 4 + a) * 5;
        points.push((180 + r * Math.cos(a)).toFixed(1) + ',' + (180 + r * Math.sin(a)).toFixed(1));
      }
      contours.push(
        '<polygon points="' +
          points.join(' ') +
          '" opacity="' +
          (0.35 + 0.57 * Math.sin(t * Math.PI)).toFixed(2) +
          '"/>',
      );
    }
    lines = contours.join('');
  }
  return `<svg class="contours" aria-hidden="true" viewBox="0 0 360 360" fill="none" stroke-width=".85">
   <defs><linearGradient id="ink" x1="8%" y1="100%" x2="83%" y2="4%">
    <stop stop-color="#b33c24"/><stop offset=".39" stop-color="#e9632d"/>
    <stop offset=".72" stop-color="#ec7736"/><stop offset="1" stop-color="#efa24c"/>
   </linearGradient></defs>
   <g stroke="url(#ink)">${lines}</g>
 </svg>`;
}
