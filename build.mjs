// Builds public/ (the live app) and trial/index.html (the no-account trial).
import { build } from 'esbuild'; import sharp from 'sharp'; import fs from 'node:fs'; import { createHash } from 'node:crypto';
const rd = (f) => fs.readFileSync(f, 'utf8');
fs.rmSync('public', { recursive: true, force: true }); fs.mkdirSync('public'); fs.mkdirSync('trial', { recursive: true });
fs.writeFileSync('src/app.mjs', rd('src/app.js') + '\nexport { startApp };\n');
await build({ entryPoints: ['src/main-cloud.js'], bundle: true, minify: true, format: 'esm', target: 'safari15', outfile: 'public/app.js', legalComments: 'none' });
fs.rmSync('src/app.mjs');
const F = [['Figtree', 'figtree', 400], ['Figtree', 'figtree', 600], ['Figtree', 'figtree', 700], ['Bricolage Grotesque', 'bricolage-grotesque', 700]];
const faces = F.map(([n, p, w]) => { fs.copyFileSync(`node_modules/@fontsource/${p}/files/${p}-latin-${w}-normal.woff2`, `public/${p}-${w}.woff2`); return `@font-face{font-family:'${n}';font-weight:${w};font-display:swap;src:url(/${p}-${w}.woff2) format('woff2')}`; }).join('\n');
fs.writeFileSync('public/style.css', faces + '\n' + rd('src/style.css'));
fs.copyFileSync('src/index.html', 'public/index.html');
const icon = (pad) => { const s = 512, k = (1 - pad * 2); return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${s}" height="${s}" viewBox="0 0 512 512"><rect width="512" height="512" fill="#14213D"/><g transform="translate(${256 - 256 * k} ${256 - 256 * k}) scale(${k})" stroke-linecap="round" stroke-width="38" fill="none"><path d="M136 126v260M216 126v260M296 126v260M376 126v260" stroke="#fff"/><path d="M84 336L428 176" stroke="#FFB81C" stroke-width="42"/></g></svg>`); };
for (const [n, w, p] of [['icon-180', 180, .06], ['icon-192', 192, .06], ['icon-512', 512, .06], ['icon-mask', 512, .16]]) await sharp(icon(p)).resize(w).png().toFile(`public/${n}.png`);
fs.writeFileSync('public/manifest.webmanifest', JSON.stringify({ name: 'KiraMoolah', short_name: 'Kira', description: 'Count your money', id: '/', start_url: '/', scope: '/', display: 'standalone', background_color: '#EEF1F7', theme_color: '#EEF1F7', icons: [{ src: '/icon-192.png', sizes: '192x192', type: 'image/png' }, { src: '/icon-512.png', sizes: '512x512', type: 'image/png' }, { src: '/icon-mask.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }] }));
const files = fs.readdirSync('public'), h = createHash('sha256'); for (const f of files) h.update(fs.readFileSync('public/' + f));
fs.writeFileSync('public/sw.js', rd('src/sw.js').replace('__HASH__', h.digest('hex').slice(0, 10)).replace('__FILES__', JSON.stringify(['/', ...files.filter((f) => f !== 'index.html').map((f) => '/' + f)])));
fs.writeFileSync('trial/index.html', `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>KiraMoolah trial</title>
<meta name="claude:search" content="A working trial of KiraMoolah, a personal and household expense tracker and budget app. Add spending on a keypad, see what is left to spend this pay cycle, set category limits and browse past entries. Clean pale screens with blue for personal, burnt orange for household and a yellow add button. Starts with made-up entries.">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@700&family=Figtree:wght@400;600;700&display=swap">
<style>
${rd('src/style.css')}</style></head><body><div id="root"></div><div id="toast" role="status"></div>
<script>
${rd('src/store-trial.js')}
${rd('src/app.js')}
startApp(trialStore());
</script></body></html>`);
console.log(files.join(' '), fs.statSync('public/app.js').size);
