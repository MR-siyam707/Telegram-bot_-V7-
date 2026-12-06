const fs = require('fs');
const path = require('path');
const dbPath = path.join(__dirname, 'database.json');

function loadInitialData() {
  try {
    if (!fs.existsSync(dbPath)) {
      fs.writeFileSync(dbPath, JSON.stringify({ users: {}, groups: {} }, null, 2));
    }
    const parsed = JSON.parse(fs.readFileSync(dbPath, 'utf8'));
    return parsed && typeof parsed === 'object' ? parsed : { users: {}, groups: {} };
  } catch (error) {
    console.error('[DATABASE READ ERROR]:', error.message);
    return { users: {}, groups: {} };
  }
}

let databaseCache = loadInitialData();
let saveTimer = null;
let writeChain = Promise.resolve();

function scheduleSave() {
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    saveTimer = null;
    writeChain = writeChain.then(async () => {
      const tempPath = dbPath + '.tmp';
      const snapshot = JSON.stringify(databaseCache, null, 2);
      await fs.promises.writeFile(tempPath, snapshot, 'utf8');
      await fs.promises.rename(tempPath, dbPath);
    }).catch(error => {
      console.error('[DATABASE SAVE ERROR]:', error.message);
    });
  }, 500);
  if (typeof saveTimer.unref === 'function') saveTimer.unref();
}

module.exports = {
  // Return the shared in-memory object; callers can update it and call saveData.
  getData: () => databaseCache,
  saveData: (data) => {
    if (data && typeof data === 'object') databaseCache = data;
    scheduleSave();
    return true;
  }
};
