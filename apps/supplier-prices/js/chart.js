// One item's price lines: one step line per supplier, as an SVG.
const NS = 'http://www.w3.org/2000/svg';
export const COLORS = ['#2f7dd1', '#d9822b', '#2e9e6a', '#9b59b6', '#c0392b', '#16a2a2'];

function el(name, attrs, text) {
  const e = document.createElementNS(NS, name);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (text != null) e.textContent = text;
  return e;
}

export function draw(svg, lines, suppliers, now, money, day) {
  svg.textContent = '';
  const W = 900, H = 340, L = 64, R = 16, T = 14, B = 34;
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  const pts = Object.values(lines).flat();
  if (!pts.length) return;
  const t0 = Math.min(...pts.map(p => p[0])), t1 = now;
  let lo = Math.min(...pts.map(p => p[1])), hi = Math.max(...pts.map(p => p[1]));
  const pad = Math.max((hi - lo) * 0.15, hi * 0.03, 0.05); lo = Math.max(0, lo - pad); hi += pad;
  const x = t => L + (t - t0) / Math.max(1, t1 - t0) * (W - L - R);
  const y = v => T + (hi - v) / (hi - lo) * (H - T - B);
  for (let i = 0; i <= 4; i++) {
    const v = lo + (hi - lo) * i / 4;
    svg.append(el('line', { x1: L, x2: W - R, y1: y(v), y2: y(v), class: 'grid' }));
    svg.append(el('text', { x: L - 8, y: y(v) + 4, 'text-anchor': 'end', class: 'ax' }, money(v)));
  }
  for (let i = 0; i <= 5; i++) {
    const tt = t0 + (t1 - t0) * i / 5;
    svg.append(el('text', { x: x(tt), y: H - 10, 'text-anchor': i === 0 ? 'start' : i === 5 ? 'end' : 'middle', class: 'ax' }, day(tt)));
  }
  suppliers.forEach((sup, i) => {
    const p = lines[sup];
    if (!p || !p.length) return;
    let d = `M${x(p[0][0])},${y(p[0][1])}`;
    for (let k = 1; k < p.length; k++) d += ` H${x(p[k][0])} V${y(p[k][1])}`;
    d += ` H${x(t1)}`;
    const c = COLORS[i % COLORS.length];
    svg.append(el('path', { d, fill: 'none', stroke: c, 'stroke-width': 2.5 }));
    for (const [t, v] of p) {
      const dot = el('circle', { cx: x(t), cy: y(v), r: 4, fill: c });
      dot.append(el('title', {}, `${sup} · ${day(t)} · ${money(v)}`));
      svg.append(dot);
    }
  });
}
