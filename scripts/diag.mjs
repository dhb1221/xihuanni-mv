import p from 'puppeteer-core'; import { pathToFileURL } from 'url'; import { resolve } from 'path';
const res = process.argv[2] || '.5';
const b = await p.launch({ executablePath: '/root/.cache/ms-playwright/chromium-1148/chrome-linux/chrome', headless: true,
  args: ['--no-sandbox','--allow-file-access-from-files','--use-gl=angle','--use-angle=vulkan','--enable-features=Vulkan','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--mute-audio','--renderer-process-limit=1'] });
async function tryOpen(tag) {
  const pg = await b.newPage();
  pg.on('pageerror', e => console.log(tag, 'PAGEERR', e.message.split('\n')[0].slice(0,120)));
  await pg.goto(pathToFileURL(resolve('studio.html')).href + '?render&res=' + res, { waitUntil: 'domcontentloaded', timeout: 90000 });
  try { await pg.waitForFunction('window.ready===true', { timeout: 60000 }); return pg; }
  catch (e) { console.log(tag, 'not ready, closing'); await pg.close(); return null; }
}
let pg = null; for (let i = 0; i < 3 && !pg; i++) pg = await tryOpen('#' + i);
if (!pg) { console.log('NO CONTEXT'); await b.close(); process.exit(0); }
const r = await pg.evaluate(async () => {
  const gl = drawingContext, cw = gl.canvas.width, ch = gl.canvas.height;
  T = 8; await redraw();
  const buf = new Uint8Array(cw * ch * 4);
  gl.readPixels(0, 0, cw, ch, gl.RGBA, gl.UNSIGNED_BYTE, buf);
  let nz = 0; for (let i = 0; i < buf.length; i += 4) if (buf[i] + buf[i+1] + buf[i+2] > 12) nz++;
  let cx = 0, cy = 0, csum = 0;
  for (let y = 0; y < ch; y += 4) for (let x = 0; x < cw; x += 4) { const i = (y*cw+x)*4; if (buf[i]+buf[i+1]+buf[i+2] > 12) { cx += x; cy += y; csum++; } }
  return { size: [cw, ch], pctPainted: +(nz / (cw*ch) * 100).toFixed(1), centroid: csum ? [Math.round(cx/csum), Math.round(cy/csum)] : null,
           lost: gl.isContextLost() };
});
console.log(JSON.stringify(r));
await b.close();
