import '@fontsource/lilita-one/latin-400.css'; import '@fontsource/baloo-2/latin-600.css'; import '@fontsource/baloo-2/latin-800.css'; import './ui/style.css';
import { App } from './core/app';
const app = new App(); if (import.meta.env.DEV || new URLSearchParams(location.search).has('debug')) (window as unknown as { __br: unknown }).__br = app; const ready = app.boot();
// Hors ligne et mises à jour : uniquement en version finale, après le chargement, et sans gêner le jeu si le navigateur refuse.
if (import.meta.env.PROD && 'serviceWorker' in navigator && !new URLSearchParams(location.search).has('nosw')) void ready.then(async () => {
  const sw = navigator.serviceWorker; let old = !!sw.controller; sw.addEventListener('controllerchange', () => { if (old) app.updated(); old = true; });
  const reg = await sw.register('./sw.js'), check = () => { reg.update().catch(() => { }); }; app.onStale = check; setInterval(check, 30 * 6e4); document.addEventListener('visibilitychange', () => { if (!document.hidden) check(); });
}).catch(() => { });
