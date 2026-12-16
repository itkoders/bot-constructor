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
  for (const rec of db.bots) child.launchChild(rec);

  const bot = new Telegraf(masterToken);
  // Foydalanuvchi bosqichi: user id -> { step, name, token, username }
  const sessions = new Map();

  const mainMenu = Markup.keyboard([['➕ Yangi bot yasash'], ['🤖 Mening botlarim']]).resize();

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
    const mine = db.bots.filter((b) => b.owner === ctx.from.id);
    const text = mine.length
      ? mine.map((b, i) => `${i + 1}. ${b.name} — ${templates[b.template].title} (@${b.username})`).join('\n')
      : 'Hali botlaringiz yo‘q.';
    return ctx.reply(text, mainMenu);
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
      createdAt: new Date().toISOString(),
    };

    db.bots.push(rec);
    await storage.save(db);
    child.launchChild(rec);
    sessions.delete(ctx.from.id);

    await ctx.answerCbQuery('Tayyor!');
    await ctx.reply(`✅ Bot yaratildi: @${rec.username}`, mainMenu);
  });

  const stop = (reason) => {
    child.stopAll(reason);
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
