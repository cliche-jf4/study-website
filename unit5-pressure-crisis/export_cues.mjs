// Export cues.json from window.SUBS for core/render/srt.py
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const LIB = process.env.LIB || path.join(process.env.USERPROFILE || process.env.HOME, 'lemo-opuscar');
const { openDemo, closeServer } = await import(`file:///${LIB.replace(/\\/g, '/')}/core/render/page.mjs`);
const dir = path.dirname(fileURLToPath(import.meta.url));
const { browser, page } = await openDemo(dir);
const subs = await page.evaluate(() => window.SUBS.map(s => ({ t0: s.t0, t1: s.t1, text: `${s.who}: ${s.text}` })));
fs.writeFileSync(path.join(dir, 'cues.json'), JSON.stringify(subs, null, 2));
console.log('cues.json written:', subs.length, 'lines');
await browser.close();
closeServer();
