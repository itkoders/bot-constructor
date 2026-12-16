const { Telegraf, Markup } = require('telegraf');
const templates = require('./templates');

// Ishlayotgan bot nusxalari: bot id -> Telegraf instance
const running = new Map();

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function isBlocked(err) {
  return Boolean(err && (err.code === 403 || (err.response && err.response.error_code === 403)));
}

function statsText(rec) {
  const ratings = rec.surveys.map((s) => Number(s.rating)).filter((n) => !Number.isNaN(n));
  const avg = ratings.length
    ? (ratings.reduce((a, b) => a + b, 0) / ratings.length).toFixed(2)
    : '—';
  return [
    '📊 Statistika',
    `Obunachilar: ${rec.subscribers.length}`,
    `/start bosilgan: ${rec.stats.starts}`,
    `Xabarlar: ${rec.stats.messages}`,
    `Ro‘yxatdan o‘tganlar: ${rec.leads.length}`,
    `So‘rovnomalar: ${rec.surveys.length} (o‘rtacha baho: ${avg})`,
  ].join('\n');
}

// Shablon asosida yangi Telegram bot yaratadi (hali ishga tushirmaydi).
// rec — saqlangan yozuv (bot egasi, token, shablon, statistika).
// hooks.changed() — o‘zgarish bo‘lganda chaqiriladi (saqlash uchun).
function buildChild(rec, hooks) {
  const t = templates[rec.template];
  const flows = t.flows || {};
  const bot = new Telegraf(rec.token);
  // Har bir chat uchun joriy jarayon holati (ro‘yxatdan o‘tish, baholash)
  const state = new Map();

  const isOwner = (ctx) => ctx.from && ctx.from.id === rec.owner;
  const mainKb = () =>
    t.buttons.length ? Markup.keyboard(t.buttons.map((b) => [b.text])).resize() : Markup.removeKeyboard();
  const notOwner = (ctx) => ctx.reply(t.fallback, mainKb());

  // Har bir xabarda: obunachini qayd etamiz va xabarlar sonini sanaymiz.
  bot.use((ctx, next) => {
    if (ctx.chat && ctx.chat.type === 'private' && !rec.subscribers.includes(ctx.chat.id)) {
      rec.subscribers.push(ctx.chat.id);
      hooks.changed();
    }
    if (ctx.message) {
      rec.stats.messages += 1;
      hooks.changed();
    }
    return next();
  });

  bot.start((ctx) => {
    rec.stats.starts += 1;
    state.delete(ctx.chat.id);
    hooks.changed();
    const extra = isOwner(ctx)
      ? '\n\nEgasi buyruqlari: /stats, /broadcast <matn>, /leads'
      : '';
    return ctx.reply(t.greeting + extra, mainKb());
  });

  bot.command('cancel', (ctx) => {
    state.delete(ctx.chat.id);
    return ctx.reply('Bekor qilindi.', mainKb());
  });

  bot.command('stats', (ctx) => (isOwner(ctx) ? ctx.reply(statsText(rec)) : notOwner(ctx)));

  bot.command('leads', (ctx) => {
    if (!isOwner(ctx)) return notOwner(ctx);
    const items = rec.leads.slice(-20);
    if (!items.length) return ctx.reply('Hali ro‘yxatdan o‘tganlar yo‘q.');
    const lines = items.map((l, i) => `${i + 1}. ${l.name} — ${l.phone || '-'}`);
    return ctx.reply(`Oxirgi ${items.length} ta yozuv:\n${lines.join('\n')}`);
  });

  bot.command('broadcast', async (ctx) => {
    if (!isOwner(ctx)) return notOwner(ctx);
    const text = ctx.message.text.replace(/^\/broadcast(@\w+)?/, '').trim();
    if (!text) return ctx.reply('Foydalanish: /broadcast xabar matni');

    let ok = 0;
    let failed = 0;
    for (const chatId of [...rec.subscribers]) {
      try {
        await bot.telegram.sendMessage(chatId, text);
        ok += 1;
      } catch (err) {
        failed += 1;
        // Botni bloklagan foydalanuvchilarni ro‘yxatdan olib tashlaymiz
        if (isBlocked(err)) rec.subscribers = rec.subscribers.filter((id) => id !== chatId);
      }
      await sleep(40); // Telegram limitidan oshmaslik uchun
    }
    hooks.changed();
    return ctx.reply(`Yuborildi: ${ok}, xato: ${failed}`);
  });

  // Oddiy matnlar: jarayon ichida bo‘lsa javob sifatida, aks holda tugmalar bo‘yicha.
  bot.on('text', (ctx) => {
    const chatId = ctx.chat.id;
    const text = ctx.message.text.trim();
    const s = state.get(chatId);
    if (s) return answerStep(ctx, s, text);

    const btn = t.buttons.find((b) => b.text === text);
    if (btn) {
      if (btn.flow) return startFlow(ctx, btn.flow);
      return ctx.reply(btn.reply, mainKb());
    }
    return ctx.reply(t.fallback, mainKb());
  });

  function startFlow(ctx, key) {
    if (!flows[key]) return ctx.reply(t.fallback, mainKb());
    state.set(ctx.chat.id, { flow: key, step: 0, data: {} });
    return askStep(ctx, flows[key], 0);
  }

  function askStep(ctx, flow, i) {
    const st = flow.steps[i];
    const kb = st.options
      ? Markup.keyboard(st.options.map((o) => [o])).resize()
      : Markup.removeKeyboard();
    return ctx.reply(`${st.ask}\n\n/cancel — bekor qilish`, kb);
  }

  function answerStep(ctx, s, text) {
    const flow = flows[s.flow];
    const st = flow.steps[s.step];
    if (st.options && !st.options.includes(text)) {
      return ctx.reply('Iltimos, variantlardan birini tanlang.');
    }
    s.data[st.key] = text;
    s.step += 1;
    if (s.step < flow.steps.length) return askStep(ctx, flow, s.step);

    state.delete(ctx.chat.id);
    rec[flow.store].push({ ...s.data, chatId: ctx.chat.id, at: new Date().toISOString() });
    hooks.changed();
    return ctx.reply(flow.thanks, mainKb());
  }

  return bot;
}

// Saqlangan yozuv asosida botni polling rejimida ishga tushiradi.
function launchChild(rec, hooks) {
  if (!rec.active || running.has(rec.id)) return;

  const bot = buildChild(rec, hooks);
  running.set(rec.id, bot);

  bot.launch({ dropPendingUpdates: true }).catch((err) => {
    console.error(`[@${rec.username}] ishga tushmadi: ${err.message}`);
    running.delete(rec.id);
  });

  console.log(`Bot ishga tushdi: @${rec.username} (${templates[rec.template].title})`);
}

function stopChild(id) {
  const bot = running.get(id);
  running.delete(id);
  if (!bot) return;
  try {
    bot.stop('STOP');
  } catch {
    // bot hali ishga tushmagan bo'lsa, e'tiborsiz qoldiramiz
  }
}

function stopAll(reason) {
  for (const id of [...running.keys()]) {
    const bot = running.get(id);
    running.delete(id);
    try {
      bot.stop(reason);
    } catch {
      // e'tiborsiz
    }
  }
}

module.exports = { launchChild, stopChild, stopAll, statsText };
