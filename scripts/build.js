import {
  renameSync,
  mkdirSync,
  cpSync,
  readdirSync,
  writeFileSync,
  readFileSync,
  rmSync,
} from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url));
const dist = path.join(root, 'dist');
rmSync(dist, { recursive: true, force: true });
cpSync(path.join(root, 'web'), dist, { recursive: true });
cpSync(path.join(root, 'licenses'), path.join(dist, 'licenses'), { recursive: true });
const inventory = () =>
  readdirSync(dist, { recursive: true, withFileTypes: true })
    .filter((f) => f.isFile())
    .map((f) => path.relative(dist, path.join(f.parentPath, f.name)).split(path.sep).join('/'))
    .sort();
const digest = createHash('sha256');
for (const file of inventory()) digest.update(file).update(readFileSync(path.join(dist, file)));
digest.update(readFileSync(path.join(root, 'scripts/build.js')));
const worker = readFileSync(path.join(root, 'scripts/worker.js'), 'utf8');
const version = digest.update(worker).digest('hex').slice(0, 16);
// Previous offline releases intercept even query strings. A new entry point and
// versioned module paths let a shared link boot the whole release immediately.
const folder = 'course-' + version;
const modules = path.join(dist, folder);
mkdirSync(modules);
renameSync(path.join(dist, 'audio'), path.join(modules, 'audio'));
for (const name of readdirSync(dist).filter((n) => n.endsWith('.js'))) {
  renameSync(path.join(dist, name), path.join(modules, name));
}
const css = 'course-' + version + '.css';
renameSync(path.join(dist, 'course.css'), path.join(dist, css));
const html = readFileSync(path.join(dist, 'index.html'), 'utf8')
  .replace('./learn.js', './' + folder + '/learn.js')
  .replace('./course.css', './' + css);
for (const name of ['index.html', 'course.html', 'daily.html', 'review.html', 'start.html'])
  writeFileSync(path.join(dist, name), html);
const list = inventory();
writeFileSync(
  path.join(dist, 'sw.js'),
  `const version="${version}", files=${JSON.stringify(list)};\n` + worker,
);
console.log('Built', list.length, 'assets for', version);
