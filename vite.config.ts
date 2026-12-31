import { defineConfig, type Plugin } from 'vite';
import { createHash } from 'node:crypto'; import fs from 'node:fs'; import path from 'node:path';
/** Écrit sw.js après le build : le jeu entier reste disponible hors ligne. Le cache porte l'empreinte du contenu : une nouvelle version est téléchargée en entier, puis remplace l'ancienne en bloc ; la page se recharge alors d'elle-même au menu (src/main.ts). Jamais de mélange entre deux versions. */
const offline = (): Plugin => { let out = 'dist'; return { name: 'brodiro-hors-ligne', apply: 'build', configResolved(c) { out = path.resolve(c.root, c.build.outDir); }, closeBundle() {
  const files: string[] = [], h = createHash('sha1'); const walk = (d: string) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else { const r = path.relative(out, p).replace(/\\/g, '/'); if (/viewer|\.map$|^sw\.js$|\.woff$/.test(r)) continue; files.push(r); h.update(r).update(fs.readFileSync(p)); } } }; walk(out);
  const id = 'brodiro-' + h.digest('hex').slice(0, 10);
  fs.writeFileSync(path.join(out, 'sw.js'), `const V='${id}',F=${JSON.stringify(['./', ...files])};
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(F.map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('brodiro-')&&n!==V).map(n=>caches.delete(n)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const q=e.request,u=new URL(q.url);if(q.method!=='GET'||u.origin!==location.origin)return;
if(q.mode==='navigate'){if(/viewer/.test(u.pathname))return;e.respondWith(caches.match('./index.html',{cacheName:V,ignoreVary:true}).then(r=>r||fetch(q)));return}
e.respondWith(caches.match(q,{cacheName:V,ignoreSearch:true,ignoreVary:true}).then(r=>r||fetch(q)))});
`); } }; };
/** Version mise en ligne : sans la page technique viewer.html ni les polices de secours .woff, que les navigateurs compatibles ne demandent jamais. */
const PUB = process.env.BRODIRO_PUBLIC === '1'; const light = (): Plugin => ({ name: 'brodiro-allege', apply: 'build', transformIndexHtml: () => process.env.GITHUB_SHA ? [{ tag: 'meta', attrs: { name: 'version', content: process.env.GITHUB_SHA }, injectTo: 'head' }] : [], generateBundle(_, b) { if (PUB) for (const k of Object.keys(b)) if (k.endsWith('.woff')) delete b[k]; } });
export default defineConfig({ base: './', plugins: [light(), offline()], build: { target: 'es2022', assetsInlineLimit: 0, chunkSizeWarningLimit: 900, rollupOptions: { input: PUB ? { main: 'index.html' } : { main: 'index.html', viewer: 'viewer.html' }, output: { manualChunks: (id: string) => id.includes('node_modules/three') ? 'three' : undefined } } }, server: { port: 5173, host: true }, preview: { port: 4173, host: true } });
