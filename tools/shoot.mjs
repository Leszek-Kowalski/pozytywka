// Dev helper: drive the page in Chrome and take screenshots. node tools/shoot.mjs script.js
import { createRequire } from 'module'; import http from 'http'; import fs from 'fs'; import path from 'path';
const pw = process.env.PW || path.join(process.env.HOME, 'lemo-opuscar/node_modules/playwright-core'); const { chromium } = createRequire(import.meta.url)(pw);
const root = path.resolve(import.meta.dirname, '..'), types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.png': 'image/png', '.webmanifest': 'application/json' };
const srv = http.createServer((q, r) => { let p = path.join(root, decodeURIComponent(q.url.split(/[?#]/)[0])); if (p.endsWith('/')) p += 'index.html'; fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream', 'cache-control': 'no-store' }); r.end(d); } }); });
await new Promise((r) => srv.listen(0, r));
const url = process.env.URL_ || `http://localhost:${srv.address().port}/`;
const b = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required', '--mute-audio'] });
const open = async (o = {}, hash = '') => { const c = await b.newContext({ viewport: { width: 1280, height: 800 }, ...o }); const p = await c.newPage(); p.setDefaultTimeout(5000); p.on('console', (m) => { if (['error', 'warning'].includes(m.type())) console.log('[' + m.type() + ']', m.text().slice(0, 1500)); }); p.on('pageerror', (e) => console.log('[pageerror]', e.stack.slice(0, 900))); await p.goto(url + hash, { timeout: 30000 }); await p.waitForTimeout(1200); return p; };
const shot = (p, n) => p.screenshot({ path: path.join(root, 'shots', n + '.jpg'), type: 'jpeg', quality: 82 });
try { const f = (await import(path.resolve(process.argv[2]))).default; await f({ open, shot, url, b, root }); } catch (e) { console.log('SCRIPT', e.stack); }
await b.close(); srv.close();
