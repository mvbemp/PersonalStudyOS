// Smart Finance 2.0 — dev rejimda to'liq oqim. Gemini ushlanadi (soxta javob).
import { spawn } from 'node:child_process';
import { writeFileSync, rmSync } from 'node:fs';
const S = process.env.S || (await import('node:os')).tmpdir(), BASE = process.env.E2E_BASE || 'http://127.0.0.1:8790';
rmSync(`${S}/profile-fin`, { recursive: true, force: true });
const chrome = spawn(process.env.HOME + '/Library/Caches/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-mac-arm64/chrome-headless-shell',
  ['--remote-debugging-port=9339', `--user-data-dir=${S}/profile-fin`, 'about:blank']);
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
await sleep(1500);
const t = (await (await fetch('http://127.0.0.1:9339/json')).json()).find(t => t.type === 'page');
const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
let id = 0; const pend = new Map(); const errs = []; const reqs = [];
const b64 = (s) => Buffer.from(s).toString('base64');
const cors = [{ name: 'Access-Control-Allow-Origin', value: '*' }, { name: 'Access-Control-Allow-Headers', value: '*' }, { name: 'Access-Control-Allow-Methods', value: 'POST, OPTIONS' }];
function fake(body) {
  const req = body.generationConfig?.responseJsonSchema?.required ?? [];
  if (req.includes('insights')) return { summary: 'Noyabrda xarajat daromaddan kam bo‘ldi.', insights: [{ title: 'Ovqat ko‘p', text: 'Ovqatga 45 000 so‘m sarfladingiz.' }], recommendations: [{ title: 'Uyda tushlik qiling', text: 'Haftada 3 kun uydan ovqat oling.', saving: 60000 }] };
  if (req.includes('results')) { const items = JSON.parse(body.contents[0].parts.at(-1).text.split('\n').slice(1).join('\n')); return { results: items.map((i) => ({ id: i.id, category: 'dam' })) }; }
  return {};
}
ws.onmessage = async (m) => { const d = JSON.parse(m.data);
  if (d.method === 'Runtime.exceptionThrown') errs.push(d.params.exceptionDetails.exception?.description?.split('\n')[0]);
  if (d.method === 'Runtime.consoleAPICalled' && d.params.type === 'error') errs.push('console: ' + d.params.args.map(a => a.value ?? a.description).join(' ').slice(0, 1500));
  if (d.method === 'Fetch.requestPaused') {
    const { requestId, request } = d.params;
    if (request.method === 'OPTIONS') { send('Fetch.fulfillRequest', { requestId, responseCode: 204, responseHeaders: cors }); return; }
    const body = JSON.parse(request.postData); reqs.push({ url: request.url, body });
    const reply = { candidates: [{ content: { role: 'model', parts: [{ text: JSON.stringify(fake(body)) }] }, finishReason: 'STOP' }] };
    send('Fetch.fulfillRequest', { requestId, responseCode: 200, responseHeaders: [...cors, { name: 'Content-Type', value: 'application/json' }], body: b64(JSON.stringify(reply)) });
    return; }
  if (pend.has(d.id)) { pend.get(d.id)(d); pend.delete(d.id); } };
const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (e) => (await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true })).result.result?.value;
await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
await send('Fetch.enable', { patterns: [{ urlPattern: '*generativelanguage.googleapis.com*' }] });
let confirmAnswer = true;
const setHooks = () => ev(`window.__confirms=[]; window.__alerts=[]; window.confirm=(m)=>{window.__confirms.push(m); return ${confirmAnswer};}; window.alert=(m)=>{window.__alerts.push(m)};
window.__csv=null; const _c=URL.createObjectURL; URL.createObjectURL=(b)=>{ b.arrayBuffer().then(buf=>{ const u=new Uint8Array(buf); window.__bom=u[0]===0xEF&&u[1]===0xBB&&u[2]===0xBF; window.__csv=new TextDecoder('utf-8',{ignoreBOM:true}).decode(u); }); return 'blob:x'; }; true`);
const go = async (p, w = 4500) => { await send('Page.navigate', { url: BASE + p }); await sleep(w); await setHooks(); };
const shot = async (n) => { const r = await send('Page.captureScreenshot', { format: 'png' }); writeFileSync(`${S}/${n}.png`, Buffer.from(r.result.data, 'base64')); };
const has = (x) => ev(`document.body.innerText.includes(${JSON.stringify(x)})`);
let pass = 0, fail = 0;
const check = async (name, c) => { let ok = false; try { ok = await c; } catch { ok = false; } ok ? pass++ : fail++; console.log((ok ? 'PASS' : 'FAIL') + '  ' + name); };
const tap = async (p) => { for (const type of ['mousePressed', 'mouseReleased']) await send('Input.dispatchMouseEvent', { type, x: p.x, y: p.y, button: 'left', clickCount: 1 }); await sleep(600); return true; };
const click = async (label, nth = -1) => { const p = await ev(`(() => { const b=[...document.querySelectorAll('[aria-label=${JSON.stringify(label)}]')].at(${nth}); if(!b) return null; b.scrollIntoView({block:'center'}); const r=b.getBoundingClientRect(); return {x:r.x+r.width/2,y:r.y+r.height/2}; })()`); return p ? tap(p) : false; };
const clickText = async (text, nth = -1) => { const p = await ev(`(() => { const el=[...document.querySelectorAll('div,span')].filter(e=>e.childElementCount===0 && e.textContent.trim()===${JSON.stringify(text)}).at(${nth}); if(!el) return null; el.scrollIntoView({block:'center'}); const r=el.getBoundingClientRect(); return {x:r.x+r.width/2,y:r.y+r.height/2}; })()`); return p ? tap(p) : false; };
const typeInto = async (selector, text, clear = false) => { await ev(`(() => { const i=document.querySelector(${JSON.stringify(selector)}); i.scrollIntoView({block:'center'}); i.focus(); ${clear ? 'i.select();' : ''} return true; })()`); await send('Input.insertText', { text }); await sleep(250); };
const blur = () => ev(`document.activeElement && document.activeElement.blur(); true`);
const fin = () => ev(`JSON.parse(localStorage.getItem('pso.finance'))`);
const today = new Date(); const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const TODAY = iso(today);
const addExpense = async (amount, note) => {
  await go('/moliya/amal?type=xarajat');
  await typeInto('input[placeholder="0"]', amount);
  await typeInto('input[placeholder="Masalan, tushlik"]', note);
  await clickText('Saqlash'); await sleep(800);
};

