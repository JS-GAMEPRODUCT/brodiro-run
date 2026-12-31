/** Regroupe le serveur avec Vite, puis lance la version locale (ou, avec « build », écrit verify.js pour la fonction Supabase). */
import { build } from 'vite';
const only = process.argv[2] === 'build'; const bundle = (entry, outDir, name) => build({ configFile: false, logLevel: 'warn', publicDir: false, build: { ssr: entry, outDir, emptyOutDir: false, minify: false, rollupOptions: { output: { entryFileNames: name, format: 'es' } } } });
if (only) { await bundle('server/verify.ts', 'server/supabase/functions/leaderboard', 'verify.js'); console.log('server/supabase/functions/leaderboard/verify.js'); } else { await bundle('server/local.ts', 'tmp/server', 'local.mjs'); await import('../tmp/server/local.mjs'); }
