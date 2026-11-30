// O'ZBEKCHA MATNNI QIDIRUV UCHUN "BUKLASH" (fold).
//
// Foydalanuvchi bir so'zni turlicha yozadi:
//   • o‘zbek / o'zbek / oʻzbek / ozbek   — apostrof shakllari yoki umuman yo'q
//   • Тошкент / Toshkent                 — kirill yoki lotin
//   • xona / hona, xisob / hisob         — x va h almashib ketadi
// foldUz() hammasini bitta "kalit"ga keltiradi. Qidiruvda ikkala tomon (so'rov va matn)
// shu funksiyadan o'tadi, shuning uchun yuqoridagi variantlar bir-birini topadi.
// Matnning o'zi o'zgarmaydi — faqat solishtirish uchun.

const CYR: Record<string, string> = {
  а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'yo', ж: 'j', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm',
  н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'x', ц: 'ts', ч: 'ch', ш: 'sh', щ: 'sh', ъ: '',
  ы: 'i', ь: '', э: 'e', ю: 'yu', я: 'ya', ў: 'o', қ: 'q', ғ: 'g', ҳ: 'h',
};

const CYR_RE = /[а-яёўқғҳ]/g;

export function transliterate(text: string): string {
  return text.replace(CYR_RE, (ch) => CYR[ch] ?? ch);
}

export function foldUz(text: string): string {
  return transliterate(text.toLowerCase())
    .replace(/[‘’ʻʼ`´']/g, '') // o‘ → o, g‘ → g (apostrofsiz yozganlar ham topilsin)
    .replace(/(^|[^sc])h/g, '$1x') // h → x (lekin "sh", "ch" saqlanadi)
    .replace(/[^\p{L}\p{N}]+/gu, ' ') // tinish belgilari → bo'shliq
    .replace(/\s+/g, ' ')
    .trim();
}

// Hamma so'z matnda bormi (tartib muhim emas): "matematika referat" → ikkalasi ham bo'lsa
export function matchesAll(haystackFolded: string, queryFolded: string): boolean {
  if (!queryFolded) return false;
  return queryFolded.split(' ').every((w) => haystackFolded.includes(w));
}