// --- 1. Eski (v1) ma'lumotlar bilan boshlash ---
await go('/', 7000);
await ev(`localStorage.clear(); localStorage.setItem('pso.geminiApiKey','AIzaSyTEST-SOXTA-KALIT-000000000000000');
localStorage.setItem('pso.finance', JSON.stringify({version:1, state:{transactions:[
 {id:'old1',type:'daromad',amount:800000,category:'stipendiya',date:'${TODAY.slice(0, 8)}01',note:'Stipendiya',createdAt:1},
 {id:'old2',type:'xarajat',amount:12000,category:'boshqa',date:'${TODAY.slice(0, 8)}01',note:'kino chiptasi',createdAt:2}]}})); true`);
await go('/moliya', 6000);
console.log('\n== 1. Migratsiya va bosh ekran');
await check('Eski yozuvlar saqlandi (balans 788 000)', has('788 000 so‘m'));
await check('Store oxirgi versiyaga (v3) ko‘tarildi, yozuvlar o‘zgarmadi', ev(`(() => { const f=JSON.parse(localStorage.getItem('pso.finance')); return f.version===3 && f.state.transactions.length===2 && f.state.transactions[0].amount===800000 && f.state.aiConsent===false; })()`));
await check('Grafiklar: Dinamika va taqsimot', ev(`document.body.innerText.includes('Dinamika') && document.body.innerText.includes('Xarajatlar taqsimoti')`));
await clickText('Yil'); await sleep(500);
await check('Yillik hisobot', has(`${today.getFullYear()}-yil`));
await clickText('Hafta'); await clickText('Oy');
await shot('fin-1-home');

console.log('\n== 2. Byudjet, limit ogohlantirishi, takrordan himoya, avto-kategoriya');
await go('/moliya/byudjet');
await typeInto('input[aria-label="Oylik byudjet"]', '100000'); await blur();
await typeInto('input[aria-label="Ovqat limiti"]', '50000'); await blur(); await sleep(500);
await check('Limitlar saqlandi', ev(`(() => { const b=JSON.parse(localStorage.getItem('pso.finance')).state.budget; return b.monthlyLimit===100000 && b.categoryLimits.ovqat===50000; })()`));
await go('/moliya/amal?type=xarajat');
await typeInto('input[placeholder="0"]', '45000');
await typeInto('input[placeholder="Masalan, tushlik"]', 'Korzinkadan non va sut');
await clickText('Saqlash'); await sleep(900);
await check('Izohdan kategoriya avtomatik: Ovqat', ev(`JSON.parse(localStorage.getItem('pso.finance')).state.transactions.some(t=>t.amount===45000 && t.category==='ovqat')`));
await check('Limitga yaqinlashish ogohlantirishi (90%)', ev(`window.__alerts.some(a=>a.includes('Ovqat: limitning 90%'))`));
confirmAnswer = false;
await go('/moliya/amal?type=xarajat');
await typeInto('input[placeholder="0"]', '45000');
await typeInto('input[placeholder="Masalan, tushlik"]', 'Korzinkadan non va sut');
await clickText('Saqlash'); await sleep(900);
await check('Takror yozuv aniqlandi va rad etilganda qo‘shilmadi', ev(`window.__confirms.some(m=>m.includes('Takror yozuvga o‘xshaydi')) && JSON.parse(localStorage.getItem('pso.finance')).state.transactions.filter(t=>t.amount===45000).length===1`));
confirmAnswer = true;
await addExpense('10000', 'Yandex Go taksi');
await check('"taksi" → Transport', ev(`JSON.parse(localStorage.getItem('pso.finance')).state.transactions.some(t=>t.amount===10000 && t.category==='transport' && t.source==='qolda')`));
await go('/moliya');
await check('Bosh ekranda limit banneri', ev(`document.body.innerText.includes('Ovqat: 90% ishlatildi')`));

