// 3.0 · BOSQICH 5: ma'ruza yozuvchisi (soxta mikrofon bilan haqiqiy yozish, pauza, saqlash, AI matn va konspekt)
// va aqlli skaner (galereyadan sahifa, sifat, AI rejimi, PDF yaratish).
import { fileURLToPath } from 'node:url';
import { sleep, startBrowser } from './lib.mjs';

const b = await startBrowser('bosqich5', 9395);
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
  await send('DOM.setFileInputFiles', { files: [FIXTURE], backendNodeId });
});
const lectures = () => ev(`JSON.parse(localStorage.getItem('pso.maruzalar')||'{"state":{"lectures":[]}}').state.lectures`);

console.log('== Tayyorgarlik');
await go('/', 6000);
await ev(`localStorage.clear(); localStorage.setItem('pso.geminiApiKey','AIzaSyTEST-SOXTA-KALIT-000000000000000'); true`);

console.log('\n== Ma’ruza yozuvchisi');
await go('/maruza/yozish', 4000);
await clickLabel('Yozishni boshlash');
await sleep(3500);
await check('Rozilik eslatmasi ko‘rsatildi va yozish boshlandi', ev(`document.body.innerText.includes('YOZILMOQDA') && JSON.parse(localStorage.getItem('pso.maruzalar')).state.consentShown === true`));
await clickLabel('Pauza');
await sleep(600);
await check('Pauza', has('PAUZA'));
await clickLabel('Davom ettirish');
await sleep(3500);
await clickLabel('To‘xtatish va saqlash');
await sleep(3000);
const ls = await lectures();
await check('Yozuv saqlandi (davomiylik, hajm, tur)', ls.length === 1 && ls[0].durationSec >= 5 && ls[0].sizeBytes > 0 && ls[0].status === 'yozildi');
await check('Yozuv ekrani ochildi (pleyer)', ev(`location.pathname.endsWith('/maruza/yozuv') && !!document.querySelector('[aria-label="Tinglash"]')`));

nextJson = { quality: 'yaxshi', segments: [{ start: '0:00', text: 'Bugun aniq integralni o‘rganamiz.' }, { start: '0:04', text: 'Integral egri chiziq ostidagi yuzani beradi.' }, { start: '9:59', text: 'To‘qilgan qism' }] };
await clickText('Matnga aylantirish (AI)');
await sleep(3000);
await check('Vaqt belgili matn (to‘qilgan vaqt tashlandi)', ev(`document.body.innerText.includes('aniq integralni') && document.body.innerText.includes('0:04') && !document.body.innerText.includes('To‘qilgan qism')`));
await check('AI’ga audio yuborildi', reqs.length === 1 && /audio\//.test(reqs[0]) && reqs[0].length > 1000);
await clickLabel('0:04 dan tinglash');
await sleep(500);
nextJson = { summary: 'Ma’ruza aniq integral haqida.', keyPoints: ['Integral — yuza'], concepts: [{ term: 'Aniq integral', definition: 'Chegaralangan yuza' }], formulas: ['\\int_a^b f(x)dx'] };
await clickText('Konspekt yaratish (AI)');
await sleep(2500);
await check('Konspekt: xulosa, tushunchalar, formulalar', ev(`/Xulosa/i.test(document.body.innerText) && document.body.innerText.includes('Chegaralangan yuza') && /Formulalar/i.test(document.body.innerText)`));
await clickText('Bazaga saqlash');
await sleep(1500);
await check('Bilimlar bazasiga yozuv sifatida saqlandi', ev(`JSON.parse(localStorage.getItem('pso.documents')).state.notes.some(n => (n.tags||[]).includes('maruza') && n.body.includes('[0:04]'))`));
await go('/maruza', 3000);
await check('Ro‘yxatda: «Matn tayyor»', has('Matn tayyor'));

console.log('\n== Aqlli skaner');
await go('/skaner', 3500);
await clickText('Galereya');
await sleep(3500);
await check('Sahifa qo‘shildi (o‘lcham va hajm)', ev(`document.body.innerText.includes('1-sahifa') && /\\d+×\\d+/.test(document.body.innerText)`));
await clickLabel('1-sahifani aylantirish');
await sleep(2500);
await check('Aylantirildi (eni va bo‘yi almashdi)', ev(`/1600×1200|2000×1500/.test(document.body.innerText)`));
nextJson = { quality: 'yomon', issues: ['Pastki qism xira'], answer: '2x + 4 = 8 → **x = 2**', uncertain: ['oxirgi qator'] };
reqs.length = 0;
await clickText('AI bilan bajarish');
await sleep(3000);
await check('AI javobi, sifat ogohlantirishi, noaniq joylar va ogohlantirish matni', ev(`document.body.innerText.includes('x = 2') && document.body.innerText.includes('Pastki qism xira') && document.body.innerText.includes('oxirgi qator') && document.body.innerText.includes('tekshirilgan fakt emas')`));
await check('AI’ga rasm yuborildi', reqs.length === 1 && reqs[0].includes('image/jpeg'));
await ev(`window.__blobs=[]; const o=URL.createObjectURL; URL.createObjectURL=(b)=>{window.__blobs.push(b); return o(b)}; HTMLAnchorElement.prototype.click=function(){}; true`);
await clickText('PDF yaratish');
await sleep(2500);
await check('PDF yaratildi (%PDF)', ev(`(async () => { const bl=window.__blobs.at(-1); if(!bl) return false; const t=new TextDecoder().decode(new Uint8Array(await bl.arrayBuffer()).slice(0,5)); return bl.type==='application/pdf' && t==='%PDF-'; })()`));
await clickText('Bilimlar bazasiga saqlash');
await sleep(1500);
await check('Javob bilimlar bazasiga saqlandi', ev(`JSON.parse(localStorage.getItem('pso.documents')).state.notes.some(n => (n.tags||[]).includes('skaner'))`));

await check(`Konsolda xato yo‘q ${JSON.stringify(b.errors().slice(0, 2))}`, b.errors().length === 0);
b.done();
