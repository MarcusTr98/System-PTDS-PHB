import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import tailwind from '@tailwindcss/vite';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const read = (name) => readFileSync('frontend/' + name, 'utf8');
function shell() {
  return {
    name: 'offline-shell',
    generateBundle(_, bundle) {
      for (const name of ['index.html', 'sw.js', 'assets/style.css', 'data/outbox.js'])
        this.addWatchFile('frontend/' + name);
      const entry = Object.values(bundle).find((item) => item.isEntry);
      const urls = Object.keys(bundle).map((file) => '/' + file);
      const styles = urls
        .filter((u) => u.endsWith('.css'))
        .map((url) => '<link rel="stylesheet" href="' + url + '">')
        .join('\n');
      const html =
        read('index.html')
          .split('<body')[0]
          .replace('</head>', styles + '</head>') +
        '<body data-group="public"><script type="module" src="/' +
        entry.fileName +
        '"></script></body></html>';
      const stable = {
        'style.css': 'frontend/assets/style.css',
        'background.jpg': 'frontend/assets/background.jpg',
        'manifest.webmanifest': 'frontend/manifest.webmanifest',
        'icon-192.png': 'frontend/assets/icon-192.png',
        'icon-512.png': 'frontend/assets/icon-512.png',
        'data/outbox.js': 'frontend/data/outbox.js',
        'leaflet.js': 'node_modules/leaflet/dist/leaflet.js',
        'leaflet.css': 'node_modules/leaflet/dist/leaflet.css',
        'clusters.js': 'node_modules/leaflet.markercluster/dist/leaflet.markercluster-global.js',
        'clusters.css': 'node_modules/leaflet.markercluster/dist/MarkerCluster.Default.css',
      };
      const shell = ['/', ...Object.keys(stable).map((name) => '/' + name), ...urls];
      const worker = read('sw.js');
      const versionHash = createHash('sha256');
      for (const [fileName, path] of Object.entries(stable)) {
        this.addWatchFile(path);
        const source = readFileSync(path);
        versionHash.update(source);
        this.emitFile({ type: 'asset', fileName, source });
      }
      const version = versionHash
        .update(JSON.stringify(shell))
        .update(html)
        .update(worker)
        .update(read('assets/style.css'))
        .update(read('data/outbox.js'))
        .digest('hex')
        .slice(0, 16);
      this.emitFile({ type: 'asset', fileName: 'index.html', source: html });
      this.emitFile({
        type: 'asset',
        fileName: 'sw.js',
        source: worker
          .replace(/^const CACHE = .*$/m, "const CACHE = 'hong-bang-shell-" + version + "';")
          .replace(/^const SHELL = .*$/m, 'const SHELL = ' + JSON.stringify(shell) + ';'),
      });
    },
  };
}
export default defineConfig({
  publicDir: false,
  plugins: [vue({ template: { transformAssetUrls: false } }), tailwind(), shell()],
  build: { target: 'es2022', outDir: 'frontend/dist', rollupOptions: { input: 'frontend/src/main.js' } },
});
