/** Réunit server/api.ts et les règles du jeu dans un seul fichier, lisible par la fonction Supabase (Deno) et par l'émulateur. */
import { build } from 'vite';
await build({
  configFile: false, publicDir: false, logLevel: 'warn',
  build: { ssr: 'server/api.ts', outDir: 'supabase/functions/jeu', emptyOutDir: false, target: 'es2022', minify: false, rollupOptions: { output: { entryFileNames: 'api.js', format: 'es' } } },
  ssr: { noExternal: true, target: 'webworker' },
});
console.log('supabase/functions/jeu/api.js produit');
