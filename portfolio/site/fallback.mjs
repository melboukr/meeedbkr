// An isometric plan of the route remains behind the text until WebGL is ready.
export function renderFallback(projects) {
  const stops = [null, ...projects, null];
  const points = stops.map((_, index) => {
    const position = index / (stops.length - 1);
    return {
      x: 65 + 315 * position + 38 * Math.sin(position * Math.PI * 3),
      y: 270 - 175 * position + 27 * Math.sin(position * Math.PI * 4),
    };
  });
  const route = points.map(({ x, y }, i) => (i ? 'L' : 'M') + x + ',' + y).join(' ');
  const towers = points.map(({ x, y }, i) => {
    const height = i === 0 || i === points.length - 1 ? 30 : 17 + i % 3 * 9;
    return `<g class="plan-stop" transform="translate(${x} ${y})">
      <ellipse class="plan-halo" rx="24" ry="12"/>
      <path class="plan-foot" d="M-13 0 0 -7 13 0 0 7Z"/>
      <path class="plan-spire" d="M-6 -2v-${height}l6 -3 6 3v${height}l-6 3Z"/>
      <circle class="plan-lamp" cy="-${height + 4}" r="3.2"/>
    </g>`;
  }).reverse().join('');
  return `<div class="fallback-art"><svg class="route-plan" viewBox="0 0 450 340" aria-hidden="true" focusable="false">
    <defs><pattern id="plan-grid" width="48" height="26" patternUnits="userSpaceOnUse">
      <path d="M0 0 48 26M48 0 0 26" fill="none" stroke="currentColor" opacity=".14"/>
    </pattern></defs>
    <path d="M10 238 286 39 444 107 163 316Z" fill="url(#plan-grid)"/>
    <path class="plan-track" d="${route}" transform="translate(0 3)"/>
    <path class="plan-signal" d="${route}"/>${towers}
  </svg></div>`;
}
