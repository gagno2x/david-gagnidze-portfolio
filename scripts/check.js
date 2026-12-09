// Quality check after building: npm run check
// - every internal link / src points to a file that exists in dist/
// - every <img> has an alt attribute
// - each page has exactly one <h1>, a <title> and a meta description
// - lists remaining [[TODO]] placeholders so you know what content is still missing

import { readdir, readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join, dirname, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
process.env.SHOW_TODOS ??= '1'; // list placeholders; the public build hides them
const { build } = await import('../build.js');

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = join(ROOT, 'dist');

await build({ quiet: true });

async function walk(dir) {
  const out = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) out.push(...await walk(p)); else out.push(p);
  }
  return out;
}

const problems = [];
const todos = [];
const files = (await walk(DIST)).filter((f) => f.endsWith('.html'));

for (const file of files) {
  const rel = file.slice(DIST.length);
  const src = await readFile(file, 'utf8');
  if ((src.match(/<h1[\s>]/g) || []).length !== 1) problems.push(`${rel}: should have exactly one <h1>`);
  if (!/<title>[^<]+<\/title>/.test(src)) problems.push(`${rel}: missing <title>`);
  if (!/<meta name="description"/.test(src)) problems.push(`${rel}: missing meta description`);
  for (const m of src.matchAll(/<img\b[^>]*>/g)) if (!/\balt=/.test(m[0])) problems.push(`${rel}: <img> without alt`);
  for (const m of src.matchAll(/(?:href|src)="(\/[^"#?]*)/g)) {
    let target = join(DIST, decodeURIComponent(m[1]));
    if (!extname(target)) target = existsSync(join(target, 'index.html')) ? join(target, 'index.html') : target + '.html';
    if (!existsSync(target)) problems.push(`${rel}: broken link ${m[1]}`);
  }
  for (const m of src.matchAll(/class="todo"[^>]*>([^<]*)</g)) todos.push(`${rel}: ${m[1]}`);
}

console.log(`Checked ${files.length} pages.`);
if (todos.length) {
  console.log(`\n${todos.length} placeholder(s) still waiting for content:`);
  for (const t of [...new Set(todos)]) console.log('  • ' + t);
}
if (problems.length) {
  console.log(`\n✗ ${problems.length} problem(s):`);
  for (const p of problems) console.log('  • ' + p);
  process.exit(1);
}
console.log('\n✓ No broken links or structural problems.');
