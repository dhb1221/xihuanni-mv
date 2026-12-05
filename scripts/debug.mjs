import puppeteer from 'puppeteer-core';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
const CHROME = process.env.CHROME_PATH || '/usr/local/bin/google-chrome';
const b = await puppeteer.launch({ executablePath: CHROME, headless: true, protocolTimeout: 0,
  args: ['--no-sandbox','--allow-file-access-from-files','--ignore-gpu-blocklist','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage'] });
const pg = await b.newPage();
pg.on('console', m => console.log('[c:' + m.type() + ']', m.text().slice(0, 300)));
pg.on('pageerror', e => console.log('[pageerror]', String(e.message).slice(0, 400)));
pg.on('requestfailed', r => console.log('[reqfail]', r.url().slice(-80), r.failure() && r.failure().errorText));
await pg.goto(pathToFileURL(resolve('studio.html')).href + '?render&res=1&noplate', { waitUntil: 'domcontentloaded', timeout: 60000 });
for (let i = 0; i < 12; i++) {
  await new Promise(r => setTimeout(r, 5000));
  const st = await pg.evaluate(() => ({
    ready: window.ready === true, rs: document.readyState, fonts: document.fonts.status,
    p5: typeof window.p5, brush: typeof window.brush, setup: typeof window.setup,
    shots: typeof window.SHOTS, xh: typeof window.ST, canvas: !!document.querySelector('canvas.p5Canvas'),
    err: window.__err || null,
  })).catch(e => ({ evalErr: String(e.message).slice(0, 200) }));
  console.log('t+' + ((i + 1) * 5) + 's', JSON.stringify(st));
  if (st.ready) break;
}
await b.close();
