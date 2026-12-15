import { cpSync, readdirSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url));
const dist = path.join(root, 'dist');
rmSync(dist, { recursive: true, force: true });
cpSync(path.join(root, 'web'), dist, { recursive: true });
cpSync(path.join(root, 'licenses'), path.join(dist, 'licenses'), { recursive: true });
const list = readdirSync(dist, { recursive: true, withFileTypes: true })
  .filter((f) => f.isFile())
  .map((f) => path.relative(dist, path.join(f.parentPath, f.name)).split(path.sep).join('/'))
  .sort();
const digest = createHash('sha256');
for (const file of list) digest.update(file).update(readFileSync(path.join(dist, file)));
const worker = readFileSync(path.join(root, 'scripts/worker.js'), 'utf8');
const version = digest.update(worker).digest('hex').slice(0, 16);
writeFileSync(
  path.join(dist, 'sw.js'),
  `const version="${version}", files=${JSON.stringify(list)};\n` + worker,
);
console.log('Built', list.length, 'assets for', version);
