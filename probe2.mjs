import puppeteer from 'puppeteer-core';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
const CHROME = process.env.CHROME_PATH || '/usr/local/bin/google-chrome';
const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, protocolTimeout: 0,
  args: ['--no-sandbox','--allow-file-access-from-files','--ignore-gpu-blocklist','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--js-flags=--max-old-space-size=2048'] });
const pg = await browser.newPage();
pg.on('console', m => console.log('[console]', m.type(), m.text().slice(0,200)));
pg.on('pageerror', e => console.log('[pageerror]', String(e.message).slice(0,300)));
await pg.goto(pathToFileURL(resolve('studio.html')).href + '?render&res=0.5&noplate', { waitUntil:'domcontentloaded', timeout: 90000 });
await pg.waitForFunction('window.ready === true', { timeout: 120000 });
console.log('ready');
for (const t of [0, 1.5, 3, 6]) {
  const t0 = Date.now();
  const job = pg.evaluate(tt => window.renderAt(tt, 'image/jpeg', .6), t);
  const timer = new Promise((_, rej) => setTimeout(() => rej(new Error('TIMEOUT')), 45000));
  try {
    const url = await Promise.race([job, timer]);
    console.log('t=' + t, 'ok', ((Date.now()-t0)/1000).toFixed(1)+'s', Math.round(url.length*.75/1024)+'KB');
  } catch (e) { console.log('t=' + t, 'ERR', String(e.message).slice(0,120), ((Date.now()-t0)/1000).toFixed(1)+'s'); break; }
}
await browser.close();
