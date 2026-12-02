// Loads modules through the real Babel config and fails if any worklet's
// captured closure contains `undefined` (a forward-referenced worklet).
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
const require = createRequire(import.meta.url);
const babel = require('@babel/core');
const opts = { configFile: './babel.config.js', babelrc: false, caller: { name: 'metro', platform: 'android', bundler: 'metro' } };
require.extensions['.ts'] = (mod, filename) => {
  // Expose internal (non-exported) functions too so their closures can be inspected.
  let src = readFileSync(filename, 'utf8');
  const all = [...src.matchAll(/^(?:export )?function ([A-Za-z0-9_]+)/gm)].map((m) => m[1]);
  const exported = new Set([...src.matchAll(/^export (?:function|const) ([A-Za-z0-9_]+)/gm)].map((m) => m[1]));
  const internal = all.filter((n) => !exported.has(n));
  src += `\nexport { ${internal.join(', ')} };\n`;
  mod._compile(babel.transformSync(src, { ...opts, filename }).code, filename);
};
let bad = 0;
let total = 0;
for (const file of process.argv.slice(2)) {
  const mod = require(resolve(file));
  for (const [name, fn] of Object.entries(mod)) {
    if (typeof fn !== 'function' || !Array.isArray(fn.__closure)) continue;
    total++;
    const missing = fn.__closure.map((v, i) => (v === undefined ? i : -1)).filter((i) => i >= 0);
    if (missing.length) {
      bad++;
      console.log(`BROKEN ${file}: ${name} -> closure index ${missing.join(', ')} is undefined`);
    }
  }
}
console.log(`${total} worklets checked, ${bad} broken`);
process.exit(bad || !total ? 1 : 0);
