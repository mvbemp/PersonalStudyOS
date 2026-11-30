// 3.0 · BOSQICH 3: Second Brain — bilimlar bazasi, turlar, teglar, papkalar, sevimlilar,
// [[havolalar]], backlinks, qayta nomlash, graf, takroriylarni birlashtirish, bazadan AI savol, umumlashtirish.
import { sleep, startBrowser } from './lib.mjs';

const b = await startBrowser('bosqich3', 9381);
const { ev, go, has, check, clickLabel, clickText, type, send } = b;

const b64 = (s) => Buffer.from(s).toString('base64');
const cors = [{ name: 'Access-Control-Allow-Origin', value: '*' }, { name: 'Access-Control-Allow-Headers', value: '*' }, { name: 'Access-Control-Allow-Methods', value: 'POST, OPTIONS' }];
const reqs = [];
let nextJson = {};
b.onFetchPaused(({ requestId, request }) => {
  if (request.method === 'OPTIONS') return send('Fetch.fulfillRequest', { requestId, responseCode: 204, responseHeaders: cors });
  reqs.push(request.postData);
  const body = { candidates: [{ content: { role: 'model', parts: [{ text: JSON.stringify(nextJson) }] }, finishReason: 'STOP' }] };
  send('Fetch.fulfillRequest', { requestId, responseCode: 200, responseHeaders: [...cors, { name: 'Content-Type', value: 'application/json' }], body: b64(JSON.stringify(body)) });
});
await send('Fetch.enable', { patterns: [{ urlPattern: '*generativelanguage.googleapis.com*' }] });
const notes = () => ev(`JSON.parse(localStorage.getItem('pso.documents')).state.notes`);
const clearInput = (sel) => ev(`(() => { const i=${sel}; const set=Object.getOwnPropertyDescriptor(i.tagName==='TEXTAREA'?HTMLTextAreaElement.prototype:HTMLInputElement.prototype,'value').set; set.call(i,''); i.dispatchEvent(new Event('input',{bubbles:true})); return true; })()`);
const field = (placeholderPart) => `[...document.querySelectorAll('input,textarea')].find(e => (e.placeholder||'').includes(${JSON.stringify(placeholderPart)}))`;

console.log('== Tayyorgarlik: eski (1.0) formatdagi konspektlar');
await go('/', 6000);
const phys = 'Nyuton qonunlari jism massasi tezlanish kuch harakat inersiya birinchi qonun';
await ev(`localStorage.clear();
localStorage.setItem('pso.geminiApiKey','AIzaSyTEST-SOXTA-KALIT-000000000000000');
localStorage.setItem('pso.documents', JSON.stringify({version:1,state:{files:[],notes:[
 {id:'A',title:'Integral',subject:'Matematika',body:'Hosilaga teskari amal. Bog‘liq: [[Hosila]]',createdAt:1,updatedAt:1},
 {id:'B',title:'Hosila',subject:'Matematika',body:'Funksiyaning o‘zgarish tezligi',createdAt:2,updatedAt:2},
 {id:'C',title:'Fotosintez',subject:'Biologiya',body:'Xlorofill quyosh nurida kislorod ajratadi',createdAt:3,updatedAt:3},
 {id:'N1',title:'Dinamika',subject:'Fizika',body:'${phys}',createdAt:4,updatedAt:4},
 {id:'N2',title:'Dinamika nusxa',subject:'Fizika',body:'${phys}',createdAt:5,updatedAt:5}
]}})); true`);
await go('/hujjatlar', 4500);

console.log('\n== Bilimlar bazasi ro‘yxati');
await check('Eski konspektlar ko‘rinadi (ko‘chirishsiz)', ev(`['Integral','Hosila','Fotosintez'].every(t => document.body.innerText.includes(t))`));
await check('Takroriy yozuvlar soni ko‘rsatildi', has('Takroriy: 1'));
await type(`document.querySelector('input[aria-label="Bilimlar bazasidan qidirish"]')`, 'Интеграл');
await sleep(500);
await check('Kirillcha qidiruv: faqat «Integral»', ev(`document.body.innerText.includes('Integral') && !document.body.innerText.includes('Fotosintez')`));
await clearInput(`document.querySelector('input[aria-label="Bilimlar bazasidan qidirish"]')`);

