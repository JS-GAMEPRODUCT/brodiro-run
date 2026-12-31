/** Construit la version mise en ligne dans dist-public : adresses sous /brodiro-run/, sans page technique ni polices de secours. */
import { build } from 'vite'; process.env.BRODIRO_PUBLIC = '1'; await build({ base: '/brodiro-run/', logLevel: 'warn', build: { outDir: 'dist-public', emptyOutDir: true } });
console.log('dist-public prêt' + (process.env.VITE_SUPABASE_URL ? ', relié au classement en ligne.' : ' SANS classement en ligne (VITE_SUPABASE_URL absente).'));
