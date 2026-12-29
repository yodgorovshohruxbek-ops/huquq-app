// "Moddani tiklash" o'yini uchun qonun moddalari.
//
// text: modda matni. Yashirilishi kerak bo'lgan so'zlar [[...]] ichida yoziladi.
// blanks: har bir yashirin so'z uchun chalg'ituvchi (noto'g'ri) variantlar.
// verified: matn rasmiy manbaga (lex.uz, amaldagi tahrir) solishtirilganmi.
//
// DIQQAT: quyidagi matn namunaviy va soddalashtirilgan. Ilovaga chiqarishdan
// oldin har bir modda matnini lex.uz dagi amaldagi redaksiya bilan tekshiring
// va verified: true qiling.

export const MODDALAR = [
  {
    id: 'modda-104-namuna',
    number: 104,
    title: "Odam o'ldirish",
    text: "Odam o'ldirish, ya'ni boshqa shaxsning hayotini ongli ravishda [[qasddan]] olish [[jinoyat]] hisoblanadi.",
    blanks: {
      qasddan: ['tasodifan', 'ehtiyotsizlik orqali', 'befarq holda'],
      jinoyat: ['huquqbuzarlik', 'intizomiy tartibsizlik', "ma'muriy huquqbuzarlik"],
    },
    explanation:
      "Namunaviy izoh: odam hayotini qasddan olish jinoyat hisoblanadi. Rasmiy izoh va matn lex.uz bilan tekshirilishi kerak.",
    verified: false,
  },
]
