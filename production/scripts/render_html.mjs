// usage: node render_html.mjs in.html out.png largeur hauteur [selector]   — rendu transparent via Chrome installe
import { chromium } from 'playwright'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
const jobs = process.argv[2].endsWith('.json') ? JSON.parse((await import('node:fs')).readFileSync(process.argv[2])) : [{ in: process.argv[2], out: process.argv[3], w: +process.argv[4], h: +process.argv[5] }];
const b = await chromium.launch({ channel: 'chrome' });
for (const j of jobs) { const p = await b.newPage({ viewport: { width: j.w, height: j.h } }); await p.goto(pathToFileURL(path.resolve(j.in)).href + (j.hash || '')); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(150);
  await p.screenshot({ path: j.out, omitBackground: true }); await p.close(); console.log('PNG', j.out); }
await b.close();
