// Fonction serveur « jeu ». api.js est produit à partir de server/api.ts et des règles du jeu par « npm run server:build ».
// Les clés viennent de l'environnement de Supabase : aucune n'est écrite dans le dépôt.
import { handle } from './api.js';
const keys = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') ?? '{}');
const env = { url: Deno.env.get('SUPABASE_URL')!, secret: keys.default ?? Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, origins: (Deno.env.get('GAME_ORIGIN') ?? 'https://js-gameproduct.github.io').split(',') };
Deno.serve(req => handle(req, env));
