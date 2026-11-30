// 3.0 · BOSQICH 4: University Hub (semestrlar, JN/ON/YN qoidasi, GPA) va O'quv yo'l xaritasi.
import { sleep, startBrowser } from './lib.mjs';

const b = await startBrowser('bosqich4', 9391);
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
const acad = () => ev(`JSON.parse(localStorage.getItem('pso.akademik')).state`);
const setNum = async (label, value) => {
  await ev(`(() => { const i=document.querySelector('input[aria-label=${JSON.stringify(label)}]'); const set=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set; set.call(i,''); i.dispatchEvent(new Event('input',{bubbles:true})); i.focus(); return true; })()`);
  await send('Input.insertText', { text: value });
  await sleep(200);
};

console.log('== Tayyorgarlik: eski (v1) akademik ma’lumot');
await go('/', 6000);
await ev(`localStorage.clear();
localStorage.setItem('pso.geminiApiKey','AIzaSyTEST-SOXTA-KALIT-000000000000000');
localStorage.setItem('pso.schedule', JSON.stringify({version:1,state:{lessons:[{id:'L1',day:1,start:'08:30',end:'09:50',subject:'Fizika',room:'204',teacher:'Karimov',type:'Ma’ruza'}]}}));
const g = (o) => Object.assign({id:Math.random().toString(36).slice(2),subject:'Fizika',title:'B',score:80,maxScore:100,weight:1,type:'joriy',date:'2026-11-01',createdAt:1}, o);
localStorage.setItem('pso.akademik', JSON.stringify({version:1,state:{grades:[g({type:'joriy',score:90}),g({type:'oraliq',score:60})],attendance:[],credits:{Fizika:6},scale:{id:'gpa4',name:'GPA 4.0 (kredit tizimi)',maxPoints:4,bands:[{min:90,label:'A',points:4},{min:85,label:'A-',points:3.67},{min:80,label:'B+',points:3.33},{min:75,label:'B',points:3},{min:70,label:'B-',points:2.67},{min:65,label:'C+',points:2.33},{min:60,label:'C',points:2},{min:55,label:'D',points:1},{min:0,label:'F',points:0}]}}}));
true`);
await go('/universitet', 4500);

console.log('\n== University Hub');
// vazn rejimi: (90+60)/2 = 75% → B (3.0)
await check('v1 → v2: baholar saqlandi, GPA avvalgidek (75% → B, 3.00)', ev(`document.body.innerText.includes('Fizika') && document.body.innerText.includes('3.00') && document.body.innerText.includes('Karimov')`));
await check('Semestr: «Joriy semestr»', has('Joriy semestr'));

await go('/universitet/sozlama', 3500);
await clickText('JN/ON/YN ulushlari');
await setNum('Yakuniy ulushi, foiz', '30');
await clickText('Saqlash');
await check('Yig‘indi 100% bo‘lmasa saqlanmaydi', has('100% bo‘lishi kerak (hozir 90%)'));
await setNum('Yakuniy ulushi, foiz', '40');
await clickLabel('YN ga kirish sharti');
await setNum('YN oldidan kamida, foiz', '75');
await clickText('Saqlash');
await sleep(800);
const st = await acad();
await check('Qoida saqlandi (ulush, YN sharti 75%)', st.policy.mode === 'ulush' && st.policy.admissionMin === 75 && st.policy.shares.yakuniy === 40);

await go('/universitet', 4000);
// ulush: (90*20 + 60*30)/50 = 72 → B- ; YN oldidan 72 < 75
await check('Ulush bo‘yicha natija 72% (taxminiy) va JN/ON ko‘rsatildi', ev(`document.body.innerText.includes('72%') && document.body.innerText.includes('taxminiy') && document.body.innerText.includes('JN: 90%')`));
await check('YN ga kirish ogohlantirishi', has('YN ga kirish uchun kamida 75%'));

