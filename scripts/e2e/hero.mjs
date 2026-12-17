// HERO STUDY SPACE INTEGRATSIYASI: kirish → jadval/imtihon/vazifalar keladi → tahlil → qayta ochilganda
// login/parol o'zi to'ldiriladi. Soxta Hero serveri (CDP Fetch). Ixtiyoriy: HERO_REAL=1 — haqiqiy serverga
// noto'g'ri parol bilan bitta so'rov (CORS va xato xabarini tekshirish).
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { sleep, startBrowser } from './lib.mjs';
const DOCX = readFileSync(fileURLToPath(new URL('./fixtures/sillabus.docx', import.meta.url)));

const b = await startBrowser('hero', 9399);
const { ev, go, has, check, clickText, send, type } = b;

const unix = (y, m, d, h, mi) => Math.floor(new Date(y, m - 1, d, h, mi).getTime() / 1000);
const now = new Date();
const mon = new Date(now); mon.setDate(now.getDate() - ((now.getDay() + 6) % 7) + (now.getDay() === 0 || now.getDay() === 6 ? 7 : 0));
const at = (offset, h, mi) => unix(mon.getFullYear(), mon.getMonth() + 1, mon.getDate() + offset, h, mi);
const SCHEDULE = [
  { day: String(at(3, 0, 0)), events: [
    { begin_time: at(3, 9, 55), end_time: at(3, 11, 15), subject: { name: 'Sanoat iqtisodiyoti' }, subjectType: { name: 'Seminar' }, auditorium: { aud_num: 'B-302' }, employee: { person: { sur_name_kz: 'Siddiqova', first_name_kz: 'Farangizxon' } } },
    { begin_time: at(3, 12, 45), end_time: at(3, 14, 5), subject: { name: 'Statistika' }, subjectType: { name: 'Maruza' }, auditorium: { aud_num: 'D-310' }, employee: {} },
  ] },
  { day: String(at(4, 0, 0)), events: [{ begin_time: at(4, 8, 30), end_time: at(4, 9, 50), subject: { name: 'Statistika' }, subjectType: { name: 'Seminar' }, auditorium: { aud_num: 'A-305' }, employee: {} }] },
];
const inDays = (n, h) => unix(now.getFullYear(), now.getMonth() + 1, now.getDate() + n, h, 0);
const QUIZ = { count: 1, data: { a: { schedule_id: '77', schedule_begin_time: String(inDays(2, 10)), schedule_end_time: String(inDays(2, 11)), subject_name: 'Statistika', subject_control_type_name: 'Oraliq nazorat', quiz_name: 'ON-1', lastQuizUserResult: {} } } };
const HOMEWORK = { data: [{ homework_working_id: 501, theme_name: 'Regressiya tahlili', subject: { name: 'Statistika' }, time: String(inDays(3, 23)), status_name: 'Новое', homework_learner: {} }] };

