// Har bir shablon: sarlavha, /start xabari, tugmalar va noma'lum xabarga javob.
// Tugma bosilganda "reply" matni yuboriladi.
module.exports = {
  welcome: {
    title: 'Salomlashuv boti',
    greeting: 'Assalomu alaykum! Xush kelibsiz. Quyidagi tugmalardan birini tanlang.',
    buttons: [
      { text: 'Biz haqimizda', reply: 'Biz haqimizda ma’lumotni shu yerga yozing.' },
      { text: 'Aloqa', reply: 'Biz bilan bog‘lanish uchun telefon raqamingiz yoki manzilingizni yozing.' },
    ],
    fallback: 'Kechirasiz, tushunmadim. Iltimos, tugmalardan foydalaning.',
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
  },

  order: {
    title: 'Buyurtma qabul qilish boti',
    greeting: 'Mahsulotni tanlang:',
    buttons: [
      { text: 'Mahsulot A', reply: 'Mahsulot A tanlandi. Ismingiz va telefon raqamingizni yuboring.' },
      { text: 'Mahsulot B', reply: 'Mahsulot B tanlandi. Ismingiz va telefon raqamingizni yuboring.' },
    ],
    fallback: 'Buyurtma berish uchun tugmadan mahsulotni tanlang.',
  },

  contact: {
    title: 'Aloqa boti',
    greeting: 'Savolingiz yoki xabaringizni yozing, tez orada javob beramiz.',
    buttons: [],
    fallback: 'Xabaringiz qabul qilindi. Rahmat!',
  },
};
