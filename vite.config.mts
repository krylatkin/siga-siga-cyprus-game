import { lstatSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig } from 'vite';

const root = resolve(import.meta.dirname, 'src');
const outDir = resolve(import.meta.dirname, 'build');

export default defineConfig({
  root,
  base: './',
  publicDir: false,
  // Vite считает URL с ?v= неизменяемыми, хотя при разработке файлы меняются.
  server: { headers: { 'Cache-Control': 'no-cache' } },
  build: { outDir, emptyOutDir: true, modulePreload: { polyfill: false } },
  plugins: [{
    name: 'classic-scripts',
    apply: 'build',
    enforce: 'pre',
    configResolved(config) {
      if (resolve(config.root, config.build.outDir) !== outDir ||
          lstatSync(outDir, { throwIfNoEntry: false })?.isSymbolicLink()) {
        throw new Error('Сборка разрешена только в каталоге build/ без символьной ссылки.');
      }
    },
    transform(html, id) {
      if (!id.endsWith('/index.html')) return;
      // Отложенные Classic-скрипты выполняются после модуля движка в порядке HTML.
      const script = /<script\s+defer\s+src\s*=\s*["'](?:\.\/)?([\w-]+\.js)(?:[?#][^"']*)?["']/gi;
      return html.replace(script, (tag, fileName: string) => {
        const path = resolve(root, fileName);
        this.addWatchFile(path);
        this.emitFile({ type: 'asset', fileName, source: readFileSync(path) });
        return tag + ' vite-ignore';
      });
    },
  }],
});
