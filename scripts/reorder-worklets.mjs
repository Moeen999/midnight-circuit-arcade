// Reorders top-level functions so every worklet is defined BEFORE any worklet
// that calls it. The worklets Babel plugin evaluates each worklet's closure at
// its source position, so forward references between worklets become undefined.
import { readFileSync, writeFileSync } from 'node:fs';
for (const file of process.argv.slice(2)) {
  const lines = readFileSync(file, 'utf8').split('\n');
  const start = lines.findIndex((l) => /^(export )?function /.test(l));
  if (start < 0) continue;
  const header = lines.slice(0, start);
  const chunks = [];
  let cur = null;
  for (const l of lines.slice(start)) {
    const m = l.match(/^(export )?function ([A-Za-z0-9_]+)/);
    if (m) {
      let pre = [];
      if (cur) {
        while (cur.lines.length && /^\s*$|^\/\*\*|^\s*\*|^\/\//.test(cur.lines[cur.lines.length - 1])) pre.unshift(cur.lines.pop());
        chunks.push(cur);
      }
      cur = { name: m[2], lines: [...pre, l] };
      continue;
    }
    if (/^\/\* -/.test(l)) continue;
    if (cur) cur.lines.push(l);
  }
  if (cur) chunks.push(cur);
  const names = chunks.map((c) => c.name);
  const deps = chunks.map((c) => {
    const body = c.lines.join('\n');
    return names.filter((n) => n !== c.name && body.includes(n + '(') || (n !== c.name && body.includes(n + ' (')));
  });
  const placed = new Set();
  const out = [];
  let rest = chunks.map((_, i) => i);
  while (rest.length) {
    const pick = rest.find((i) => deps[i].every((d) => placed.has(d)));
    if (pick === undefined) {
      console.error('dependency cycle in', file, rest.map((i) => names[i]));
      process.exit(1);
    }
    out.push(chunks[pick]);
    placed.add(names[pick]);
    rest = rest.filter((i) => i !== pick);
  }
  writeFileSync(file, [...header, ...out.flatMap((c) => c.lines)].join('\n'));
  console.log(file + ' order:', out.map((c) => c.name).join(' > '));
}