await type(`document.querySelector('input[aria-label="Yangi semestr nomi"]')`, '2026–2027, 2-semestr');
await clickLabel('Semestr qo‘shish');
await sleep(800);
const st2 = await acad();
await check('Yangi semestr faol bo‘ldi', st2.semesters.length === 2 && st2.activeSemesterId === st2.semesters[1].id);
await check('Umumiy GPA eski semestrdan hisoblanadi', ev(`document.body.innerText.includes('2.67')`));
await clickLabel('Semestr: Joriy semestr');
await sleep(600);
await check('Semestrni almashtirish', ev(`JSON.parse(localStorage.getItem('pso.akademik')).state.activeSemesterId === 'sem-1'`));
await check('HEMIS haqida ogohlantirish (integratsiya yo‘q)', has('HEMIS bilan avtomatik ulanish yo‘q'));

console.log('\n== O‘quv yo‘l xaritasi');
await go('/yol-xaritasi/yangi', 3500);
await clickText('AI bilan tuzish');
await check('Mavzusiz tuzilmaydi', has('mavzuni yozing'));
await type(`[...document.querySelectorAll('input')].find(e => (e.placeholder||'').includes('Python dasturlash'))`, 'Python dasturlash');
nextJson = { weeks: [{ title: 'Kirish', goal: 'Asoslar', topics: ['O‘zgaruvchilar', 'Shartlar'] }, { title: 'Funksiyalar', goal: '', topics: ['def', 'Rekursiya'] }, { title: 'Bo‘sh', topics: [] }] };
await clickText('AI bilan tuzish');
await sleep(2500);
await check('AI rejasi ko‘rsatildi va haftalar soniga moslandi (4 hafta)', ev(`document.body.innerText.includes('O‘zgaruvchilar') && document.body.innerText.includes('Takrorlash va mustahkamlash') && /4 haftalik reja/i.test(document.body.innerText)`));
await check('AI’ga faqat mavzu/daraja/maqsad ketdi', reqs.length === 1 && reqs[0].includes('Python dasturlash') && reqs[0].includes('Haftalar soni: 4'));
await clickText('Saqlash va boshlash');
await sleep(2000);
await check('Yo‘l xaritasi ochildi: haftalar va vazifalar', ev(`location.pathname.includes('/yol-xaritasi/reja') && document.body.innerText.includes('1-hafta') && document.body.innerText.includes('O‘zgaruvchilar')`));
const pid = await ev(`JSON.parse(localStorage.getItem('pso.yol-xaritalari')).state.paths[0].id`);

// Ortda qolish: vazifalar sanasini o'tmishga suramiz
await ev(`(() => { const d=JSON.parse(localStorage.getItem('pso.yol-xaritalari')); const p=d.state.paths[0]; const sh=(iso,n)=>{const x=new Date(iso+'T12:00:00'); x.setDate(x.getDate()-n); return x.toISOString().slice(0,10);}; p.tasks=p.tasks.map(t=>({...t,date:sh(t.date,10)})); p.startDate=sh(p.startDate,10); localStorage.setItem('pso.yol-xaritalari', JSON.stringify(d)); return true; })()`);
await go(`/yol-xaritasi/reja?id=${pid}`, 3500);
await check('Ortda qolish aniqlandi', has('o‘z vaqtida bajarilmagan'));
await clickText('Rejani qayta moslash');
await sleep(800);
await check('Qayta moslandi: bajarilmagan vazifalar bugundan boshlanadi', ev(`(() => { const p=JSON.parse(localStorage.getItem('pso.yol-xaritalari')).state.paths[0]; const t=new Date(); const today=t.getFullYear()+'-'+String(t.getMonth()+1).padStart(2,'0')+'-'+String(t.getDate()).padStart(2,'0'); return p.tasks.filter(x=>!x.done).every(x=>x.date>=today); })()`));
await check('Ogohlantirish yo‘qoldi', ev(`!document.body.innerText.includes('o‘z vaqtida bajarilmagan')`));
await clickText('Keyingi 7 kunni kalendarga qo‘shish');
await sleep(1200);
await check('Kalendarga qo‘shildi', ev(`(JSON.parse(localStorage.getItem('pso.planner')||'{"state":{"events":[]}}').state.events||[]).some(e => e.title.startsWith('Python dasturlash:'))`));
await go('/yol-xaritasi', 3000);
await check('Ro‘yxatda progress', ev(`document.body.innerText.includes('Python dasturlash') && /vazifa/.test(document.body.innerText)`));

await check(`Konsolda xato yo‘q ${JSON.stringify(b.errors().slice(0, 2))}`, b.errors().length === 0);
b.done();