await clickLabel('Tur: G‘oya');
await check('Tur filtri: g‘oya yo‘q — bo‘sh holat', has('Hech narsa topilmadi'));
await clickText('Yangi yozuv');
await sleep(1500);
await check('Yangi yozuv turi oldindan tanlangan (G‘oya)', has('Yangi g‘oya'));
await type(field('G‘oya qisqacha'), 'Talabalar uchun ilova');
await type(field('fizika, kvant'), '#Startap, ilova');
await type(field('2-semestr'), 'Loyihalar');
await clickText('Saqlash');
await sleep(1500);
const n1 = await notes();
const idea = n1.find((n) => n.title === 'Talabalar uchun ilova');
await check('G‘oya saqlandi: tur, teglar, papka', idea?.kind === 'goya' && JSON.stringify(idea.tags) === '["startap","ilova"]' && idea.folder === 'Loyihalar');
await check('Teg va papka filtrlari paydo bo‘ldi', ev(`!!document.querySelector('[aria-label="Teg: #startap"]') && !!document.querySelector('[aria-label="Papka: 📁 Loyihalar"]')`));
await go('/hujjatlar', 3500);
await clickLabel('Integral: sevimlilarga qo‘shish');
await sleep(600);
await check('Sevimlilarga qo‘shildi', ev(`JSON.parse(localStorage.getItem('pso.documents')).state.notes.find(n=>n.id==='A').favorite === true`));

console.log('\n== Havolalar va backlinks');
await go('/hujjatlar/konspekt?id=B', 3500);
await check('Backlinks: «Integral» → «Hosila»', ev(`(() => { const t=document.body.innerText.toLowerCase(); return t.includes('bu yozuvga havola qilganlar') && t.indexOf('integral') > t.indexOf('bu yozuvga havola qilganlar'); })()`));
await clearInput(field('3-ma’ruza'));
await type(field('3-ma’ruza'), 'Hosila (derivativ)');
await clickText('Saqlash');
await sleep(1500);
await check('Qayta nomlansa — «Integral» dagi havola ham yangilandi', ev(`JSON.parse(localStorage.getItem('pso.documents')).state.notes.find(n=>n.id==='A').body.includes('[[Hosila (derivativ)]]')`));
await go('/hujjatlar/konspekt?id=C', 3500);
await clickLabel('Boshqa yozuvga havola qo‘shish');
await type(`document.querySelector('input[aria-label="Havola uchun yozuv qidirish"]')`, 'Integ');
await clickLabel('Havola: Integral');
await check('[[Integral]] matnga qo‘shildi', ev(`[...document.querySelectorAll('textarea')].some(t => t.value.includes('[[Integral]]'))`));

console.log('\n== Bilimlar xaritasi');
await go('/hujjatlar/graf', 4000);
await check('Graf chizildi (tugunlar va chiziqlar)', ev(`document.querySelectorAll('svg circle').length >= 5 && document.querySelectorAll('svg line').length >= 1`));
await clickLabel('Konspekt: Integral');
await check('Tugun tanlandi — «Ochish»', ev(`!!document.querySelector('[aria-label="Integralni ochish"]')`));

console.log('\n== Takroriylar');
await go('/hujjatlar/takroriy', 3500);
await check('Takroriy juftlik topildi', has('bir xil'));
await clickText('1-ga birlashtirish');
await sleep(1200);
const n2 = await notes();
await check('Birlashtirildi: bitta yozuv qoldi', n2.filter((n) => n.title.startsWith('Dinamika')).length === 1);

console.log('\n== Bazadan so‘rash (AI, manbalar bilan)');
await go('/hujjatlar/savol', 3500);
nextJson = { found: true, answer: 'Integral — hosilaga teskari amal [#1].', sources: [{ ref: 1, quote: 'Hosilaga teskari amal' }, { ref: 42 }] };
await type(`document.querySelector('textarea[aria-label="Bilimlar bazasiga savol"]')`, 'Hosilaga teskari amal nima?');
await clickLabel('Savolni yuborish');
await sleep(2500);
await check('Javob va manba ko‘rsatildi (to‘qilgan #42 yo‘q)', ev(`document.body.innerText.includes('hosilaga teskari amal') && !!document.querySelector('[aria-label="Manba 1: Integral"]') && !document.body.innerText.includes('#42')`));
await check('AI’ga mos bo‘lmagan yozuv yuborilmadi', reqs.length === 1 && reqs[0].includes('Hosilaga teskari') && !reqs[0].includes('kislorod'));
await clickLabel('Manba 1: Integral');
await sleep(1500);
await check('Manba bosilsa — yozuv ochiladi', ev(`location.pathname.includes('/hujjatlar/konspekt') && [...document.querySelectorAll('textarea')].some(t => t.value.includes('Hosilaga teskari amal'))`));

console.log('\n== AI umumlashtirish');
nextJson = { summary: 'Integral va hosila o‘zaro teskari.', points: ['Integral yuzani beradi'] };
await clickText('AI bilan umumlashtirish');
await sleep(2500);
await check('Xulosa chiqdi', has('o‘zaro teskari'));
await clickText('Matn oxiriga qo‘shish');
await check('Xulosa matnga qo‘shildi', ev(`[...document.querySelectorAll('textarea')].some(t => t.value.includes('## Qisqa xulosa'))`));

await check(`Konsolda xato yo‘q ${JSON.stringify(b.errors().slice(0, 2))}`, b.errors().length === 0);
b.done();
