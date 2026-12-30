// Keep the existing single-file distribution usable without a server or runtime dependency.
import { build } from 'esbuild';
import { readFile, writeFile } from 'node:fs/promises';

const { outputFiles } = await build({
  entryPoints: ['src/app.js'],
  bundle: true,
  format: 'iife',
  write: false,
  external: ['https://*'],
});
const template = await readFile('src/index.html', 'utf8');
const styles = await readFile('src/styles.css', 'utf8');
const html = template
  .replace('/* styles */', () => styles.trimEnd())
  .replace('/* application */', () => outputFiles[0].text.trimEnd());

if (process.argv.includes('--check')) {
  if (html !== (await readFile('index.html', 'utf8'))) {
    throw new Error('index.html is out of date. Run npm run build.');
  }
} else {
  await writeFile('index.html', html);
}
