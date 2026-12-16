const fs = require('fs/promises');
const path = require('path');

const FILE = path.join(__dirname, '..', 'data.json');

async function load() {
  try {
    const raw = await fs.readFile(FILE, 'utf8');
    const data = JSON.parse(raw);
    return { bots: Array.isArray(data.bots) ? data.bots : [] };
  } catch {
    return { bots: [] };
  }
}

// Yozishni atomik qilish: avval vaqtinchalik faylga, keyin almashtiramiz.
async function save(db) {
  const tmp = `${FILE}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(db, null, 2), 'utf8');
  await fs.rename(tmp, FILE);
}

module.exports = { load, save };
