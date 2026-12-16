// RASMDAN HAFTALIK JADVAL: rasm tanlash → (soxta) AI o'qiydi → jadval avtomatik almashtiriladi →
// natija ko'rinadi → «Bekor qilish» eski jadvalni qaytaradi. Kirish nuqtalari: Reja → Jadval, yakshanba banneri.
import { fileURLToPath } from 'node:url';
import { sleep, startBrowser } from './lib.mjs';

const b = await startBrowser('jadval', 9396);
const { ev, go, has, check, clickLabel, clickText, send } = b;
const FIXTURE = fileURLToPath(new URL('./fixtures/sahifa.jpg', import.meta.url));

const b64 = (s) => Buffer.from(s).toString('base64');
const cors = [{ name: 'Access-Control-Allow-Origin', value: '*' }, { name: 'Access-Control-Allow-Headers', value: '*' }, { name: 'Access-Control-Allow-Methods', value: 'POST, OPTIONS' }];
const reqs = [];
let nextJson = {};
b.onFetchPaused(({ requestId, request }) => {
  if (request.method === 'OPTIONS') return send('Fetch.fulfillRequest', { requestId, responseCode: 204, responseHeaders: cors });
  reqs.push(request.postData ?? '');
  const body = { candidates: [{ content: { role: 'model', parts: [{ text: JSON.stringify(nextJson) }] }, finishReason: 'STOP' }] };
  send('Fetch.fulfillRequest', { requestId, responseCode: 200, responseHeaders: [...cors, { name: 'Content-Type', value: 'application/json' }], body: b64(JSON.stringify(body)) });
});
await send('Fetch.enable', { patterns: [{ urlPattern: '*generativelanguage.googleapis.com*' }] });
await send('Page.enable');
await send('Page.setInterceptFileChooserDialog', { enabled: true });
b.onEvent('Page.fileChooserOpened', async ({ backendNodeId }) => {
  await send('DOM.setFileInputFiles', { files: [FIXTURE, FIXTURE], backendNodeId });
});
const schedule = () => ev(`JSON.parse(localStorage.getItem('pso.schedule')||'{"state":{"lessons":[]}}').state`);

console.log('== Tayyorgarlik');
await go('/', 6000);
await ev(`localStorage.clear(); localStorage.setItem('pso.geminiApiKey','AIzaSyTEST-SOXTA-KALIT-000000000000000'); true`);

console.log('\n== Kirish nuqtasi: Reja → Jadval');
await go('/reja?view=jadval', 4000);
await check('«Rasmdan yangilash» kartasi bor', has('Rasmdan yangilash'));
await clickLabel('Jadvalni rasmdan yangilash');
await sleep(2500);
await check('Rasmdan jadval ekrani ochildi', ev(`location.pathname.endsWith('/dars-jadvali/rasmdan')`));
const before = (await schedule()).lessons?.length ?? 0;