const USER = { email: 'talaba@kokanduni.uz', study_year: '2', person: { sur_name_kz: 'Karimov', first_name_kz: 'Aziz', last_name_kz: 'Botir o‘g‘li', birth_day: '2005-04-12' }, learner: { IDU: '220145', qualification: { name: 'Moliya' } }, department: { name: 'Iqtisodiyot fakulteti' }, learner_groups: [{ name: 'MM-22-01' }] };
const SEMESTERS = [{ id: '12', semester_name: '2026-2027 kuzgi', current: '1', status: '2', rd_min: '50', limit_absence_all: '20' }];
const gbEv = (id, off, status, mark) => ({ id, status, mark, lesson_name: `Mavzu ${id}`, schedule: [{ begin_time: String(inDays(-off, 10)) }] });
const GRADEBOOK = { resultSubjects: {
  a: { admit: { subject_id: '301', lessons_count: '30', absence_count_all: '5', allPercent: '16.7', avaibale_count_all: '1', admit: '1' }, subject: { name: 'Statistika', employee: { 1: 'Yusupov A.' } }, rating: [{ mark: '78' }, { mark: '84' }], rk: [{ mark: '70' }], rd: { mark: '79' }, events: [gbEv(1, 10, 1, '80'), gbEv(2, 3, 3, null)] },
  b: { admit: { subject_id: '302', lessons_count: '20', absence_count_all: '0', allPercent: '0', admit: '0' }, subject: { name: 'Xorijiy til' }, rating: [], rk: [], rd: { mark: '45' }, events: [gbEv(3, 5, 1, '90')] },
} };
const MY_LIST = { currentSubject: [{ id: 41, name: 'Statistika', code: 'STAT-201', credit_count: '6', ects: '6', controlType: { name: 'Imtihon' }, lecture_count: 30, practice_count: 30, employee: [{ person: { sur_name_kz: 'Yusupov', first_name_kz: 'Abbos' } }] }] };
const COURSE = { 0: { id: 41, name: 'Statistika', description: '<p>Statistik usullar.</p>', lessons: [
  { id: 901, name: 'Kirish: statistika predmeti', week_number: 1, lessonType: { name: 'Ma’ruza', type: 0 }, description: '<p>Statistika predmeti, bosh to‘plam va tanlanma, ma’lumot turlari va o‘lchov shkalalari.</p>', lessonMaterials: [{ id: 1, name: 'Ma’ruza 1', file_extension: 'pdf', fileFullUrl: '/storage/a.pdf', deleted: 0 }], links: [{ name: 'Video dars', url: 'https://youtu.be/x' }], books: [{ name: 'Statistika asoslari' }] },
] }, subjectMaterial: [{ id: 7, name: 'Sillabus', file_extension: 'docx', fileFullUrl: '/storage/sillabus.docx', deleted: 0 }] };
const b64 = (s) => Buffer.from(s).toString('base64');
const cors = [{ name: 'Access-Control-Allow-Origin', value: '*' }, { name: 'Access-Control-Allow-Headers', value: '*' }, { name: 'Access-Control-Allow-Methods', value: 'GET, POST, OPTIONS' }, { name: 'Content-Type', value: 'application/json' }];
const seen = [];
b.onFetchPaused(({ requestId, request }) => {
  if (request.method === 'OPTIONS') return send('Fetch.fulfillRequest', { requestId, responseCode: 204, responseHeaders: cors });
  const u = new URL(request.url);
  seen.push(`${request.method} ${u.pathname} ${request.headers.Authorization || ''}`);
  let code = 200, body = {};
  if (u.pathname.endsWith('/users/login')) {
    const p = JSON.parse(request.postData || '{}');
    if (p.email === 'talaba' && p.pass === 'sir123') body = { token: 'TOKEN-1' };
    else { code = 422; body = [{ message: 'Введен неверный логин или пароль.' }]; }
  } else if (u.pathname.endsWith('/schedule/list')) body = SCHEDULE;
  else if (u.pathname.endsWith('/quiz/schedule-quiz-list')) body = QUIZ;
  else if (u.pathname.endsWith('/homework/list')) body = HOMEWORK;
  else if (u.pathname.endsWith('/users/current')) body = USER;
  else if (u.pathname.endsWith('/gradebook/semesters-list')) body = SEMESTERS;
  else if (u.pathname.endsWith('/subject/my-list')) body = MY_LIST;
  else if (u.pathname.endsWith('/subject/get-by-id')) body = COURSE;
  else if (u.pathname.endsWith('/storage/sillabus.docx')) {
    return send('Fetch.fulfillRequest', { requestId, responseCode: 200, responseHeaders: [...cors.filter((h) => h.name !== 'Content-Type'), { name: 'Content-Type', value: 'application/octet-stream' }], body: DOCX.toString('base64') });
  }
  else if (u.pathname.endsWith('/gradebook/gradebook-data')) body = GRADEBOOK;
  send('Fetch.fulfillRequest', { requestId, responseCode: code, responseHeaders: cors, body: b64(JSON.stringify(body)) });
});

if (process.env.HERO_REAL === '1') {
  console.log('== Haqiqiy Hero serveri (noto‘g‘ri parol, CORS)');
  await go('/universitet/hero', 5000);
  await type(`document.querySelector('input[autocomplete="username"]')`, 'pso-test-mavjud-emas');
  await type(`document.querySelector('input[type="password"]')`, 'notogri-parol');
  await clickText('Ulanish');
  for (let i = 0; i < 20 && !(await ev(`window.__alerts.length > 0`)); i++) await sleep(500);
  await check('Haqiqiy server: brauzerdan javob keldi (CORS ishlaydi), xato tushunarli', ev(`window.__alerts.some(a => a.includes('Login yoki parol noto‘g‘ri'))`));
}

await send('Fetch.enable', { patterns: [{ urlPattern: '*api.kokand.hero.study*' }] });

