// Zaxira 2.0 — eksport (oddiy + shifrlangan), o'chirish, fayldan tiklash (parol bilan), tekshiruvlar.
import { spawn } from 'node:child_process';
import { writeFileSync, rmSync } from 'node:fs';
import { unzipSync, strFromU8 } from 'fflate';
const S = process.env.S || (await import('node:os')).tmpdir(), BASE = process.env.E2E_BASE || 'http://127.0.0.1:8790';
rmSync(`${S}/profile-bk`, { recursive: true, force: true });
const chrome = spawn(process.env.HOME + '/Library/Caches/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-mac-arm64/chrome-headless-shell', ['--remote-debugging-port=9341', `--user-data-dir=${S}/profile-bk`, 'about:blank']);
const sleep = (ms) => new Promise(r => setTimeout(r, ms)); await sleep(1500);
const t = (await (await fetch('http://127.0.0.1:9341/json')).json()).find(t => t.type === 'page');
const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
let id = 0; const pend = new Map(); const errs = []; let chooser = null;
ws.onmessage = (m) => { const d = JSON.parse(m.data);
  if (d.method === 'Runtime.exceptionThrown') errs.push(d.params.exceptionDetails.exception?.description?.split('\n')[0]);
  if (d.method === 'Runtime.consoleAPICalled' && d.params.type === 'error') errs.push('console: ' + d.params.args.map(a => a.value ?? a.description).join(' ').slice(0, 600));
  if (d.method === 'Page.fileChooserOpened') chooser = d.params.backendNodeId;
  if (pend.has(d.id)) { pend.get(d.id)(d); pend.delete(d.id); } };
const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (e) => (await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true })).result.result?.value;
await send('Runtime.enable'); await send('Page.enable'); await send('DOM.enable');
await send('Page.setInterceptFileChooserDialog', { enabled: true });
await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
const hooks = () => ev(`window.__confirms=[]; window.__alerts=[]; window.confirm=(m)=>{window.__confirms.push(m); return true;}; window.alert=(m)=>{window.__alerts.push(m)};
window.__bk=null; URL.createObjectURL=(b)=>{ b.arrayBuffer().then(buf=>{ const u=new Uint8Array(buf); let s=''; for (let i=0;i<u.length;i++) s+=String.fromCharCode(u[i]); window.__bk=btoa(s); }); return 'blob:x'; }; true`);
const go = async (p, w = 4500) => { await send('Page.navigate', { url: BASE + p }); await sleep(w); await hooks(); };
const has = (x) => ev(`document.body.innerText.includes(${JSON.stringify(x)})`);
let pass = 0, fail = 0;
const check = async (name, c) => { let ok = false; try { ok = await c; } catch { ok = false; } ok ? pass++ : fail++; console.log((ok ? 'PASS' : 'FAIL') + '  ' + name); };
const tap = async (p) => { for (const type of ['mousePressed', 'mouseReleased']) await send('Input.dispatchMouseEvent', { type, x: p.x, y: p.y, button: 'left', clickCount: 1 }); await sleep(700); return true; };
const click = async (label) => { const p = await ev(`(() => { const b=[...document.querySelectorAll('[aria-label=${JSON.stringify(label)}]')].at(-1); if(!b) return null; b.scrollIntoView({block:'center'}); const r=b.getBoundingClientRect(); return {x:r.x+r.width/2,y:r.y+r.height/2}; })()`); return p ? tap(p) : false; };
const clickText = async (text) => { const p = await ev(`(() => { const el=[...document.querySelectorAll('div,span')].filter(e=>e.childElementCount===0 && e.textContent.trim()===${JSON.stringify(text)}).at(-1); if(!el) return null; el.scrollIntoView({block:'center'}); const r=el.getBoundingClientRect(); return {x:r.x+r.width/2,y:r.y+r.height/2}; })()`); return p ? tap(p) : false; };
const typeInto = async (sel, text) => { await ev(`(() => { const i=document.querySelector(${JSON.stringify(sel)}); i.scrollIntoView({block:'center'}); i.focus(); i.select && i.select(); return true; })()`); await send('Input.insertText', { text }); await sleep(250); };
const waitBk = async () => { for (let i = 0; i < 60; i++) { const b = await ev('window.__bk'); if (b) return Buffer.from(b, 'base64'); await sleep(500); } return null; };
const tasks = () => ev(`JSON.parse(localStorage.getItem('pso.study') || '{"state":{"tasks":[]}}').state.tasks.map(t=>t.title)`);

await go('/', 7000);
await ev(`localStorage.clear(); localStorage.setItem('pso.geminiApiKey','AIzaSyTEST-SOXTA-KALIT-000000000000000');
localStorage.setItem('pso.study', JSON.stringify({version:2,state:{tasks:[{id:'t1',title:'Kurs ishi',kind:'vazifa',subject:'Fizika',dueDate:null,priority:'yuqori',note:'',done:false,createdAt:1,completedAt:null}]}}));
localStorage.setItem('pso.chat', JSON.stringify({version:3,state:{conversations:[{id:'c1',title:'Integral suhbati',createdAt:1,updatedAt:1,messages:[{id:'m',role:'user',text:'Integral nima?',createdAt:1}]}],activeId:'c1'}})); true`);

