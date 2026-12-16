const { Telegraf, Markup } = require('telegraf');
const storage = require('./storage');
const child = require('./child');
const templates = require('./templates');

const TOKEN_RE = /^\d{6,}:[A-Za-z0-9_-]{30,}$/;

// Telegram getMe orqali tokenning haqiqiy ekanini tekshiramiz.
async function getMe(token) {
  const res = await fetch(`https://api.telegram.org/bot${token}/getMe`);
  const data = await res.json();
  if (!data.ok) throw new Error(data.description || 'getMe xatosi');
  return data.result;
}

async function main() {
  const masterToken = process.env.MASTER_BOT_TOKEN;
  if (!masterToken) {
    console.error('MASTER_BOT_TOKEN .env faylida ko‘rsatilmagan.');
    process.exit(1);
  }

  const db = await storage.load();
  const hooks = { changed: () => storage.saveSoon(db) };
  for (const rec of db.bots) child.launchChild(rec, hooks);

  const bot = new Telegraf(masterToken);
  // Foydalanuvchi bosqichi: user id -> { step, name, token, username }
  const sessions = new Map();

  const mainMenu = Markup.keyboard([['➕ Yangi bot yasash'], ['🤖 Mening botlarim']]).resize();
  const ownedBots = (userId) => db.bots.filter((b) => b.owner === userId);
  const findOwned = (ctx, id) => db.bots.find((b) => b.id === id && b.owner === ctx.from.id);

  // Foydalanuvchining botlari ro‘yxati, har bir bot uchun tugmalar bilan.
  function botListView(userId) {
    const mine = ownedBots(userId);
    if (!mine.length) return { text: 'Hali botlaringiz yo‘q.', kb: null };
    const text = mine
      .map((b, i) => `${i + 1}. ${b.name} — ${templates[b.template].title} (@${b.username}) ${b.active ? '🟢' : '⏸'}`)
      .join('\n');
    const rows = mine.map((b) => [
      Markup.button.callback('📊', `st:${b.id}`),
      Markup.button.callback(b.active ? '⏸ To‘xtatish' : '▶️ Yoqish', `tg:${b.id}`),
      Markup.button.callback('🗑', `dl:${b.id}`),
    ]);
    return { text, kb: Markup.inlineKeyboard(rows) };
  }

  bot.start((ctx) => {
    sessions.delete(ctx.from.id);
    return ctx.reply('Assalomu alaykum! Bot konstruktoriga xush kelibsiz.', mainMenu);
  });

  bot.command('cancel', (ctx) => {
    sessions.delete(ctx.from.id);
    return ctx.reply('Bekor qilindi.', mainMenu);
  });

  bot.hears('➕ Yangi bot yasash', (ctx) => {
    sessions.set(ctx.from.id, { step: 'name' });
    return ctx.reply('Botingiz nomini kiriting (2–40 belgi):', Markup.removeKeyboard());
  });

  bot.hears('🤖 Mening botlarim', (ctx) => {
    const view = botListView(ctx.from.id);
    return view.kb ? ctx.reply(view.text, view.kb) : ctx.reply(view.text, mainMenu);
  });

  bot.on('text', async (ctx) => {
    const s = sessions.get(ctx.from.id);
    if (!s) return ctx.reply('Menyudan tanlang.', mainMenu);

    const text = ctx.message.text.trim();

    if (s.step === 'name') {
      if (text.length < 2 || text.length > 40) {
        return ctx.reply('Nom 2–40 belgidan iborat bo‘lishi kerak.');
      }
      s.name = text;
      s.step = 'token';
      return ctx.reply('Endi @BotFather dan olgan tokenni yuboring:');
    }

    if (s.step === 'token') {
      if (!TOKEN_RE.test(text)) {
        return ctx.reply('Token formati noto‘g‘ri. Qayta yuboring.');
      }
      if (db.bots.some((b) => b.token === text)) {
        return ctx.reply('Bu token allaqachon ulangan.');
      }
      let me;
      try {
        me = await getMe(text);
      } catch {
        return ctx.reply('Telegram bu tokenni qabul qilmadi. Tekshirib qayta yuboring.');
      }
      s.token = text;
      s.username = me.username;
      s.step = 'template';
      const buttons = Object.entries(templates).map(([key, t]) => [
        Markup.button.callback(t.title, `tpl:${key}`),
      ]);
      return ctx.reply('Shablonni tanlang:', Markup.inlineKeyboard(buttons));
    }

    return ctx.reply('Iltimos, yuqoridagi tugmalardan birini tanlang yoki /cancel yozing.');
  });

  bot.action(/^tpl:(\w+)$/, async (ctx) => {
    const s = sessions.get(ctx.from.id);
    const key = ctx.match[1];

    if (!s || s.step !== 'template' || !templates[key]) {
      return ctx.answerCbQuery('Avval “Yangi bot yasash” ni bosing.');
    }

    const rec = {
      id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
      owner: ctx.from.id,
      name: s.name,
      token: s.token,
      username: s.username,
      template: key,
      active: true,
      subscribers: [],
      stats: { starts: 0, messages: 0 },
      leads: [],
      surveys: [],
      createdAt: new Date().toISOString(),
    };

    db.bots.push(rec);
    await storage.save(db);
    child.launchChild(rec, hooks);
    sessions.delete(ctx.from.id);

    await ctx.answerCbQuery('Tayyor!');
    await ctx.reply(`✅ Bot yaratildi: @${rec.username}`, mainMenu);
  });

  bot.action(/^st:(\w+)$/, async (ctx) => {
    const rec = findOwned(ctx, ctx.match[1]);
    if (!rec) return ctx.answerCbQuery('Bot topilmadi.');
    await ctx.answerCbQuery();
    return ctx.reply(child.statsText(rec));
  });

  bot.action(/^tg:(\w+)$/, async (ctx) => {
    const rec = findOwned(ctx, ctx.match[1]);
    if (!rec) return ctx.answerCbQuery('Bot topilmadi.');
    rec.active = !rec.active;
    if (rec.active) child.launchChild(rec, hooks);
    else child.stopChild(rec.id);
    await storage.save(db);
    await ctx.answerCbQuery(rec.active ? 'Yoqildi' : 'To‘xtatildi');
    const view = botListView(ctx.from.id);
    return ctx.reply(view.text, view.kb);
  });

  bot.action(/^dl:(\w+)$/, async (ctx) => {
    const rec = findOwned(ctx, ctx.match[1]);
    if (!rec) return ctx.answerCbQuery('Bot topilmadi.');
    await ctx.answerCbQuery();
    return ctx.reply(
      `“${rec.name}” (@${rec.username}) botini o‘chirasizmi? Barcha ma’lumotlari o‘chadi.`,
      Markup.inlineKeyboard([
        [Markup.button.callback('✅ Ha, o‘chir', `dy:${rec.id}`), Markup.button.callback('❌ Yo‘q', 'no')],
      ])
    );
  });

  bot.action(/^dy:(\w+)$/, async (ctx) => {
    const rec = findOwned(ctx, ctx.match[1]);
    if (!rec) return ctx.answerCbQuery('Bot topilmadi.');
    child.stopChild(rec.id);
    db.bots = db.bots.filter((b) => b.id !== rec.id);
    await storage.save(db);
    await ctx.answerCbQuery('O‘chirildi');
    return ctx.reply(`🗑 @${rec.username} o‘chirildi.`, mainMenu);
  });

  bot.action('no', (ctx) => ctx.answerCbQuery('Bekor qilindi'));

  const stop = async (reason) => {
    child.stopAll(reason);
    await storage.save(db);
    bot.stop(reason);
  };
  process.once('SIGINT', () => stop('SIGINT'));
  process.once('SIGTERM', () => stop('SIGTERM'));

  console.log('Konstruktor ishga tushdi.');
  await bot.launch({ dropPendingUpdates: true });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
