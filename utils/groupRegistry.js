const fs = require('fs');
const path = require('path');

const dataDir = path.join(__dirname, '..', 'data');
const registryFile = path.join(dataDir, 'known-groups.json');

function readRegistry() {
    try {
        const data = JSON.parse(fs.readFileSync(registryFile, 'utf8'));
        return data && typeof data === 'object' && !Array.isArray(data) ? data : {};
    } catch (_) {
        return {};
    }
}

function writeRegistry(data) {
    fs.mkdirSync(dataDir, { recursive: true });
    const tempFile = registryFile + '.tmp';
    fs.writeFileSync(tempFile, JSON.stringify(data, null, 2), 'utf8');
    fs.renameSync(tempFile, registryFile);
}

function remember(chat) {
    if (!chat || !['group', 'supergroup'].includes(chat.type) || chat.id === undefined) return;
    const data = readRegistry();
    const id = String(chat.id);
    const previous = data[id] || {};
    const next = {
        id,
        title: chat.title || chat.username || previous.title || 'Unknown Group',
        type: chat.type,
        firstSeen: previous.firstSeen || new Date().toISOString()
    };
    if (JSON.stringify(previous) !== JSON.stringify(next)) {
        data[id] = next;
        writeRegistry(data);
    }
}

function forget(chatId) {
    const id = String(chatId);
    const data = readRegistry();
    let changed = false;
    if (Object.prototype.hasOwnProperty.call(data, id)) {
        delete data[id];
        writeRegistry(data);
        changed = true;
    }
    // Remove the legacy tracker entry too, so a successfully left group is not re-added.
    try {
        const legacyFile = path.join(dataDir, 'sall-messages.json');
        const legacy = JSON.parse(fs.readFileSync(legacyFile, 'utf8'));
        if (legacy && typeof legacy === 'object' && Object.prototype.hasOwnProperty.call(legacy, id)) {
            delete legacy[id];
            const tempFile = legacyFile + '.tmp';
            fs.writeFileSync(tempFile, JSON.stringify(legacy), 'utf8');
            fs.renameSync(tempFile, legacyFile);
            changed = true;
        }
    } catch (_) {}
    return changed;
}

function list() {
    const data = readRegistry();
    // Older deployments already tracked recently observed group IDs here.
    try {
        const legacyFile = path.join(dataDir, 'sall-messages.json');
        const legacy = JSON.parse(fs.readFileSync(legacyFile, 'utf8'));
        if (legacy && typeof legacy === 'object' && !Array.isArray(legacy)) {
            for (const id of Object.keys(legacy)) {
                if (!data[id]) data[id] = {
                    id,
                    title: 'Previously observed group',
                    type: 'supergroup',
                    firstSeen: null
                };
            }
        }
    } catch (_) {}
    return Object.values(data).filter(item => item && item.id !== undefined);
}

module.exports = { remember, forget, list };
