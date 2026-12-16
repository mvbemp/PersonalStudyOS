// E2E YORDAMCHILARI — headless Chrome (CDP) bilan dev serverdagi ilovani boshqarish.
// Avval: CI=1 npx expo start --web --port 8790
import { spawn } from 'node:child_process';
import { rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';

export const BASE = process.env.E2E_BASE || 'http://127.0.0.1:8790';
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const CHROME = `${process.env.HOME}/Library/Caches/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-mac-arm64/chrome-headless-shell`;

export async function startBrowser(name, port) {
  const S = process.env.S || tmpdir();
  rmSync(`${S}/profile-${name}`, { recursive: true, force: true });
  // Soxta mikrofon/kamera (ruxsat oynasisiz) — ovoz yozish sinovlari uchun
  const chrome = spawn(CHROME, [`--remote-debugging-port=${port}`, `--user-data-dir=${S}/profile-${name}`, '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream', '--autoplay-policy=no-user-gesture-required', 'about:blank']);
  await sleep(1500);
  const t = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((x) => x.type === 'page');
  const ws = new WebSocket(t.webSocketDebuggerUrl);
  await new Promise((r) => (ws.onopen = r));
  let id = 0;
  const pend = new Map();
  let errs = [];
  ws.onmessage = (m) => {
    const d = JSON.parse(m.data);
    if (d.method === 'Runtime.exceptionThrown') errs.push(d.params.exceptionDetails.exception?.description?.split('\n')[0]);
    if (d.method === 'Runtime.consoleAPICalled' && d.params.type === 'error') errs.push('console: ' + d.params.args.map((a) => a.value ?? a.description).join(' ').slice(0, 300));
    if (d.method === 'Fetch.requestPaused') onPaused?.(d.params);
    if (d.method && listeners.has(d.method)) listeners.get(d.method)(d.params);
    if (pend.has(d.id)) {
      pend.get(d.id)(d);
      pend.delete(d.id);
    }
  };
  let onPaused = null;
  const listeners = new Map();
  const send = (method, params = {}) =>
    new Promise((r) => {
      const i = ++id;
      pend.set(i, r);
      ws.send(JSON.stringify({ id: i, method, params }));
    });
  const ev = async (e) => (await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true })).result.result?.value;
  await send('Runtime.enable');
  await send('Network.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });

  const hooks = () => ev(`window.__alerts=[]; window.alert=(m)=>window.__alerts.push(m); window.confirm=()=>true; true`);
  const go = async (p, w = 3500) => {
    await send('Page.navigate', { url: BASE + p });
    await sleep(w);
    await hooks();
  };
  const has = (x) => ev(`document.body.innerText.toLowerCase().includes(${JSON.stringify(x.toLowerCase())})`);
  const shot = async (n) => {
    const r = await send('Page.captureScreenshot', { format: 'png' });
    writeFileSync(`${S}/${n}.png`, Buffer.from(r.result.data, 'base64'));
  };
  const point = (sel) => `(() => { const el=${sel}; if(!el) return null; el.scrollIntoView({block:'center'}); const r=el.getBoundingClientRect(); return {x:r.x+r.width/2,y:r.y+r.height/2}; })()`;
  const tap = async (p) => {
    if (!p) return false;
    for (const type of ['mousePressed', 'mouseReleased']) await send('Input.dispatchMouseEvent', { type, x: p.x, y: p.y, button: 'left', clickCount: 1 });
    await sleep(700);
    return true;
  };
  // Matn bo'yicha bosish (katta-kichik harf farqsiz)
  const clickText = async (text) =>
    tap(await ev(point(`[...document.querySelectorAll('div,span')].filter(e=>e.childElementCount===0 && e.textContent.trim().toLowerCase()===${JSON.stringify(text.toLowerCase())}).at(-1)`)));
  const clickLabel = async (label) => tap(await ev(point(`[...document.querySelectorAll('[aria-label]')].filter(e=>e.getAttribute('aria-label')===${JSON.stringify(label)}).at(-1)`)));
  const type = async (selector, text) => {
    await ev(`(() => { const i=${selector}; i.focus(); return true; })()`);
    await send('Input.insertText', { text });
    await sleep(400);
  };

  let pass = 0;
  let fail = 0;
  const check = async (name, c) => {
    let ok = false;
    try {
      ok = Boolean(await c);
    } catch {
      ok = false;
    }
    if (ok) pass++;
    else fail++;
    console.log((ok ? 'PASS' : 'FAIL') + '  ' + name);
  };
  const done = () => {
    console.log(`\nJAMI: ${pass} o‘tdi, ${fail} xato`);
    ws.close();
    chrome.kill();
    process.exit(fail ? 1 : 0);
  };
  return {
    send, ev, go, has, shot, tap, clickText, clickLabel, type, check, done, hooks,
    errors: () => errs,
    resetErrors: () => (errs = []),
    onFetchPaused: (fn) => (onPaused = fn),
    onEvent: (method, fn) => listeners.set(method, fn),
  };
}