console.log('\n== Kirish');
await go('/', 5000);
await ev(`localStorage.clear(); true`);
await go('/profil', 4000);
await check('Profil’da «Universitet tizimi (Hero)»', has('Universitet tizimi (Hero)'));
await go('/universitet/hero', 4000);
await type(`document.querySelector('input[autocomplete="username"]')`, 'talaba');
await type(`document.querySelector('input[type="password"]')`, 'xato');
await clickText('Ulanish');
await sleep(1500);
await check('Noto‘g‘ri parol — tushunarli xato', ev(`window.__alerts.some(a => a.includes('Login yoki parol noto‘g‘ri'))`));
await ev(`(() => { const i=document.querySelector('input[type="password"]'); i.focus(); i.select(); return true; })()`);
await send('Input.insertText', { text: 'sir123' });
await sleep(300);
await ev(`window.__alerts=[]; true`);
await clickText('Ulanish');
for (let i = 0; i < 20 && !(await has('Ulangan: Karimov')); i++) await sleep(500);
await check('Ulandi (to‘liq ism Hero’dan)', has('Ulangan: Karimov Aziz'));
await check('Token bilan so‘raldi (Bearer)', Promise.resolve(seen.some((s) => s.includes('/schedule/list Bearer TOKEN-1'))));
await check('Natija: 3 dars, 1 imtihon, 1 vazifa', ev(`window.__alerts.some(a => a.includes('3 ta dars') && a.includes('1 ta imtihon') && a.includes('1 ta uy vazifasi'))`));
const st = await ev(`({ s: JSON.parse(localStorage.getItem('pso.schedule')).state.lessons, t: JSON.parse(localStorage.getItem('pso.study')).state.tasks })`);
await check('Jadval Hero’dan almashtirildi', st.s.length === 3 && st.s.some((l) => l.subject === 'Sanoat iqtisodiyoti' && l.teacher === 'Siddiqova Farangizxon'));
await check('Imtihon va vazifa ilovaga qo‘shildi', st.t.some((t) => t.kind === 'imtihon' && t.externalId === 'hero:imtihon:77') && st.t.some((t) => t.externalId === 'hero:vazifa:501'));
await check('Tahlil: yaqin imtihon va vazifa tavsiyasi', ev(`document.body.innerText.includes('2 kundan keyin') && document.body.innerText.includes('Regressiya tahlili')`));
await b.shot('hero-ulangan');

console.log('\n== Baholar va davomat');
await check('Hero ekrani: fanlar bo‘yicha ballar va davomat', ev(`['Baholar va davomat','joriy: 78, 84','oraliq: 70','5/30 qoldirilgan','yana 1 ta mumkin','ruxsat yo‘q'].every(t => document.body.innerText.includes(t))`));
await check('Tahlil: ruxsat yo‘q va qoldirish chegarasi ogohlantirishi', ev(`document.body.innerText.includes('Imtihonga ruxsat yo‘q: Xorijiy til') && document.body.innerText.includes('Yana faqat 1 ta qoldirish mumkin')`));
await b.shot('hero-baholar');
const ac = await ev(`JSON.parse(localStorage.getItem('pso.akademik')).state`);
await check('Akademik bo‘limga tushdi: Hero semestri faol, 4 baho, 3 davomat', ac.activeSemesterId === 'hero:12' && ac.grades.filter((g) => g.id.startsWith('hero:')).length === 4 && ac.attendance.filter((a) => a.id.startsWith('hero:')).length === 3);
await go('/oquv-markazi/akademik', 4500);
await check('Akademik ekranida Hero baholari ko‘rinadi', ev(`document.body.innerText.includes('Statistika') && document.body.innerText.includes('Xorijiy til')`));
await b.shot('hero-akademik');

