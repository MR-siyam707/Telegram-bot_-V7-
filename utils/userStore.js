const fs = require('fs');
const path = require('path');

const dataDir = path.join(__dirname, '..', 'data');
const dataFile = path.join(dataDir, 'users.json');
const commandTracker = new Map();

function loadInitialData() {
    try {
        if (!fs.existsSync(dataFile)) return {};
        const data = JSON.parse(fs.readFileSync(dataFile, 'utf8'));
        return data && typeof data === 'object' && !Array.isArray(data) ? data : {};
    } catch (error) {
        console.error('[USER DATA READ ERROR]', error.message);
        return {};
    }
}

// Keep user data in memory: never reread/rewrite the whole JSON file per message.
let userCache = loadInitialData();
let saveTimer = null;
let writeChain = Promise.resolve();

function scheduleSave() {
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
        saveTimer = null;
        writeChain = writeChain.then(async () => {
            await fs.promises.mkdir(dataDir, { recursive: true });
            const tempFile = dataFile + '.tmp';
            const snapshot = JSON.stringify(userCache, null, 2);
            await fs.promises.writeFile(tempFile, snapshot, 'utf8');
            await fs.promises.rename(tempFile, dataFile);
        }).catch(error => {
            console.error('[USER DATA SAVE ERROR]', error.message);
        });
    }, 500);
    if (typeof saveTimer.unref === 'function') saveTimer.unref();
}

function get(userID) {
    return userCache[String(userID)] || null;
}

function set(userID, updates) {
    const id = String(userID);
    const previous = userCache[id] || { userID: id };
    userCache[id] = {
        ...previous,
        ...updates,
        userID: id,
        banned: updates.banned
            ? { ...(previous.banned || {}), ...updates.banned }
            : previous.banned
    };
    scheduleSave();
    return userCache[id];
}

function trackUser(user) {
    if (!user || user.id === undefined || user.id === null) return;
    const id = String(user.id);
    const name = [user.first_name, user.last_name].filter(Boolean).join(' ')
        || user.username
        || 'Unknown';
    const previous = userCache[id] || { userID: id };
    const nextUsername = user.username || previous.username || null;

    if (previous.name === name && previous.username === nextUsername) return;

    userCache[id] = {
        ...previous,
        userID: id,
        name,
        username: nextUsername
    };
    scheduleSave();
}

function getAll() {
    return Object.values(userCache);
}

function incrementCommandCount(userID) {
    const id = String(userID);
    const count = (commandTracker.get(id) || 0) + 1;
    commandTracker.set(id, count);
    return count;
}

function resetCommandCount(userID) {
    commandTracker.delete(String(userID));
}

module.exports = {
    get,
    set,
    getAll,
    trackUser,
    incrementCommandCount,
    resetCommandCount
};
