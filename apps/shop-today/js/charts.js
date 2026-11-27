// Small SVG charts: a sparkline and hourly bars with a line.
const NS = 'http://www.w3.org/2000/svg';

export function sparkline(values, { w = 160, h = 36 } = {}) {
  const v = values.map(x => (x == null || isNaN(x) ? 0 : x));
  const lo = Math.min(...v, 0), hi = Math.max(...v, 1e-9);
  const x = i => (v.length < 2 ? w / 2 : (i * (w - 4)) / (v.length - 1) + 2);
  const y = n => h - 3 - ((n - lo) / (hi - lo || 1)) * (h - 6);
  const pts = v.map((n, i) => `${x(i).toFixed(1)},${y(n).toFixed(1)}`).join(' ');
  const last = v.length - 1;
  return `<svg class="spark" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true">
    <polyline points="${pts}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>
    <circle cx="${x(last)}" cy="${y(v[last])}" r="2.8" fill="var(--accent)"/></svg>`;
}

export function hourly(today, yesterday, hourNow, labels) {
  const w = 720, h = 200, padL = 28, padB = 22, padT = 8;
  const max = Math.max(1, ...today, ...yesterday);
  const bw = (w - padL) / 24;
  const y = n => padT + (h - padT - padB) * (1 - n / max);
  let s = `<svg viewBox="0 0 ${w} ${h}" class="hours" role="img" aria-label="${labels.title}">`;
  const step = max <= 5 ? 1 : Math.ceil(max / 4);
  for (let g = 0; g <= max; g += step) {
    s += `<line x1="${padL}" x2="${w}" y1="${y(g)}" y2="${y(g)}" class="grid"/><text x="${padL - 6}" y="${y(g) + 4}" class="ax" text-anchor="end">${g}</text>`;
  }
  today.forEach((n, i) => {
    if (i > hourNow) return;
    const x = padL + i * bw + bw * 0.18;
    s += `<rect x="${x}" y="${y(n)}" width="${bw * 0.64}" height="${Math.max(0, h - padB - y(n))}" rx="2" class="bar${i === hourNow ? ' now' : ''}"><title>${i}:00 · ${n}</title></rect>`;
  });
  const pts = yesterday.map((n, i) => `${(padL + i * bw + bw / 2).toFixed(1)},${y(n).toFixed(1)}`).join(' ');
  s += `<polyline points="${pts}" class="yline"/>`;
  for (let i = 0; i < 24; i += 3) s += `<text x="${padL + i * bw + bw / 2}" y="${h - 6}" class="ax" text-anchor="middle">${labels.hour(i)}</text>`;
  return s + '</svg>';
}
