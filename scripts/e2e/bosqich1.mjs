// 3.0 · BOSQICH 1: Maxfiylik markazi, qidiruv 2.0, shaxsiylashtirish — brauzerda to'liq oqim.
import { sleep, startBrowser } from './lib.mjs';

const b = await startBrowser('bosqich1', 9351);
const { ev, go, has, check, clickLabel, clickText, type, send } = b;

// Gemini soxta javobi
const b64 = (s) => Buffer.from(s).toString('base64');
const cors = [{ name: 'Access-Control-Allow-Origin', value: '*' }, { name: 'Access-Control-Allow-Headers', value: '*' }, { name: 'Access-Control-Allow-Methods', value: 'POST, OPTIONS' }];
const reqs = [];
b.onFetchPaused(({ requestId, request }) => {
  if (request.method === 'OPTIONS') return send('Fetch.fulfillRequest', { requestId, responseCode: 204, responseHeaders: cors });
  reqs.push(JSON.parse(request.postData));
  const chunk = { candidates: [{ content: { role: 'model', parts: [{ text: 'Salom! Yordam beraman.' }] }, finishReason: 'STOP' }] };
  send('Fetch.fulfillRequest', { requestId, responseCode: 200, responseHeaders: [...cors, { name: 'Content-Type', value: 'text/event-stream' }], body: b64(`data: ${JSON.stringify(chunk)}\r\n\r\n`) });
});
await send('Fetch.enable', { patterns: [{ urlPattern: '*generativelanguage.googleapis.com*' }] });

const store = (key) => ev(`JSON.parse(localStorage.getItem(${JSON.stringify(key)}) || 'null')`);

console.log('== Tayyorgarlik: eski (v5) sozlamalar va namuna ma’lumot');
await go('/', 6000);
await ev(`localStorage.clear();
localStorage.setItem('pso.geminiApiKey','AIzaSyTEST-SOXTA-KALIT-000000000000000');
localStorage.setItem('pso.settings', JSON.stringify({version:5,state:{name:'Ali',aiLanguage:'uz',biometricLock:false,themeMode:'dark',reminders:{enabled:false,lessonMinutes:15,tasks:true,exams:true,time:'09:00'},aiModel:'auto'}}));
localStorage.setItem('pso.schedule', JSON.stringify({version:1,state:{lessons:[{id:'L1',day:1,start:'08:30',end:'09:50',subject:'Toshkent tarixi',room:'401',teacher:'Hamidova',type:'Seminar'}]}}));
localStorage.setItem('pso.chat', JSON.stringify({version:3,state:{activeId:null,conversations:[{id:'C1',title:'Integral savoli',createdAt:1,updatedAt:Date.now(),messages:[{id:'m1',role:'user',text:'Bo‘laklab integrallash qanday?',createdAt:1},{id:'m2',role:'assistant',text:'u dv formulasi',createdAt:2,status:'done'}]}]}}));
true`);
await go('/', 5000);
await check('v5 → v6: ism saqlandi (Bosh sahifada «Ali»)', has('Ali'));
await check('Bosh sahifa kartochkalari joyida (AI yordamchi)', ev(`!!document.querySelector('[aria-label^="AI yordamchi. Savol"]')`));

