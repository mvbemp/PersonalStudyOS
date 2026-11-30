// 3.0 · BOSQICH 2: kunlik hisobot, maqsadlar, odatlar va streak, Eisenhower, haftalik tahlil.
import { sleep, startBrowser } from './lib.mjs';

const b = await startBrowser('bosqich2', 9361);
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
const store = (key) => ev(`JSON.parse(localStorage.getItem(${JSON.stringify(key)}) || 'null')`);

console.log('== Tayyorgarlik');
await go('/', 6000);
await ev(`(() => {
  const iso = (d) => d.getFullYear() + '-' + String(d.getMonth()+1).padStart(2,'0') + '-' + String(d.getDate()).padStart(2,'0');
  const now = new Date(); const day = now.getDay();
  const add = (n) => { const d = new Date(now); d.setDate(d.getDate()+n); return iso(d); };
  localStorage.clear();
  localStorage.setItem('pso.geminiApiKey','AIzaSyTEST-SOXTA-KALIT-000000000000000');
  localStorage.setItem('pso.schedule', JSON.stringify({version:1,state:{lessons:[{id:'L1',day,start:'23:00',end:'23:50',subject:'Kechki Fizika',room:'204',teacher:'',type:'Ma’ruza'},{id:'L2',day,start:'23:51',end:'23:59',subject:'Xonasiz dars',room:'',teacher:'',type:'Seminar'}]}}));
  const t = (o) => Object.assign({id:Math.random().toString(36).slice(2),title:'V',kind:'vazifa',subject:'',dueDate:null,priority:'orta',note:'',done:false,createdAt:1,completedAt:null}, o);
  localStorage.setItem('pso.study', JSON.stringify({version:2,state:{tasks:[
    t({title:'Referat topshirish',dueDate:add(0),priority:'yuqori',note:'MAXFIY_IZOH'}),
    t({title:'Kechikkan laboratoriya',dueDate:add(-3)}),
    t({title:'Matematika imtihoni',kind:'imtihon',dueDate:add(2)}),
  ]}}));
  return true; })()`);
await go('/kunlik-hisobot?tur=ertalab', 5000);

console.log('\n== Ertalabki hisobot (AI’siz)');
await check('Darslar bo‘limi va bugungi dars', ev(`document.body.innerText.includes('Kechki Fizika')`));
await check('Bugungi va kechikkan vazifalar', ev(`document.body.innerText.includes('Referat topshirish') && document.body.innerText.includes('Kechikkan laboratoriya')`));
await check('Yaqin imtihon (2 kun)', ev(`document.body.innerText.includes('Matematika imtihoni') && document.body.innerText.includes('2 kun qoldi')`));
await check('Mahalliy tavsiyalar', has('Tavsiyalar'));

nextJson = { summary: 'Bugun referatni tugatish muhim.', plan: [{ time: '18:00', title: 'Referat' }, { time: '99:00', title: 'Xato' }], tips: ['Telefonni uzoqroq qo‘ying'] };
await clickText('AI tavsiyasini olish');
await sleep(2500);
await check('AI tavsiyasi ko‘rindi (noto‘g‘ri vaqt tashlandi)', ev(`document.body.innerText.includes('Bugun referatni tugatish muhim.') && document.body.innerText.includes('18:00') && !document.body.innerText.includes('99:00')`));
await check('AI’ga izoh matni va moliya ketmadi', reqs.length === 1 && !reqs[0].includes('MAXFIY_IZOH') && !reqs[0].includes('Moliya:'));

await clickLabel('Ertalabki hisobot');
await sleep(900);
await check('Ertalabki eslatma 07:30 ga yoqildi', ev(`JSON.parse(localStorage.getItem('pso.samaradorlik')).state.briefing.morning === '07:30'`));
await check('Umumiy eslatmalar o‘chiqligi haqida ogohlantirish', has('umumiy eslatmalarni yoqing'));

await clickText('🌙 Kechqurun');
await check('Kechki hisobot: ko‘rsatkich va ertangi kun', ev(`document.body.innerText.includes('Kun ko‘rsatkichi') && document.body.innerText.includes('Ertaga')`));

console.log('\n== Maqsadlar va odatlar');
await go('/samaradorlik');
await type(`document.querySelector('input[aria-label="Yangi maqsad"]')`, 'Ikki bob o‘qish');
await clickLabel('Maqsad qo‘shish');
await check('Kunlik maqsad qo‘shildi', has('Ikki bob o‘qish'));
await type(`document.querySelector('input[aria-label="Yangi maqsad"]')`, 'Ikki bob o‘qish');
await clickLabel('Maqsad qo‘shish');
await check('Takror maqsad qo‘shilmaydi', has('allaqachon bor'));
await clickLabel('Ikki bob o‘qish');
await sleep(800);
await check('Maqsad bajarildi deb belgilandi', ev(`JSON.parse(localStorage.getItem('pso.samaradorlik')).state.goals[0].done === true`));

await clickText('+ Yangi odat');
await sleep(1500);
await clickLabel('Namuna: Sport');
await clickText('Saqlash');
await sleep(1500);
await check('Odat saqlandi va ro‘yxatda', has('Sport'));
await clickLabel('Sport, bugun');
await sleep(800);
const st = await store('pso.samaradorlik');
await check('Bugun bajarildi, streak 1', Object.values(st.state.habitLog)[0]?.length === 1 && (await has('🔥 1')));

console.log('\n== Eisenhower va hafta');
await clickText('Matritsa');
await check('Matritsa: muhim va shoshilinch vazifa «Darhol bajaring» da', ev(`(() => { const t=document.body.innerText; return t.includes('Darhol bajaring') && t.indexOf('Referat topshirish') > t.indexOf('Darhol bajaring') && t.indexOf('Referat topshirish') < t.indexOf('Rejalashtiring'); })()`));
await clickText('Hafta');
await check('Haftalik statistika', (await has('O‘qish vaqti (daqiqa)')) && (await has('Muddati o‘tgan vazifalar')));
nextJson = { text: 'Bu hafta o‘qish vaqti kam. Har kuni 25 daqiqadan boshlang.' };
await clickText('AI tahlilini olish');
await sleep(2500);
await check('AI tahlili chiqdi', has('Har kuni 25 daqiqadan boshlang'));

console.log('\n== Bosh sahifa');
await go('/', 4000);
await check('Hisobot kartochkasi', ev(`/Ertalabki hisobot|Kun yakuni/.test(document.body.innerText)`));
await check('Odatlar kartochkasi (Sport)', ev(`document.body.innerText.includes('Odatlar va maqsadlar') && document.body.innerText.includes('Sport')`));
await go('/maxfiylik');
await check('Jurnalda hisobot va tahlil so‘rovlari', ev(`document.body.innerText.includes('Ertalabki hisobot') && document.body.innerText.includes('Samaradorlik tahlili')`));

await check(`Konsolda xato yo‘q ${JSON.stringify(b.errors().slice(0, 2))}`, b.errors().length === 0);
b.done();
