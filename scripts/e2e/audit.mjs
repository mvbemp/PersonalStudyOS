// YAKUNIY AUDIT: barcha marshrutlar, accessibility (nomsiz tugmalar), formalar tekshiruvi,
// internet yo'q holat, yorug'/qorong'i rejim skrinshotlari, tab yozuvlari.
import { spawn } from 'node:child_process';
import { writeFileSync, rmSync } from 'node:fs';
const S = process.env.S || (await import('node:os')).tmpdir(), BASE = process.env.E2E_BASE || 'http://127.0.0.1:8790';
rmSync(`${S}/profile-audit`, { recursive: true, force: true });
const chrome = spawn(process.env.HOME + '/Library/Caches/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-mac-arm64/chrome-headless-shell', ['--remote-debugging-port=9343', `--user-data-dir=${S}/profile-audit`, 'about:blank']);
const sleep = (ms) => new Promise(r => setTimeout(r, ms)); await sleep(1500);
const t = (await (await fetch('http://127.0.0.1:9343/json')).json()).find(t => t.type === 'page');
const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
let id = 0; const pend = new Map(); let errs = [];
ws.onmessage = (m) => { const d = JSON.parse(m.data);
  if (d.method === 'Runtime.exceptionThrown') errs.push(d.params.exceptionDetails.exception?.description?.split('\n')[0]);
  if (d.method === 'Runtime.consoleAPICalled' && d.params.type === 'error') errs.push('console: ' + d.params.args.map(a => a.value ?? a.description).join(' ').slice(0, 400));
  if (pend.has(d.id)) { pend.get(d.id)(d); pend.delete(d.id); } };