console.log('\n== Qidiruv 2.0');
await go('/qidiruv');
await type(`document.querySelector('input[aria-label="Qidiruv so‘rovi"]')`, 'Тошкент');
await sleep(600);
await check('Kirill bilan yozilsa ham lotin darsni topadi', has('Toshkent tarixi'));
await ev(`(() => { const i=document.querySelector('input[aria-label="Qidiruv so‘rovi"]'); const set=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set; set.call(i,''); i.dispatchEvent(new Event('input',{bubbles:true})); return true; })()`);
await type(`document.querySelector('input[aria-label="Qidiruv so‘rovi"]')`, 'xamidova');
await sleep(600);
await check('x/h farqi: «xamidova» → Hamidova', has('Toshkent tarixi'));
await ev(`(() => { const i=document.querySelector('input[aria-label="Qidiruv so‘rovi"]'); const set=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set; set.call(i,''); i.dispatchEvent(new Event('input',{bubbles:true})); return true; })()`);
await type(`document.querySelector('input[aria-label="Qidiruv so‘rovi"]')`, 'integrallash');
await sleep(600);
await check('AI suhbati xabar matnidan topildi', has('AI suhbatlari'));
await clickLabel('Barcha bo‘limlar');
await clickLabel('Darslar');
await check('Bo‘lim filtri: «Darslar» tanlansa suhbat ko‘rinmaydi', ev(`!document.body.innerText.includes('Integral savoli')`));
await clickLabel('Barcha bo‘limlar');
await sleep(400);
await clickText('Integral savoli');
await sleep(1500);
await check('Natija bosilsa — aynan o‘sha suhbat ochiladi', ev(`location.pathname.endsWith('/ai') && document.body.innerText.includes('u dv formulasi')`));
await go('/qidiruv');
await check('Qidiruv tarixi saqlandi', has('Oxirgi qidiruvlar'));

console.log('\n== Shaxsiylashtirish');
await go('/korinish');
await clickLabel('Aksent rang: Zumrad');
await clickText('Juda katta');
await clickLabel('AI yordamchi: yashirish'.replace('AI yordamchi: yashirish', 'AI yordamchini yashirish'));
await type(`document.querySelector('input[aria-label="AI yordamchi nomi"]')`, ' Ustoz');
await ev(`document.querySelector('input[aria-label="AI yordamchi nomi"]').blur(); true`);
await clickLabel('Avatar: Ustoz');
await sleep(1200);
const s = await store('pso.settings');
await check('Sozlamalar v6 da saqlandi (aksent, shrift, yashirin kartochka)', s?.version === 6 && s.state.accent === 'zumrad' && s.state.fontScale === 1.3 && s.state.home.hidden.includes('ai'));
await go('/', 4000);
await check('Aksent qo‘llandi (tugma rangi zumrad)', ev(`getComputedStyle(document.querySelector('[aria-label="Tezkor qo‘shish"]')).backgroundColor === 'rgb(30, 158, 138)'`));
await check('Shrift 130% (sarlavha 34 × 1.3 = 44.2px)', ev(`[...document.querySelectorAll('[role="heading"],h1,div')].some(e => e.childElementCount===0 && getComputedStyle(e).fontSize==='44.2px')`));
await check('Yashirilgan AI kartochkasi Bosh sahifada yo‘q', ev(`!document.querySelector('[aria-label*="Savol bering yoki masala"]')`));
await check('Pastki menyu yozuvlari kesilmagan', ev(`[...document.querySelectorAll('div')].filter(e=>e.childElementCount===0 && ['Reja','Moliya','Profil'].includes(e.textContent.trim())).every(e=>e.scrollHeight<=e.clientHeight+1)`));
await go('/ai', 4000);
await check('AI nomi sarlavhada', has('Ustoz'));

console.log('\n== Maxfiylik markazi');
await go('/maxfiylik');
await check('Ekran ochildi', has('AI agent nima qila oladi'));
await clickLabel('AI agent: O‘chirish');
await sleep(800);
await check('O‘chirish darajasi o‘chirildi', ev(`JSON.parse(localStorage.getItem('pso.maxfiylik')).state.agentLevels.delete === false`));
await go('/ai', 4000);
await type(`[...document.querySelectorAll('textarea,input')].find(e=>e.placeholder==='Savolingizni yozing...')`, 'Salom');
await clickLabel('Yuborish');
await sleep(3000);
const tools = (reqs.at(-1)?.tools?.[0]?.functionDeclarations ?? []).map((t) => t.name);
await check('O‘chirilgan daraja amallari AI so‘roviga kirmadi', tools.length > 0 && !tools.includes('delete_lesson') && tools.includes('add_lesson'));
await go('/maxfiylik');
await check('So‘rov jurnalda (matnsiz)', ev(`document.body.innerText.includes('AI chat') && !JSON.stringify(localStorage.getItem('pso.maxfiylik')).includes('Salom')`));

await check(`Konsolda xato yo‘q ${JSON.stringify(b.errors().slice(0, 2))}`, b.errors().length === 0);
b.done();
