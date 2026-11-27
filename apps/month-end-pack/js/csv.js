// CSV out: plain comma-separated values, quoted where needed.
const cell = v => {
  if (v == null) return '';
  const s = String(v);
  return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
};

export function toCSV(head, rows) {
  return [head.join(','), ...rows.map(r => head.map(h => cell(r[h])).join(','))].join('\n') + '\n';
}

export function save(name, text) {
  if (forge.files.save) return forge.files.save(name, text, 'text/csv');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type: 'text/csv' }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
