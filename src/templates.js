// Shablon tuzilishi:
//   title     — ro‘yxatda ko‘rinadigan nom
//   greeting  — /start xabari
//   buttons   — { text, reply } yoki { text, flow } (flow bo‘lsa, so‘rovnoma/ro‘yxat jarayoni boshlanadi)
//   fallback  — tanilmagan xabarga javob
//   flows     — { store, thanks, steps: [{ key, ask, options? }] }
//               store: javoblar saqlanadigan ro‘yxat (leads yoki surveys)
module.exports = {
  welcome: {
    title: 'Salomlashuv boti',
    greeting: 'Assalomu alaykum! Xush kelibsiz. Quyidagi tugmalardan birini tanlang.',
    buttons: [
      { text: 'Biz haqimizda', reply: 'Biz haqimizda ma’lumotni shu yerga yozing.' },
      { text: 'Aloqa', reply: 'Biz bilan bog‘lanish uchun telefon raqamingiz yoki manzilingizni yozing.' },
    ],
    fallback: 'Kechirasiz, tushunmadim. Iltimos, tugmalardan foydalaning.',
    flows: {},
  },

  faq: {
    title: 'Savol-javob boti',
    greeting: 'Savolingizni tanlang:',
    buttons: [
      { text: 'Ish vaqti', reply: 'Ish vaqti: du–shan, 09:00 – 18:00.' },
      { text: 'Yetkazib berish', reply: 'Yetkazib berish 1–3 kun ichida amalga oshiriladi.' },
      { text: 'To‘lov usullari', reply: 'Naqd pul va bank kartasi orqali to‘lov qabul qilinadi.' },
    ],
    fallback: 'Bu savolga javob topilmadi. Ro‘yxatdagi savollardan birini tanlang.',
    flows: {},
  },

  order: {
    title: 'Buyurtma qabul qilish boti',
    greeting: 'Mahsulotni tanlang:',
    buttons: [
      { text: 'Mahsulot A', reply: 'Mahsulot A tanlandi. Ismingiz va telefon raqamingizni yuboring.' },
      { text: 'Mahsulot B', reply: 'Mahsulot B tanlandi. Ismingiz va telefon raqamingizni yuboring.' },
    ],
    fallback: 'Buyurtma berish uchun tugmadan mahsulotni tanlang.',
    flows: {},
  },

  contact: {
    title: 'Aloqa boti',
    greeting: 'Savolingiz yoki xabaringizni yozing, tez orada javob beramiz.',
    buttons: [],
    fallback: 'Xabaringiz qabul qilindi. Rahmat!',
    flows: {},
  },

  restaurant: {
    title: 'Restoran menyusi boti',
    greeting: 'Xush kelibsiz! Menyudan tanlang:',
    buttons: [
      { text: 'Taomlar', reply: 'Taomlar: osh, lag‘mon, shashlik. Batafsil narxlarni so‘rang.' },
      { text: 'Yetkazib berish', reply: 'Yetkazib berish 30–60 daqiqada amalga oshiriladi.' },
      { text: 'Stol band qilish', reply: 'Stol band qilish uchun vaqt va odamlar sonini yozing.' },
    ],
    fallback: 'Iltimos, menyudan tanlang.',
    flows: {},
  },

  lead: {
    title: 'Ro‘yxatga olish boti',
    greeting: 'Ro‘yxatdan o‘tish uchun tugmani bosing.',
    buttons: [
      { text: 'Ro‘yxatdan o‘tish', flow: 'register' },
      { text: 'Ma’lumot', reply: 'Biz haqimizda batafsil ma’lumot shu yerda.' },
    ],
    fallback: 'Iltimos, tugmalardan foydalaning.',
    flows: {
      register: {
        store: 'leads',
        thanks: 'Rahmat! Ro‘yxatdan o‘tdingiz.',
        steps: [
          { key: 'name', ask: 'Ismingizni yozing:' },
          { key: 'phone', ask: 'Telefon raqamingizni yozing:' },
        ],
      },
    },
  },

  survey: {
    title: 'So‘rovnoma boti',
    greeting: 'Xizmatimizni baholang.',
    buttons: [{ text: 'Baholash', flow: 'rate' }],
    fallback: 'Iltimos, “Baholash” tugmasini bosing.',
    flows: {
      rate: {
        store: 'surveys',
        thanks: 'Fikringiz uchun rahmat!',
        steps: [
          { key: 'rating', ask: 'Bahoni tanlang (1 — yomon, 5 — a’lo):', options: ['1', '2', '3', '4', '5'] },
          { key: 'comment', ask: 'Izohingiz bormi? Bo‘lmasa “-” yozing.' },
        ],
      },
    },
  },
};
