// TELEGRAM MINI APP MUHITI: soxta Telegram.WebApp (android) bilan —
// ochilish sozlamalari, "Orqaga" tugmasi, ilova ichidagi oynalar, fayl yuklab olish cheklovi.
import { sleep, startBrowser } from './lib.mjs';

const b = await startBrowser('telegram', 9397);
const { ev, go, has, check, clickText, send } = b;

// Telegram skriptining soxtasi — barcha chaqiruvlar window.__tg ga yoziladi
const FAKE = `(() => {
  const log = (window.__tg = { calls: [], back: { visible: false, cb: null } });
  const rec = (n) => (...a) => { log.calls.push(n); };
  window.Telegram = { WebApp: {
    platform: 'android', version: '8.0',
    isVersionAtLeast: (v) => parseFloat(v) <= 8.0,
    ready: rec('ready'), expand: rec('expand'), disableVerticalSwipes: rec('disableVerticalSwipes'),
    setHeaderColor: rec('setHeaderColor'), setBackgroundColor: rec('setBackgroundColor'), setBottomBarColor: rec('setBottomBarColor'),
    openLink: (u) => log.calls.push('openLink:' + u),
    BackButton: { show: () => { log.back.visible = true; }, hide: () => { log.back.visible = false; }, onClick: (cb) => { log.back.cb = cb; }, offClick: () => { log.back.cb = null; } },
  } };
  // brauzer oynalari Telegram ichida ishlatilmasligi kerak
  window.alert = () => log.calls.push('window.alert');
  window.confirm = () => { log.calls.push('window.confirm'); return true; };
})();`;
await send('Page.enable');
await send('Page.addScriptToEvaluateOnNewDocument', { source: FAKE });
// lib.go() alert/confirm ni qayta yozadi — bu testda o'zimiznikini ishlatamiz
const open = async (p, w = 4500) => { await send('Page.navigate', { url: (process.env.E2E_BASE || 'http://127.0.0.1:8790') + p }); await sleep(w); };
const tg = () => ev(`window.__tg`);

console.log('== Ochilish');
await open('/', 6000);
await ev(`localStorage.clear(); localStorage.setItem('pso.geminiApiKey','AIzaSyTEST-SOXTA-KALIT-000000000000000'); true`);
await open('/', 5000);
let t = await tg();
await check('ready + expand + disableVerticalSwipes + ranglar', ['ready', 'expand', 'disableVerticalSwipes', 'setHeaderColor', 'setBackgroundColor'].every((c) => t.calls.includes(c)));
await check('Bosh sahifada Telegram «Orqaga» tugmasi yashirin', t.back.visible === false);

console.log('\n== Orqaga tugmasi');
await open('/', 4000);
await ev(`(() => { const el=[...document.querySelectorAll('[aria-label]')].find(e=>e.getAttribute('aria-label')==='Umumiy qidiruv'); el.click(); return true; })()`);
await sleep(2000);
t = await tg();
await check('Ichki ekranda «Orqaga» ko‘rinadi', t.back.visible === true);
await ev(`window.__tg.back.cb && window.__tg.back.cb(); true`);
await sleep(1500);
t = await tg();
await check('«Orqaga» bosilsa bosh sahifaga qaytadi va tugma yashirinadi', (await ev(`!location.pathname.includes('qidiruv')`)) && t.back.visible === false);

console.log('\n== Ilova ichidagi oyna (window.confirm emas)');
await open('/sozlamalar', 4500);
await clickText('Dars jadvalini tozalash');
await sleep(800);
await check('Tasdiq oynasi ilova ichida chiqdi', ev(`!!document.querySelector('[role="alert"]') && document.body.innerText.includes('Bekor qilish')`));
t = await tg();
await check('window.confirm chaqirilmadi', !t.calls.includes('window.confirm'));
await clickText('Bekor qilish');
await sleep(600);
await check('«Bekor qilish» oynani yopdi', ev(`!document.querySelector('[role="alert"]')`));

console.log('\n== Fayl yuklab olish (Telegram telefon ilovasi)');
await ev(`localStorage.setItem('pso.finance', JSON.stringify({version:2,state:{transactions:[{id:'a',type:'xarajat',amount:25000,category:'ovqat',date:new Date().toISOString().slice(0,10),note:'tushlik',createdAt:1}],budget:{monthlyLimit:0,categoryLimits:{},warnAt:0.8},goals:[],debts:[],recurring:[],aiConsent:false,analyses:{}}})); true`);
await open('/moliya/qidiruv', 5000);
await clickText('CSV ga eksport');
await sleep(800);
await check('Jim qolmaydi: «yuklab olib bo‘lmaydi» xabari', has('yuklab olib bo‘lmaydi'));
t = await tg();
await check('window.alert chaqirilmadi', !t.calls.includes('window.alert'));
await b.shot('telegram-oyna');
await clickText('Tushunarli');

console.log('\n== Tashqi havola');
await open('/sozlamalar', 4500);
const linkOk = await clickText('Bepul kalitni qayerdan olaman? (aistudio.google.com)');
t = await tg();
if (linkOk) await check('Havola Telegram.openLink orqali ochildi', t.calls.some((c) => c.startsWith('openLink:https://aistudio.google.com')));
else console.log('  (havola matni topilmadi — o‘tkazib yuborildi)');

b.done();
