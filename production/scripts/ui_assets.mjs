import sharp from 'sharp'; import fs from 'node:fs'; const O = 'public/assets/ui/'; fs.mkdirSync(O, { recursive: true });
const l = await sharp('production/renders/logo.png').trim().toBuffer(); await sharp(l).resize(860).webp({ quality: 88, alphaQuality: 90 }).toFile(O + 'logo.webp');
for (const f of fs.readdirSync('production/renders/icons')) await sharp('production/renders/icons/' + f).trim().resize(128, 128, { fit: 'contain', background: '#0000' }).webp({ quality: 86 }).toFile(O + f.replace('.png', '.webp'));
if (fs.existsSync('production/renders/portraits')) for (const f of fs.readdirSync('production/renders/portraits')) await sharp('production/renders/portraits/' + f).resize(220, 220).webp({ quality: 84 }).toFile(O + 'skin_' + f.replace('.png', '.webp'));
if (fs.existsSync('production/renders/appicon.png')) for (const n of [32, 180, 192, 512]) await sharp('production/renders/appicon.png').resize(n, n).png({ compressionLevel: 9, palette: true }).toFile(`public/icon-${n}.png`);
console.log(fs.readdirSync(O).map(f => f + ' ' + (fs.statSync(O + f).size / 1024).toFixed(0)).join(', '));