console.log('\n== 1. Oddiy zaxira (ZIP)');
await go('/sozlamalar');
await clickText('Zaxira faylini saqlash');
const zip = await waitBk();
let man = null;
try { const e = unzipSync(new Uint8Array(zip)); man = JSON.parse(strFromU8(e['manifest.json'])); } catch {}
await check('ZIP ichida manifest, format 2, nazorat summasi', Promise.resolve(man?.format === 2 && /^[0-9a-f]{64}$/.test(man.checksum)));
await check('Vazifa va AI suhbati zaxirada', Promise.resolve(JSON.stringify(man?.sections).includes('Kurs ishi') && JSON.stringify(man?.sections.chat).includes('Integral suhbati')));
await check('API kalit zaxirada YO‘Q', Promise.resolve(zip && !zip.toString('latin1').includes('AIzaSyTEST')));

console.log('\n== 2. Shifrlangan zaxira');
await go('/sozlamalar');
await click('Zaxirani parol bilan shifrlash');
await typeInto('input[placeholder="Parolni unutmang — tiklab bo‘lmaydi"]', 'mening-parolim-2026');
await clickText('Zaxira faylini saqlash');
const enc = await waitBk();
await check('Fayl shifrlangan (PSOENC1, ochiq matn ko‘rinmaydi)', Promise.resolve(enc && enc.subarray(0, 8).toString() === 'PSOENC1\n' && !enc.toString('latin1').includes('Kurs ishi')));
const encPath = `${S}/test-zaxira.psobackup`;
writeFileSync(encPath, enc);

console.log('\n== 3. Ma’lumotni o‘chirish va shifrlangan fayldan tiklash');
await clickText('Vazifalarni tozalash'); await sleep(800);
await check('Vazifalar o‘chirildi', (async () => (await tasks()).length === 0)());
chooser = null;
await clickText('Fayldan tiklash'); await sleep(1000);
await check('Fayl tanlash oynasi ochildi', Promise.resolve(chooser !== null));
await send('DOM.setFileInputFiles', { files: [encPath], backendNodeId: chooser }); await sleep(1500);
await check('Parol so‘raldi', has('test-zaxira.psobackup» paroli'));
await ev(`(() => { const i=[...document.querySelectorAll('input[type="password"]')].at(-1); i.scrollIntoView({block:'center'}); i.focus(); return true; })()`);
await send('Input.insertText', { text: 'notogri-parol-000' }); await sleep(300);
await clickText('Ochish va tekshirish'); await sleep(5000);
await check('Noto‘g‘ri parol — tushunarli xato, hech narsa o‘zgarmadi', ev(`window.__alerts.some(a=>a.includes('Parol noto‘g‘ri')) && JSON.parse(localStorage.getItem('pso.study')).state.tasks.length===0`));
await ev(`(() => { const ins=[...document.querySelectorAll('input[type="password"]')]; const i=ins.at(-1); i.focus(); i.select(); return true; })()`);
await send('Input.insertText', { text: 'mening-parolim-2026' }); await sleep(300);
await clickText('Ochish va tekshirish'); await sleep(6000);
await check('Tasdiq oynasida tekshiruv natijasi va tarkib', ev(`window.__confirms.some(m=>m.includes('Fayl tekshirildi ✓') && m.includes('Vazifalar: 1') && m.includes('AI suhbatlari: 1'))`));
await check('Vazifa tiklandi', (async () => (await tasks()).includes('Kurs ishi'))());
await check('Tiklashdan oldin avtomatik zaxira olindi', ev(`!!localStorage.getItem('pso.avto-zaxira') && JSON.parse(localStorage.getItem('pso.avto-zaxira')).reason==='Tiklashdan oldingi holat'`));
await check('API kalit joyida qoldi', ev(`localStorage.getItem('pso.geminiApiKey')==='AIzaSyTEST-SOXTA-KALIT-000000000000000'`));
await check('Ombor ma’lumoti ko‘rsatildi', has('Ma’lumotlar telefonning o‘zida saqlanadi'));

console.log('\n== 4. Boshqa bo‘limlar');
for (const p of ['/', '/moliya', '/ai', '/oquv-markazi']) { await go(p, 3500); await check(`${p} ochildi`, ev(`!document.body.innerText.includes('Nimadir xato ketdi') && document.body.innerText.length>50`)); }

console.log(`\nJAMI: ${pass} o‘tdi, ${fail} xato`);
console.log('Konsol xatolari:', errs.length ? [...new Set(errs)] : 'yo‘q');
ws.close(); chrome.kill(); process.exit(0);