console.log('\n== Rasm → AI → avtomatik almashtirish');
await b.type(`document.querySelector('input[placeholder^="Masalan, 211"]')`, 'KI-22');
nextJson = {
  is_schedule: true,
  note: 'KI-22 guruhi olindi.',
  lessons: [
    { day: 1, start: '8:30', end: '9:50', subject: 'Algoritmlar', room: '305', teacher: 'Aliyev B.', type: 'Ma’ruza' },
    { day: 1, start: '10:00', end: '11:20', subject: 'Algoritmlar', room: '305', teacher: 'Aliyev B.', type: 'Amaliyot' },
    { day: 3, start: '13:30', end: '14:50', subject: 'Ma’lumotlar bazasi', room: 'Lab 2', teacher: '', type: 'Laboratoriya' },
    { day: 3, start: '13:30', end: '14:50', subject: 'Ma’lumotlar bazasi' },
    { day: 5, start: '', end: '', subject: 'O‘qib bo‘lmagan qator' },
  ],
};
await clickText('Jadval rasmini tanlash');
for (let i = 0; i < 30 && !(await has('Jadval yangilandi')); i++) await sleep(500);
await b.shot('jadval-natija');
await check('Natija: «Jadval yangilandi»', has('Jadval yangilandi'));
const st = await schedule();
const newOnes = st.lessons.filter((l) => /Algoritmlar|Ma’lumotlar bazasi/.test(l.subject));
await check('Rasmdagi kunlar (Du, Ch) yangilandi: 3 dars, takror va xato qator tashlandi', newOnes.length === 3 && st.lessons.filter((l) => l.day === 1 || l.day === 3).length === 3 && st.lessons.every((l) => l.id));
await check('Rasmda yo‘q kunlar o‘zgarmadi', st.lessons.filter((l) => l.day !== 1 && l.day !== 3).length === st.photo.previous.filter((l) => l.day !== 1 && l.day !== 3).length && st.lessons.some((l) => l.day === 2));
await check('Natijada yangilangan kunlar yozilgan', has('Yangilangan kunlar: Dushanba, Chorshanba'));
await check('Eski jadval «Bekor qilish» uchun saqlandi', st.photo.previous?.length === before && before > 0);
await check('Guruh saqlandi va AI so‘roviga kirdi', st.photo.group === 'KI-22' && reqs.length === 1 && reqs[0].includes('KI-22'));
await check('Ikkala rasm ham AI’ga yuborildi', (reqs[0].match(/inlineData/g) || []).length === 2);
await check('Ogohlantirish: o‘qib bo‘lmagan qator', has('1 ta qatorni o‘qib bo‘lmadi'));
await check('AI izohi ko‘rsatildi', has('KI-22 guruhi olindi'));
await check('Kunlar bo‘yicha ro‘yxat', has('Dushanba') && has('Chorshanba') && has('Algoritmlar'));

console.log('\n== Bekor qilish');
await clickText('Bekor qilish');
await sleep(1200);
const st2 = await schedule();
await check('Eski jadval qaytdi', st2.lessons.length === before && st2.photo.previous === null);

console.log('\n== Jadval emas → hech narsa o‘zgarmaydi');
nextJson = { is_schedule: false, lessons: [] };
await clickText('Jadval rasmini tanlash');
await sleep(3000);
await check('Xato xabari, jadval o‘zgarmadi', ev(`window.__alerts.some(a => a.includes('jadvali topilmadi'))`).then(async (x) => x && (await schedule()).lessons.length === before));

console.log('\n== Yakshanba banneri');
await ev(`(() => { const s = JSON.parse(localStorage.getItem('pso.schedule')); s.state.photo.lastImportAt = null; localStorage.setItem('pso.schedule', JSON.stringify(s)); return true; })()`);
// Sahifadagi soatni yakshanba 20-dekabr 2026, 09:00 ga o'rnatamiz
await send('Page.addScriptToEvaluateOnNewDocument', { source: `(() => { const R = Date; const T = new R(2026, 11, 20, 9, 0).getTime(), s = R.now(); class D extends R { constructor(...a) { super(...(a.length ? a : [T + (R.now() - s)])); } static now() { return T + (R.now() - s); } } globalThis.Date = D; })();` });
await go('/', 5000);
await check('Soxta soat: yakshanba', ev(`new Date().getDay() === 0`));
await check('Yakshanba: bosh sahifada «Yangi hafta jadvali»', has('Yangi hafta jadvali'));
await b.shot('jadval-yakshanba');
await clickLabel('Kelasi hafta jadvali rasmini yuborish');
await sleep(2500);
await check('Banner rasmdan jadval ekraniga olib boradi va kelasi haftani ko‘rsatadi', ev(`location.pathname.endsWith('/dars-jadvali/rasmdan') && document.body.innerText.includes('Kelasi hafta') && document.body.innerText.includes('21-dekabr')`));

b.done();
