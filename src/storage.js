const fs = require('fs/promises');
const path = require('path');

const FILE = path.join(__dirname, '..', 'data.json');

// Eski yozuvlarda yo‘q maydonlarni to‘ldiramiz.
function normalize(bot) {
  return {
    active: true,
    subscribers: [],
    stats: { starts: 0, messages: 0 },
    leads: [],
    surveys: [],
    ...bot,
  };
}

async function load() {
  try {
    const data = JSON.parse(await fs.readFile(FILE, 'utf8'));
    return { bots: Array.isArray(data.bots) ? data.bots.map(normalize) : [] };
  } catch {
    return { bots: [] };
  }
}

// Yozuvlarni ketma-ket bajaramiz, shunda ikki yozish bir-biriga aralashmaydi.
let chain = Promise.resolve();

function write(db) {
  const tmp = `${FILE}.tmp`;
  chain = chain
    .then(async () => {
      await fs.writeFile(tmp, JSON.stringify(db, null, 2), 'utf8');
      await fs.rename(tmp, FILE);
    })
    .catch((err) => console.error('Saqlashda xato:', err.message));
  return chain;
}

// Darhol saqlash (muhim o‘zgarishlar uchun: bot yaratish, o‘chirish).
function save(db) {
  return write(db);
}

// Tez-tez o‘zgaradigan hisoblagichlar uchun: 1 soniyada bir marta saqlaydi.
let timer = null;
function saveSoon(db) {
  clearTimeout(timer);
  timer = setTimeout(() => write(db), 1000);
}

module.exports = { load, save, saveSoon };
