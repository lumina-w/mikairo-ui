import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const distRoot = path.resolve('dist');
const declarationFiles = [];
// Astro components ship as source, so their @/ imports are rewritten verbatim.
const astroFiles = [];

function collect(directory) {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const entryPath = path.join(directory, entry.name);
    if (entry.isDirectory()) collect(entryPath);
    else if (entry.name.endsWith('.d.ts')) declarationFiles.push(entryPath);
    else if (entry.name.endsWith('.astro')) astroFiles.push(entryPath);
  }
}

function declarationPath(modulePath) {
  const base = path.resolve(distRoot, modulePath);
  // Assets (stylesheets, images with a Vite query) keep the path they had under src.
  if (/\.(css|svg|png|jpe?g|webp|woff2?)(\?.*)?$/.test(modulePath)) return base;
  for (const candidate of [`${base}.d.ts`, path.join(base, 'index.d.ts')]) {
    try {
      readFileSync(candidate);
      return candidate;
    } catch {
      // Try the next TypeScript module shape.
    }
  }
  throw new Error(`Cannot resolve declaration alias @/${modulePath} from dist.`);
}

collect(distRoot);
for (const file of declarationFiles) {
  const source = readFileSync(file, 'utf8');
  const rewritten = source.replace(/(['"])@\/([^'"]+)\1/g, (_match, quote, aliasPath) => {
    const target = declarationPath(aliasPath);
    let relative = path.relative(path.dirname(file), target).split(path.sep).join('/');
    relative = relative.replace(/\.d\.ts$/, '');
    if (!relative.startsWith('.')) relative = `./${relative}`;
    return `${quote}${relative}${quote}`;
  });
  if (rewritten !== source) writeFileSync(file, rewritten);
}

for (const file of astroFiles) {
  const source = readFileSync(file, 'utf8');
  const rewritten = source.replace(/(['"])@\/([^'"]+)\1/g, (_match, quote, aliasPath) => {
    let relative = path
      .relative(path.dirname(file), path.resolve(distRoot, aliasPath))
      .split(path.sep)
      .join('/');
    if (!relative.startsWith('.')) relative = `./${relative}`;
    return `${quote}${relative}${quote}`;
  });
  if (rewritten !== source) writeFileSync(file, rewritten);
}
