const fs = require('fs');
const path = require('path');

const dataDir = path.join(__dirname, '..', 'data');
const dataFile = path.join(dataDir, 'users.json');
const commandTracker = new Map();

function readAll() {
    try {
        if (!fs.existsSync(dataFile)) return {};
        const data = JSON.parse(fs.readFileSync(dataFile, 'utf8'));
        return data && typeof data === 'object' ? data : {};
    } catch (error) {
        console.error('[USER DATA READ ERROR]', error.message);
        return {};
    }
}

function writeAll(data) {
    fs.mkdirSync(dataDir, { recursive: true });
    const tempFile = dataFile + '.tmp';
    fs.writeFileSync(tempFile, JSON.stringify(data, null, 2), 'utf8');
    fs.renameSync(tempFile, dataFile);
}

function get(userID) {
    return readAll()[String(userID)] || null;
}

function set(userID, updates) {
    const id = String(userID);
    const all = readAll();
    const previous = all[id] || { userID: id };
    all[id] = {
        ...previous,
        ...updates,
        userID: id,
        banned: updates.banned
            ? { ...(previous.banned || {}), ...updates.banned }
            : previous.banned
    };
    writeAll(all);
    return all[id];
}

function trackUser(user) {
    if (!user || user.id === undefined || user.id === null) return;
    const id = String(user.id);
    const name = [user.first_name, user.last_name].filter(Boolean).join(' ')
        || user.username
        || 'Unknown';
    const all = readAll();
    const previous = all[id] || { userID: id };
    all[id] = {
        ...previous,
        userID: id,
        name,
        username: user.username || previous.username || null
    };
    writeAll(all);
}

function getAll() {
    return Object.values(readAll());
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
