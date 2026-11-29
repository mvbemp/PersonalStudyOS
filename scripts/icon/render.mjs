// Personal Study OS ikonkasi: SVG → PNG (headless Chrome orqali, aniq o'lchamda).
import { spawn } from 'node:child_process';
import { writeFileSync, rmSync } from 'node:fs';
const OUT = process.env.OUT || 'assets';
const S = process.env.S || (await import('node:os')).tmpdir();

// Kitob + AI yulduzchasi. scale/offset — Android "xavfsiz zona" uchun kichraytirish.
const glyph = ({ mono = false } = {}) => `
  <defs>
    <linearGradient id="l" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${mono ? '#fff' : '#7FA2FF'}"/><stop offset="1" stop-color="${mono ? '#fff' : '#4F6BFF'}"/></linearGradient>
    <linearGradient id="r" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${mono ? '#fff' : '#B48CFF'}"/><stop offset="1" stop-color="${mono ? '#fff' : '#7C55F0'}"/></linearGradient>
  </defs>
  <path d="M512 402 C 440 346, 322 334, 236 362 L 236 704 C 322 680, 440 690, 512 742 Z" fill="url(#l)"/>
  <path d="M512 402 C 584 346, 702 334, 788 362 L 788 704 C 702 680, 584 690, 512 742 Z" fill="url(#r)"/>
  ${mono ? '' : `<g stroke="#FFFFFF" stroke-opacity="0.55" stroke-width="14" stroke-linecap="round" fill="none">
    <path d="M300 456 C 360 440, 420 444, 466 466"/><path d="M300 526 C 360 510, 420 514, 466 536"/><path d="M300 596 C 352 582, 404 584, 440 600"/>
  </g>`}
  <path d="M700 168 C 712 232, 734 254, 798 266 C 734 278, 712 300, 700 364 C 688 300, 666 278, 602 266 C 666 254, 688 232, 700 168 Z" fill="${mono ? '#fff' : '#FFFFFF'}"/>
  <path d="M824 330 C 829 356, 838 365, 864 370 C 838 375, 829 384, 824 410 C 819 384, 810 375, 784 370 C 810 365, 819 356, 824 330 Z" fill="${mono ? '#fff' : '#9EE7F7'}"/>`;

const bg = `<defs><radialGradient id="bg" cx="0.3" cy="0.2" r="1"><stop offset="0" stop-color="#1E2A52"/><stop offset="0.6" stop-color="#111936"/><stop offset="1" stop-color="#0A0F1E"/></radialGradient></defs><rect width="1024" height="1024" fill="url(#bg)"/>`;

const svg = (inner, transform = '') => `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">${inner.bg ?? ''}<g transform="${transform}">${inner.g ?? ''}</g></svg>`;
const files = [
  { name: 'icon.png', size: 1024, svg: svg({ bg, g: glyph() }, 'translate(512 540) scale(1.02) translate(-512 -540)'), transparent: false },
  { name: 'android-icon-background.png', size: 1024, svg: svg({ bg }), transparent: false },
  // Adaptive: foydali qism markaziy ~66% ichida bo'lishi kerak
  { name: 'android-icon-foreground.png', size: 1024, svg: svg({ g: glyph() }, 'translate(512 530) scale(0.72) translate(-512 -540)'), transparent: true },
  { name: 'android-icon-monochrome.png', size: 1024, svg: svg({ g: glyph({ mono: true }) }, 'translate(512 530) scale(0.72) translate(-512 -540)'), transparent: true },
  { name: 'splash-icon.png', size: 1024, svg: svg({ g: glyph() }, 'translate(512 530) scale(0.9) translate(-512 -540)'), transparent: true },
  { name: 'favicon.png', size: 48, svg: svg({ bg, g: glyph() }), transparent: false },
];

rmSync(`${S}/profile-icon`, { recursive: true, force: true });
const chrome = spawn(process.env.HOME + '/Library/Caches/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-mac-arm64/chrome-headless-shell', ['--remote-debugging-port=9342', `--user-data-dir=${S}/profile-icon`, 'about:blank']);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
await sleep(1500);
const t = (await (await fetch('http://127.0.0.1:9342/json')).json()).find((t) => t.type === 'page');
const ws = new WebSocket(t.webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0;
const pend = new Map();
ws.onmessage = (m) => { const d = JSON.parse(m.data); if (pend.has(d.id)) { pend.get(d.id)(d); pend.delete(d.id); } };
const send = (method, params = {}) => new Promise((r) => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
for (const f of files) {
  await send('Emulation.setDeviceMetricsOverride', { width: f.size, height: f.size, deviceScaleFactor: 1, mobile: false });
  await send('Emulation.setDefaultBackgroundColorOverride', { color: f.transparent ? { r: 0, g: 0, b: 0, a: 0 } : { r: 10, g: 15, b: 30, a: 1 } });
  const html = `<html><body style="margin:0;background:transparent">${f.svg.replace('width="1024" height="1024"', `width="${f.size}" height="${f.size}"`)}</body></html>`;
  await send('Page.navigate', { url: 'data:text/html;base64,' + Buffer.from(html).toString('base64') });
  await sleep(400);
  const r = await send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: f.size, height: f.size, scale: 1 } });
  writeFileSync(`${OUT}/${f.name}`, Buffer.from(r.result.data, 'base64'));
  console.log('ok', f.name);
}
ws.close();
chrome.kill();
process.exit(0);
