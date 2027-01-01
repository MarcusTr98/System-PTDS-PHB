import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { brotliCompress, constants, gzip } from 'node:zlib';
import { defineConfig } from 'vite';
import { transform } from 'lightningcss';
import vue from '@vitejs/plugin-vue';
import tailwind from '@tailwindcss/vite';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

const read = (name) => readFileSync('frontend/' + name, 'utf8');
// Keep the original cascade and stable offline URL.
const stylesheets = [
  'base',
  'public-portal',
  'panels',
  'public-directory',
  'controls',
  'profile',
  'operations',
  'staff',
  'field',
  'navigation',
  'sidebar',
  'forms',
  'branding',
  'account',
  'responsive-header',
  'overview-map',
  'citizen',
  'activity',
  'areas-contact',
  'theme',
  'staff-cards',
].map((name) => 'frontend/src/styles/' + name + '.css');
function shell() {
  return {
    name: 'offline-shell',
    // Store integer deltas at source precision, independently per road.
    resolveId(id) {
      if (id === 'virtual:roads') return '\0roads.js';
    },
    load(id) {
      if (id !== '\0roads.js') return;
      this.addWatchFile('frontend/src/maps/roads.json');
      const groups = JSON.parse(read('src/maps/roads.json'));
      const packed = groups.map((paths) =>
        paths.map((path) => {
          let lat = 0,
            lng = 0;
          const deltas = [];
          for (const [y, x] of path) {
            const a = Math.round(y * 1e5),
              b = Math.round(x * 1e5);
            if (a / 1e5 !== y || b / 1e5 !== x) throw Error('Kiểm tra độ chính xác dữ liệu đường');
            deltas.push(a - lat, b - lng);
            lat = a;
            lng = b;
          }
          return deltas;
        })
      );
      return 'export default ' + JSON.stringify(packed);
    },
    async writeBundle({ dir }, bundle) {
      if (this.meta.watchMode) return;
      const output = join(dir, '.compressed');
      await mkdir(output, { recursive: true });
      for (const name of Object.keys(bundle)) {
        if (!/\.(js|css|html|wasm|webmanifest)$/.test(name)) continue;
        const raw = await readFile(join(dir, name));
        if (raw.length <= 1024) continue;
        const path = join(output, createHash('sha256').update(raw).digest('hex'));
        const [br, gz] = await Promise.all([
          promisify(brotliCompress)(raw, { params: { [constants.BROTLI_PARAM_QUALITY]: 9 } }),
          promisify(gzip)(raw, { level: 9 }),
        ]);
        await Promise.all([writeFile(path + '.br', br), writeFile(path + '.gzip', gz)]);
      }
    },
    generateBundle(_, bundle) {
      for (const name of ['index.html', 'sw.js', 'src/services/outbox.js'])
        this.addWatchFile('frontend/' + name);
      const entry = Object.values(bundle).find((item) => item.isEntry);
      // Cache the application and its lazy views, skipping the entire optional DOCX graph.
      const files = new Set();
      function visit(name) {
        const chunk = bundle[name];
        if (!chunk || files.has(name) || chunk.name === 'WordCopy') return;
        files.add(name);
        if (chunk.type !== 'chunk') return;
        for (const css of chunk.viteMetadata.importedCss) files.add(css);
        for (const child of [...chunk.imports, ...chunk.dynamicImports]) visit(child);
      }
      visit(entry.fileName);
      for (const file of Object.keys(bundle)) {
        if (file.endsWith('.woff2') || /^assets\/hai-phong-[\w-]+\.webp$/.test(file)) files.add(file);
      }
      const appUrls = Object.keys(bundle)
        .filter((file) => files.has(file))
        .map((file) => '/' + file);
      const initial = new Set();
      function collectInitial(chunk) {
        if (!chunk || chunk.type !== 'chunk' || initial.has(chunk.fileName)) return;
        initial.add(chunk.fileName);
        for (const css of chunk.viteMetadata.importedCss) initial.add(css);
        for (const child of chunk.imports) collectInitial(bundle[child]);
      }
      collectInitial(entry);
      const styles = appUrls
        .filter((u) => u.endsWith('.css') && initial.has(u.slice(1)))
        .map((url) => '<link rel="stylesheet" href="' + url + '">')
        .join('\n');
      // Discover static entry dependencies without waiting for the main module to download.
      const preloads = entry.imports
        .filter((file) => bundle[file]?.type === 'chunk')
        .map((file) => '<link rel="modulepreload" href="/' + file + '">')
        .join('\n');
      const html =
        read('index.html')
          .split('<body')[0]
          .replace('</head>', styles + '\n' + preloads + '</head>') +
        '<body data-group="public"><script type="module" src="/' +
        entry.fileName +
        '"></script></body></html>';
      const stable = {
        'style.css': stylesheets,
        'background.webp': 'frontend/assets/background.webp',
        'manifest.webmanifest': 'frontend/manifest.webmanifest',
        'icon-192.png': 'frontend/assets/icon-192.png',
        'icon-512.png': 'frontend/assets/icon-512.png',
        'data/outbox.js': 'frontend/src/services/outbox.js',
        'leaflet.js': 'node_modules/leaflet/dist/leaflet.js',
        'leaflet.css': 'node_modules/leaflet/dist/leaflet.css',
        'clusters.js': 'node_modules/leaflet.markercluster/dist/leaflet.markercluster-global.js',
        'clusters.css': 'node_modules/leaflet.markercluster/dist/MarkerCluster.Default.css',
      };
      const shell = ['/', ...Object.keys(stable).map((name) => '/' + name), ...appUrls];
      const worker = read('sw.js');
      const versionHash = createHash('sha256');
      for (const [fileName, path] of Object.entries(stable)) {
        const paths = Array.isArray(path) ? path : [path];
        const source = Buffer.concat(
          paths.map((file) => {
            this.addWatchFile(file);
            return readFileSync(file);
          })
        );
        const output =
          fileName === 'style.css'
            ? transform({ filename: fileName, code: source, minify: true }).code
            : source;
        versionHash.update(output);
        this.emitFile({ type: 'asset', fileName, source: output });
      }
      const version = versionHash
        .update(JSON.stringify(shell))
        .update(html)
        .update(worker)

        .update(read('src/services/outbox.js'))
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
  build: {
    target: 'es2022',
    outDir: 'frontend/dist',
    rollupOptions: {
      input: 'frontend/src/main.js',
      output: {
        onlyExplicitManualChunks: true,
        manualChunks(id, { getModuleInfo }) {
          const match = id.match(
            /node_modules\/@docx-editor\.dev\/(core|vue|i18n)\/dist\/([\w-]+)\.m?js$/
          );
          if (match && getModuleInfo(id).code?.length > 200000)
            return 'docx-' + match[1] + '-' + match[2];
        },
      },
    },
  },
});