const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (e) => (await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true })).result.result?.value;
await send('Runtime.enable'); await send('Network.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
const hooks = () => ev(`window.__alerts=[]; window.alert=(m)=>window.__alerts.push(m); window.confirm=()=>true; true`);
const go = async (p, w = 3500) => { await send('Page.navigate', { url: BASE + p }); await sleep(w); await hooks(); };
const shot = async (n) => { const r = await send('Page.captureScreenshot', { format: 'png' }); writeFileSync(`${S}/${n}.png`, Buffer.from(r.result.data, 'base64')); };
const has = (x) => ev(`document.body.innerText.includes(${JSON.stringify(x)})`);
let pass = 0, fail = 0;
const check = async (name, c) => { let ok = false; try { ok = await c; } catch { ok = false; } ok ? pass++ : fail++; console.log((ok ? 'PASS' : 'FAIL') + '  ' + name); };
const clickText = async (text) => { const p = await ev(`(() => { const el=[...document.querySelectorAll('div,span')].filter(e=>e.childElementCount===0 && e.textContent.trim()===${JSON.stringify(text)}).at(-1); if(!el) return null; el.scrollIntoView({block:'center'}); const r=el.getBoundingClientRect(); return {x:r.x+r.width/2,y:r.y+r.height/2}; })()`); if (!p) return false; for (const type of ['mousePressed', 'mouseReleased']) await send('Input.dispatchMouseEvent', { type, x: p.x, y: p.y, button: 'left', clickCount: 1 }); await sleep(700); return true; };

// Namuna ma'lumotlar (ko'p ekran to'liq ko'rinsin)
await go('/', 7000);
await ev(`localStorage.clear(); localStorage.setItem('pso.geminiApiKey','AIzaSyTEST-SOXTA-KALIT-000000000000000');
localStorage.setItem('pso.finance', JSON.stringify({version:2,state:{transactions:[{id:'a',type:'xarajat',amount:25000,category:'ovqat',date:new Date().toISOString().slice(0,10),note:'tushlik',createdAt:1}],budget:{monthlyLimit:100000,categoryLimits:{ovqat:30000},warnAt:0.8},goals:[],debts:[],recurring:[],aiConsent:false,analyses:{}}})); true`);

const ROUTES = ['/', '/reja', '/ai', '/moliya', '/profil', '/ai-sozlamalar', '/ai-suhbatlar', '/ai-tarix', '/ai-xotira', '/bildirishnomalar', '/dars-jadvali/dars', '/hujjatlar', '/hujjatlar/konspekt', '/hujjatlar/graf', '/hujjatlar/savol', '/hujjatlar/takroriy', '/korinish', '/maxfiylik', '/skaner', '/maruza', '/maruza/yozish', '/universitet', '/universitet/sozlama', '/yol-xaritasi', '/yol-xaritasi/yangi', '/kunlik-hisobot', '/samaradorlik', '/odat', '/mening-oqishim/vazifa', '/moliya/amal', '/moliya/byudjet', '/moliya/chek', '/moliya/jamgarma', '/moliya/kalendar', '/moliya/qarzlar', '/moliya/qidiruv', '/moliya/tahlil', '/moliya/takroriy', '/oquv-markazi', '/oquv-markazi/akademik', '/oquv-markazi/baho', '/oquv-markazi/baholash', '/oquv-markazi/hujjatlar', '/oquv-markazi/imtihon', '/oquv-markazi/kartochkalar', '/oquv-markazi/takrorlash', '/oquv-markazi/test-yaratish', '/oquv-markazi/testlar', '/pomodoro', '/qidiruv', '/rejalar/ai', '/rejalar/reja', '/sozlamalar', '/statistika'];

console.log('\n== 1. Barcha ekranlar (qorong‘i rejim) + accessibility');
const unnamed = {};
for (const r of ROUTES) {
  errs = [];
  await go(r);
  const ok = await ev(`!document.body.innerText.includes('Nimadir xato ketdi') && document.body.innerText.trim().length > 20`);
  // Tugma/havola: aria-label yoki ko'rinadigan matn bo'lishi shart
  const bad = await ev(`[...document.querySelectorAll('[role="button"],button,[role="link"],a,[role="radio"],[role="switch"],input[type="checkbox"]')].filter(e => { const r=e.getBoundingClientRect(); return r.width>0 && r.height>0 && !(e.getAttribute('aria-label')||'').trim() && !(e.innerText||'').trim() && !e.getAttribute('aria-labelledby') && !e.querySelector('[aria-label]'); }).length`);
  if (bad) unnamed[r] = bad;
  await check(`${r} ochildi${errs.length ? ' (konsol: ' + errs[0].slice(0, 80) + ')' : ''}`, Promise.resolve(ok && errs.length === 0));
}
await check(`Nomsiz tugmalar yo‘q ${JSON.stringify(unnamed)}`, Promise.resolve(Object.keys(unnamed).length === 0));

console.log('\n== 2. Kichik tugmalar (44 pt dan kichik bosish maydoni)');
await go('/moliya');
const small = await ev(`[...document.querySelectorAll('[role="button"]')].filter(e=>{const r=e.getBoundingClientRect(); return r.width>0 && (r.width<28||r.height<28);}).map(e=>e.getAttribute('aria-label')||e.innerText).slice(0,5)`);
console.log('  Juda kichik (<28px):', JSON.stringify(small));

console.log('\n== 3. Formalar tekshiruvi');
await go('/moliya/amal?type=xarajat'); await clickText('Saqlash');
await check('Moliya: summasiz saqlanmaydi', has('Summani kiriting'));
await go('/mening-oqishim/vazifa'); await clickText('Saqlash');
await check('Vazifa: nomsiz saqlanmaydi', ev(`/kiriting|yozing/i.test(document.body.innerText)`));
await go('/dars-jadvali/dars'); await clickText('Darsni qo‘shish');
await check('Dars: fan nomisiz saqlanmaydi', ev(`/kiriting|yozing|tanlang/i.test(document.body.innerText)`));
await go('/oquv-markazi/baho'); await clickText('Saqlash');
await check('Baho: ballsiz saqlanmaydi', has('to‘g‘ri kiriting'));
await go('/hujjatlar/konspekt'); await clickText('Saqlash');
await check('Konspekt: sarlavhasiz saqlanmaydi', has('Sarlavha kiriting'));

console.log('\n== 4. Internet yo‘q');
await go('/ai', 5000);
await send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
await ev(`(() => { const i=[...document.querySelectorAll('textarea,input')].find(e=>e.placeholder==='Savolingizni yozing...'); i.focus(); return true; })()`);
await send('Input.insertText', { text: 'Salom' }); await sleep(300);
await ev(`document.querySelector('[aria-label="Yuborish"]').click(); true`); for (let i = 0; i < 20 && !(await has('Internetga ulanib bo‘lmadi')); i++) await sleep(500);
await check('Chat: "Internetga ulanib bo‘lmadi" — ilova yiqilmadi', has('Internetga ulanib bo‘lmadi'));
await send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
await go('/moliya/amal?type=xarajat');
await send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
await ev(`(() => { const i=document.querySelector('input[placeholder="0"]'); i.focus(); return true; })()`); await send('Input.insertText', { text: '5000' });
await clickText('Saqlash'); await sleep(800);
await check('Internetsiz ham yozuv saqlandi (offline-first)', ev(`JSON.parse(localStorage.getItem('pso.finance')).state.transactions.length===2`));
await send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });

console.log('\n== 5. Skrinshotlar: qorong‘i va yorug‘');
for (const [r, n] of [['/', 'home'], ['/moliya', 'moliya'], ['/oquv-markazi', 'oquv']]) { await go(r); await shot(`audit-dark-${n}`); }
await ev(`(() => { const s=JSON.parse(localStorage.getItem('pso.settings')||'{"version":5,"state":{}}'); s.state.themeMode='light'; localStorage.setItem('pso.settings', JSON.stringify(s)); return true; })()`);
for (const [r, n] of [['/', 'home'], ['/moliya', 'moliya'], ['/oquv-markazi', 'oquv'], ['/sozlamalar', 'sozlamalar']]) { await go(r, 4000); await shot(`audit-light-${n}`); }
await check('Yorug‘ rejim qo‘llandi', ev(`getComputedStyle(document.body).backgroundColor !== 'rgb(10, 15, 30)'`));

console.log(`\nJAMI: ${pass} o‘tdi, ${fail} xato`);
ws.close(); chrome.kill(); process.exit(0);