console.log('\n== Kurslar va materiallar');
await go('/universitet/kurslar', 4500);
await check('Kurslar ro‘yxati: kod, kredit, o‘qituvchi', ev(`['Statistika','STAT-201','6 kredit','Yusupov Abbos'].every(t => document.body.innerText.includes(t))`));
await check('Kredit Akademik bo‘limga yozildi (GPA uchun)', ev(`JSON.parse(localStorage.getItem('pso.akademik')).state.credits['Statistika'] === 6`));
await clickText('Statistika');
for (let i = 0; i < 12 && !(await has('Mavzular')); i++) await sleep(500);
await check('Fan sahifasi: tavsif, sillabus, mavzular', ev(`['Statistik usullar','Sillabus.docx','Kirish: statistika predmeti','1-hafta'].every(t => document.body.innerText.includes(t))`));
await clickText('Kirish: statistika predmeti');
await sleep(600);
await check('Mavzu ochildi: tavsif, fayl, havola, adabiyot', ev(`['bosh to‘plam','Ma’ruza 1.pdf','Video dars','Statistika asoslari'].every(t => document.body.innerText.includes(t))`));
await b.shot('hero-kurs');
await clickText('Mavzuni AI O‘quv markaziga');
for (let i = 0; i < 12 && !(await ev(`location.pathname.endsWith('/oquv-markazi/hujjat')`)); i++) await sleep(500);
await check('Mavzu O‘quv markaziga qo‘shildi va hujjat ochildi', ev(`location.pathname.endsWith('/oquv-markazi/hujjat') && document.body.innerText.includes('Kirish: statistika predmeti')`));
await go('/universitet/kurs?id=41', 4500);
await ev(`(() => { const el=[...document.querySelectorAll('[aria-label]')].find(e=>e.getAttribute('aria-label')==='Sillabus.docx: AI O‘quv markaziga qo‘shish'); el.click(); return true; })()`);
for (let i = 0; i < 16 && !(await ev(`location.pathname.endsWith('/oquv-markazi/hujjat')`)); i++) await sleep(500);
const docs = await ev(`JSON.parse(localStorage.getItem('pso.oquv-hujjatlar')).state.docs`);
await check('DOCX Hero’dan yuklandi, matni ajratildi (Mini App’da ham)', docs.some((d) => d.title === 'Sillabus' && d.status === 'tayyor' && d.charCount > 100 && d.tags.includes('hero')));
await go('/universitet/kurs?id=41', 4500);
await clickText('Kirish: statistika predmeti'); // mavzuni ochamiz
await sleep(600);
await ev(`(() => { const el=[...document.querySelectorAll('[aria-label]')].find(e=>e.getAttribute('aria-label')==='Ma’ruza 1.pdf: AI O‘quv markaziga qo‘shish'); el.click(); return true; })()`);
await sleep(1200);
await check('PDF Mini App’da — tushunarli xabar (telefon ilovasida)', ev(`window.__alerts.some(a => a.includes('faqat telefondagi ilovada'))`));

console.log('\n== Profil Hero’dan');
await go('/profil', 4000);
await check('Profil: to‘liq ism, guruh, kurs, fakultet', ev(`['Karimov Aziz Botir o‘g‘li','MM-22-01 guruh','2-kurs','Iqtisodiyot fakulteti'].every(t => document.body.innerText.includes(t))`));
await check('Profil: universitet ma’lumotlari (ID, mutaxassislik, email)', ev(`['220145','Moliya','talaba@kokanduni.uz'].every(t => document.body.innerText.includes(t))`));
await b.shot('hero-profil');
await go('/', 4000);
await check('Bosh sahifa: «…, Aziz» deb salomlashadi', has('Aziz'));

console.log('\n== Boshqa bo‘limlarda ishlatiladi');
await go('/', 5000);
await check('Bosh sahifa: eng yaqin imtihon Hero’dan', has('Statistika'));

console.log('\n== Qayta kirish: login/parol o‘zi to‘ldiriladi');
await go('/universitet/hero', 4000);
await clickText('Hero’dan uzish');
await sleep(1000);
await check('Uzildi — kirish formasi', has('Hero’ga kirish'));
// Uzishda parol o'chadi (login maydonda qoladi); qayta ulanib, keyin ilovani qayta ochamiz
await check('Uzilgandan keyin parol o‘chirildi', ev(`document.querySelector('input[type="password"]').value === '' && !localStorage.getItem('pso.hero.cred')`));
await type(`document.querySelector('input[type="password"]')`, 'sir123');
await clickText('Ulanish');
for (let i = 0; i < 20 && !(await has('Ulangan: Karimov')); i++) await sleep(500);
await ev(`(() => { const s=JSON.parse(localStorage.getItem('pso.hero')); s.state.connected=false; localStorage.setItem('pso.hero', JSON.stringify(s)); return true; })()`);
await go('/universitet/hero', 4000);
await check('Login va parol formaga o‘zi to‘ldirildi', ev(`document.querySelector('input[autocomplete="username"]').value === 'talaba' && document.querySelector('input[type="password"]').value === 'sir123'`));

b.done();
