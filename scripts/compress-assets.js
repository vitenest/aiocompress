// Runs after the build: the compression engines are large, so a gzipped copy is stored next to them (31 MB -> 10 MB).
import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { promisify } from 'util';
import { gzip } from 'zlib';

const assets = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist', 'assets');
const files = (await fs.readdir(assets)).filter((name) => /\.(wasm|js|css)$/.test(name));
await Promise.all(files.map(async (name) => {
  const data = await fs.readFile(path.join(assets, name));
  await fs.writeFile(path.join(assets, `${name}.gz`), await promisify(gzip)(data, { level: 9 }));
}));
console.log(`Stored gzipped copies of ${files.length} files`);
