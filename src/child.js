const { Telegraf, Markup } = require('telegraf');
const templates = require('./templates');

// Ishlayotgan bot nusxalari: bot id -> Telegraf instance
const running = new Map();

function keyboardFor(t) {
  if (!t.buttons.length) return Markup.removeKeyboard();
  return Markup.keyboard(t.buttons.map((b) => [b.text])).resize();
}

// Shablon asosida yangi Telegram bot yaratadi (hali ishga tushirmaydi).
function buildChild(token, templateKey) {
  const t = templates[templateKey];
  const bot = new Telegraf(token);

  bot.start((ctx) => ctx.reply(t.greeting, keyboardFor(t)));

  for (const b of t.buttons) {
    bot.hears(b.text, (ctx) => ctx.reply(b.reply, keyboardFor(t)));
  }

  bot.on('text', (ctx) => ctx.reply(t.fallback, keyboardFor(t)));

  return bot;
}

// Saqlangan yozuv asosida botni polling rejimida ishga tushiradi.
function launchChild(rec) {
  if (running.has(rec.id)) return;

  const bot = buildChild(rec.token, rec.template);
  running.set(rec.id, bot);

  bot.launch({ dropPendingUpdates: true }).catch((err) => {
    console.error(`[@${rec.username}] ishga tushmadi: ${err.message}`);
    running.delete(rec.id);
  });

  console.log(`Bot ishga tushdi: @${rec.username} (${templates[rec.template].title})`);
}

function stopAll(reason) {
  for (const bot of running.values()) {
    try {
      bot.stop(reason);
    } catch {
      // bot hali ishga tushmagan bo'lsa, e'tiborsiz qoldiramiz
    }
  }
  running.clear();
}

module.exports = { launchChild, stopAll };