console.log('\n== 3. Jamg‘arma va qarzlar');
await go('/moliya/jamgarma');
await typeInto('input[placeholder="Masalan: Noutbuk"]', 'Noutbuk');
await typeInto('input[placeholder="5 000 000"]', '6000000');
await clickText('Maqsad yaratish');
await typeInto('input[aria-label="Noutbuk: summa"]', '1500000');
await clickText('Qo‘shish');
await check('Maqsad: 1 500 000 / 6 000 000 · 25%', has('1 500 000 / 6 000 000 so‘m · 25%'));
await go('/moliya/qarzlar');
await clickText('Yangi qarz');
await typeInto('input[placeholder="Ism"]', 'Aziz');
await typeInto('input[placeholder="100 000"]', '200000');
await clickText('Saqlash');
await click('Aziz, qoldiq 200 000 so‘m');
await typeInto('input[placeholder="200 000"]', '50000');
await clickText('To‘lov qo‘shish');
await check('Qarz qoldig‘i 150 000', ev(`document.body.innerText.includes('150 000') && document.body.innerText.includes('sizga qaytarishadi')`));

console.log('\n== 4. Takrorlanuvchi to‘lov (bir marta yoziladi)');
await go('/moliya/takroriy');
await typeInto('input[placeholder="Masalan: Internet"]', 'Internet');
await typeInto('input[placeholder="50 000"]', '55000');
await clickText('Aloqa');
await clickText('Saqlash'); await sleep(1200);
const cnt = () => ev(`JSON.parse(localStorage.getItem('pso.finance')).state.transactions.filter(t=>t.source==='takroriy').length`);
await check('Bugungi to‘lov avtomatik yozildi', (async () => (await cnt()) === 1)());
await go('/moliya', 5000);
await go('/moliya/takroriy', 4000);
await check('Qayta ochilganda takror yozilmadi', (async () => (await cnt()) === 1)());
await check('Keyingi to‘lov sanasi ko‘rinadi', has('keyingisi'));

console.log('\n== 5. Kalendar, qidiruv, CSV');
await go('/moliya/kalendar');
await check('Kalendarda kelgusi takroriy to‘lov belgisi', has('rejadagi takroriy to‘lov'));
await go('/moliya/qidiruv');
await typeInto('input[aria-label="Moliyadan qidirish"]', 'taksi'); await sleep(500);
await check('Qidiruv: 1 ta natija', has('1 ta yozuv'));
await clickText('CSV ga eksport'); await sleep(800);
await check('CSV: BOM, sarlavha va yozuv', ev(`window.__csv && window.__csv.startsWith('\\uFEFFSana,Turi') && window.__csv.includes('Transport,-10000,Yandex Go taksi')`));

console.log('\n== 6. AI tahlil (alohida ruxsat bilan)');
await go('/moliya/tahlil');
const n0 = reqs.length;
await clickText('AI tahlil qilsin'); await sleep(1500);
await check('Moliyaviy ruxsat so‘raldi', ev(`window.__confirms.some(m=>m.includes('Moliyaviy ma’lumotlar'))`));
await check('Tahlil va tavsiyalar ko‘rindi', ev(`document.body.innerText.includes('Uyda tushlik qiling') && document.body.innerText.includes('60 000/oy')`));
await check('AI ga yig‘ma ma’lumot ketdi, kalit URL‘da emas', Promise.resolve(reqs[n0]?.body.contents[0].parts.at(-1).text.includes('expenses_by_category') && !reqs[n0].url.includes('AIza')));
await clickText('Kategoriyalash'); await sleep(1500);
await check('«Boshqa»: kino → Dam olish (telefonda, AI siz)', ev(`window.__confirms.some(m=>m.includes('kino chiptasi') && m.includes('Dam olish'))`));
await check('Kategoriya yangilandi', ev(`JSON.parse(localStorage.getItem('pso.finance')).state.transactions.find(t=>t.id==='old2').category==='dam'`));
await shot('fin-6-ai');

console.log('\n== 7. Eski bo‘limlar');
for (const p of ['/', '/moliya', '/oquv-markazi', '/profil', '/sozlamalar']) { await go(p, 3500); await check(`${p} ochildi`, ev(`!document.body.innerText.includes('Nimadir xato ketdi') && document.body.innerText.length>50`)); }

console.log(`\nJAMI: ${pass} o‘tdi, ${fail} xato`);
console.log('Konsol xatolari:', errs.length ? [...new Set(errs)] : 'yo‘q');
ws.close(); chrome.kill(); process.exit(0);
