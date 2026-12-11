const TelegramBot = require('node-telegram-bot-api');
const fs = require('fs');
const path = require('path');
require('./utils/canvasFonts');
const config = require('./config');
const loadCommandModule = require('./utils/loadCommandModule');
const showStartupBanner = require('./utils/startupBanner');
const userStore = require('./utils/userStore');

global.activeReplies = new Map();
global.telegramPendingChats = [];

// Fatal process errors must exit so runner.js can restart a clean process.
// Continuing after an uncaught exception can leave the bot in a corrupted state.
process.on('uncaughtException', (err) => {
    console.error('[FATAL] Uncaught exception; requesting clean restart:', err);
    process.exit(1);
});

process.on('unhandledRejection', (reason) => {
    console.error('[FATAL] Unhandled rejection; requesting clean restart:', reason);
    process.exit(1);
});

const token = config.botToken;

const bot = new TelegramBot(token, { 
    polling: {
        interval: 300,
        autoStart: true,
        params: { timeout: 10, allowed_updates: ['message', 'callback_query', 'chat_join_request', 'my_chat_member', 'chat_member', 'message_reaction'] }
    }
});

// Track recent group messages so the admin cleanup command can remove messages
// the bot has actually observed. Telegram does not expose full chat history.
const sallStorePath = path.join(__dirname, 'data', 'sall-messages.json');
let sallStore = {};
try {
    fs.mkdirSync(path.dirname(sallStorePath), { recursive: true });
    sallStore = JSON.parse(fs.readFileSync(sallStorePath, 'utf8'));
    if (!sallStore || typeof sallStore !== 'object' || Array.isArray(sallStore)) sallStore = {};
} catch (error) {
    sallStore = {};
}
let sallSaveTimer = null;
let sallWriteChain = Promise.resolve();
function saveSallStore() {
    if (sallSaveTimer) clearTimeout(sallSaveTimer);
    sallSaveTimer = setTimeout(() => {
        sallSaveTimer = null;
        sallWriteChain = sallWriteChain.then(async () => {
            await fs.promises.mkdir(path.dirname(sallStorePath), { recursive: true });
            const tempPath = sallStorePath + '.tmp';
            await fs.promises.writeFile(tempPath, JSON.stringify(sallStore), 'utf8');
            await fs.promises.rename(tempPath, sallStorePath);
        }).catch(error => {
            console.error('[SALL Tracker Save Error]:', error.message);
        });
    }, 500);
    if (typeof sallSaveTimer.unref === 'function') sallSaveTimer.unref();
}
function trackSallMessage(chat, messageId, fromBot) {
    if (!chat || !['group', 'supergroup'].includes(chat.type) || !messageId) return;
    const chatId = String(chat.id);
    if (!Array.isArray(sallStore[chatId])) sallStore[chatId] = [];
    const id = Number(messageId);
    const items = sallStore[chatId];
    const now = Date.now();
    const last = items[items.length - 1];
    if (last && Number(last.message_id) === id) {
        if (fromBot) last.from_bot = true;
        last.date = now;
    } else {
        items.push({ message_id: id, from_bot: !!fromBot, date: now });
    }
    const cutoff = now - 48 * 60 * 60 * 1000;
    while (items.length && Number(items[0].date) < cutoff) items.shift();
    if (items.length > 3000) items.splice(0, items.length - 3000);
    saveSallStore();
}
global.sallTracker = {
    track: trackSallMessage,
    get: (chatId, mode) => {
        const cutoff = Date.now() - 48 * 60 * 60 * 1000;
        const items = Array.isArray(sallStore[String(chatId)]) ? sallStore[String(chatId)] : [];
        return items.filter(item => Number(item.date) >= cutoff && (mode === 'all' || item.from_bot === true))
            .map(item => ({ ...item }));
    },
    remove: (chatId, messageId) => {
        const key = String(chatId);
        sallStore[key] = (sallStore[key] || []).filter(item => Number(item.message_id) !== Number(messageId));
        if (!sallStore[key].length) delete sallStore[key];
        saveSallStore();
    },
    clear: (chatId) => {
        delete sallStore[String(chatId)];
        saveSallStore();
    }
};

// Record messages sent through the bot's Telegram send methods.
const sallSendMethods = [
    'sendMessage', 'sendPhoto', 'sendVideo', 'sendAnimation', 'sendDocument',
    'sendAudio', 'sendVoice', 'sendSticker', 'sendVideoNote', 'sendLocation',
    'sendVenue', 'sendContact', 'sendPoll', 'sendDice', 'forwardMessage', 'sendMediaGroup'
];
for (const method of sallSendMethods) {
    if (typeof bot[method] !== 'function') continue;
    const originalMethod = bot[method].bind(bot);
    bot[method] = async (...args) => {
        const result = await originalMethod(...args);
        if (Array.isArray(result)) {
            for (const sentMessage of result) {
                if (sentMessage && sentMessage.chat && sentMessage.message_id) {
                    trackSallMessage(sentMessage.chat, sentMessage.message_id, true);
                }
            }
        } else if (result && result.chat && result.message_id) {
            trackSallMessage(result.chat, result.message_id, true);
        }
        return result;
    };
}

// Capture Telegram group/channel join requests for the pending command.
bot.on('chat_join_request', (request) => {
    try {
        if (!global.telegramPendingJoinRequests) global.telegramPendingJoinRequests = new Map();
        const chatId = String(request.chat.id);
        const requests = global.telegramPendingJoinRequests.get(chatId) || [];
        const userId = String(request.from.id);
        if (!requests.some(item => String(item.from.id) === userId)) {
            requests.push(request);
            global.telegramPendingJoinRequests.set(chatId, requests);
        }
    } catch (error) {
        console.error('[Join Request Capture Error]:', error.message);
    }
});

bot.on('polling_error', (error) => {
    console.log(`[Polling Error]: ${error.message}`);
});

const commands = new Map();
const aliases = new Map();
const onChatHandlers = new Set();
const dashboardStats = {
    commandsLoaded: 0, commandsFailed: 0, eventsLoaded: 0, eventsFailed: 0,
    privateLoaded: 0, privateFailed: 0, commandRuns: 0, commandRunsFailed: 0,
    messagesSeen: 0, groupMessagesSeen: 0, failedFiles: [], commandNames: []
};
bot.commands = commands;
bot.aliases = aliases;
bot.onChatHandlers = onChatHandlers;

const commandsDir = path.join(__dirname, 'commands');
const eventsDir = path.join(__dirname, 'events');
const privateDir = path.join(__dirname, 'private');

[commandsDir, eventsDir, privateDir].forEach(dir => {
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
});

function registerCommand(command) {
    if (!command) return;
    
    const cmdName = command.name || (command.config && command.config.name);
    const hasExecution = typeof command.execute === 'function' || typeof command.onStart === 'function';

    if (cmdName && hasExecution) {
        const lowerName = cmdName.toLowerCase();
        commands.set(lowerName, command);
        if (typeof command.onChat === 'function') onChatHandlers.add(command);

        const aliasList = command.aliases || (command.config && command.config.aliases);
        if (aliasList) {
            const list = Array.isArray(aliasList) ? aliasList : [aliasList];
            list.forEach(alias => {
                if (alias) aliases.set(alias.toLowerCase(), lowerName);
            });
        }
    }
}

function loadAllModules() {
    commands.clear();
    aliases.clear();
    onChatHandlers.clear();
    dashboardStats.commandsLoaded = 0;
    dashboardStats.commandsFailed = 0;
    dashboardStats.eventsLoaded = 0;
    dashboardStats.eventsFailed = 0;
    dashboardStats.privateLoaded = 0;
    dashboardStats.privateFailed = 0;
    dashboardStats.failedFiles = [];
    dashboardStats.commandNames = [];

    const loadFromDirectory = (dirPath, label) => {
        if (!fs.existsSync(dirPath)) return;
        const files = fs.readdirSync(dirPath);
        for (const file of files) {
            if (file.endsWith('.js')) {
                const filePath = path.join(dirPath, file);
                delete require.cache[require.resolve(filePath)];
                try {
                    const moduleExport = loadCommandModule(filePath);
                    if (label !== 'events' && moduleExport && typeof moduleExport === 'object') moduleExport.__filename = file;
                    if (label === 'events') {
                        if (typeof moduleExport === 'function') moduleExport(bot);
                        dashboardStats.eventsLoaded++;
                    } else {
                        const before = commands.size;
                        registerCommand(moduleExport);
                        if (commands.size > before) {
                            dashboardStats.commandsLoaded++;
                            if (label === 'private') dashboardStats.privateLoaded++;
                            dashboardStats.commandNames.push(commands.get((moduleExport.name || (moduleExport.config && moduleExport.config.name)).toLowerCase()).name || (moduleExport.name || moduleExport.config.name));
                        } else if (label === 'private') {
                            dashboardStats.privateFailed++;
                        } else {
                            dashboardStats.commandsFailed++;
                        }
                    }
                } catch (error) {
                    if (label === 'events') dashboardStats.eventsFailed++;
                    else if (label === 'private') dashboardStats.privateFailed++;
                    else dashboardStats.commandsFailed++;
                    dashboardStats.failedFiles.push(file + ': ' + error.message);
                    console.error(`Error loading ${file}:`, error.message);
                }
            }
        }
    };

    loadFromDirectory(commandsDir, 'commands');
    loadFromDirectory(privateDir, 'private');
    loadFromDirectory(eventsDir, 'events');
}

// Restore owner-added commands from the persistent Railway volume.
const liveCommandRoot = path.join(__dirname, 'data', 'live-commands');
const liveCommandActiveDir = path.join(liveCommandRoot, 'active');
fs.mkdirSync(liveCommandActiveDir, { recursive: true });
fs.mkdirSync(path.join(liveCommandRoot, 'pending'), { recursive: true });
for (const file of fs.readdirSync(liveCommandActiveDir).filter(name => name.endsWith('.js'))) {
    const destination = path.join(commandsDir, file);
    fs.copyFileSync(path.join(liveCommandActiveDir, file), destination);
}
loadAllModules();
showStartupBanner({ config, commandCount: commands.size, aliasCount: aliases.size, loadStats: dashboardStats });

function getUserRole(userId) {
    const idStr = String(userId);
    if (
        idStr === String(config.ownerID) ||
        (config.adminIDs && config.adminIDs.map(String).includes(idStr)) ||
        (config.developerIDs && config.developerIDs.map(String).includes(idStr))
    ) return 2;
    if (config.modIDs && config.modIDs.map(String).includes(idStr)) return 1;
    return 0;
}

const jsonCache = new Map();
function getCachedJson(filePath, fallback = {}) {
    const now = Date.now();
    const cached = jsonCache.get(filePath);
    if (cached && now - cached.loadedAt < 1500) return cached.value;
    let value = fallback;
    try {
        const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
        if (parsed && typeof parsed === 'object') value = parsed;
    } catch (_) {}
    jsonCache.set(filePath, { value, loadedAt: now });
    return value;
}

function getAdminOnlySettings() {
    const settingsPath = path.join(__dirname, 'data', 'admin-only.json');
    const configured = config.adminOnly || {};
    const saved = getCachedJson(settingsPath, { enabled: false, notify: true });
    return {
        enabled: typeof configured.enabled === 'boolean' ? configured.enabled : saved.enabled === true,
        notify: typeof configured.notify === 'boolean' ? configured.notify : saved.notify !== false
    };
}

function getWhitelistSettings() {
    const settingsPath = path.join(__dirname, 'data', 'whitelist.json');
    const protectedIds = [
        String(config.ownerID),
        ...(config.adminIDs || []).map(String)
    ].filter(Boolean);
    // config.js is the source of truth for whitelist mode and IDs.
    // data/whitelist.json is retained for compatibility with older deployments.
    const initial = config.whitelistMode || {};
    const ids = Array.isArray(initial.whiteListIds) ? initial.whiteListIds.map(String) : [];
    return {
        enabled: initial.enable === true,
        ids: [...new Set([...ids, ...protectedIds])]
    };
}

bot.on('message', async (msg) => {
    try {
        if (!msg || !msg.chat) return;
        dashboardStats.messagesSeen++;
        if (msg.chat.type === 'group' || msg.chat.type === 'supergroup') dashboardStats.groupMessagesSeen++;
        const text = msg.text ? msg.text.trim() : (msg.caption ? msg.caption.trim() : '');
        const chatId = msg.chat.id;
        if (msg.chat.type === 'group' || msg.chat.type === 'supergroup') {
            try { require('./utils/groupRegistry').remember(msg.chat); }
            catch (registryError) { console.error('[GROUP REGISTRY ERROR]:', registryError.message); }
        }
        const userId = msg.from ? String(msg.from.id) : "0";
        const userRole = getUserRole(userId);
        // Track every observed group member message before access-mode filters.
        trackSallMessage(msg.chat, msg.message_id, false);
        if (msg.from) userStore.trackUser(msg.from);
        if (userStore.get(userId)?.banned?.status === true && userRole < 2) return;

        // Strict whitelist gate: no onChat, auto-reaction, auto-reply or command runs for other UIDs.
        const whitelistSettings = getWhitelistSettings();
        if (whitelistSettings.enabled && !whitelistSettings.ids.includes(userId)) return;

        // Enforce Admin Only before automatic onChat handlers as well as commands.
        const adminOnlySettings = getAdminOnlySettings();
        if (adminOnlySettings.enabled && userRole < 2) {
            if (adminOnlySettings.notify && text) {
                return bot.sendMessage(chatId,
                    "⛔ এই বটটি বর্তমানে Admin Only Mode-এ আছে।\\nশুধু Owner/Admin কমান্ড ব্যবহার করতে পারবেন।",
                    { reply_to_message_id: msg.message_id }
                );
            }
            return;
        }
        const prefixDataDir = path.join(__dirname, 'data');
        const globalPrefixFile = path.join(prefixDataDir, 'global-prefix.json');
        const groupPrefixFile = path.join(prefixDataDir, 'group-prefixes.json');
        const globalPrefixData = getCachedJson(globalPrefixFile, {});
        const systemPrefix = globalPrefixData.prefix !== undefined
            ? globalPrefixData.prefix
            : (config.prefix !== undefined ? config.prefix : '/');
        let currentPrefix = systemPrefix;
        const isGroupChat = msg.chat.type === 'group' || msg.chat.type === 'supergroup';
        if (isGroupChat) {
            const groupPrefixes = getCachedJson(groupPrefixFile, {});
            if (groupPrefixes[String(chatId)]) currentPrefix = groupPrefixes[String(chatId)];
        }
        if (isGroupChat && config.chatAccess && config.chatAccess.allowGroups === false) return;
        if (msg.chat.type === 'private' && config.chatAccess && config.chatAccess.allowPrivate === false) return;

        // Automatic hooks run independently; a slow hook must not delay command execution
        // or messages arriving in other groups. The special bare "prefix" trigger waits
        // for its handler to preserve the existing prefix-command behavior.
        let onChatTask = null;
        if (onChatHandlers.size) {
            onChatTask = Promise.all([...onChatHandlers].map(async (command) => {
                try {
                    await command.onChat({ bot, msg });
                } catch (err) {
                    console.error(`onChat Error [${command.name || 'unknown'}]:`, err.message);
                }
            }));
        }
        if (text && text.trim().toLowerCase() === 'prefix') {
            if (onChatTask) await onChatTask;
            return;
        }
        if (onChatTask) onChatTask.catch(err => console.error('[onChat Dispatch Error]:', err.message));

        if (!text) return;

        if (text === currentPrefix) {
            const helpCommand = currentPrefix + "help";
            return bot.sendMessage(chatId, `📜 𝗧𝗛𝗘 𝗖𝗢𝗠𝗠𝗔𝗡𝗗 𝗬𝗢𝗨 𝗔𝗥𝗘 𝗨𝗦𝗜𝗡𝗚 𝗗𝗢𝗘𝗦 𝗡𝗢𝗧 𝗘𝗫𝗜𝗦𝗧, 𝗧𝗬𝗣𝗘 \`${helpCommand}\` 𝗧𝗢 𝗦𝗘𝗘 𝗔𝗟𝗟 𝗔𝗩𝗔𝗜𝗟𝗔𝗕𝗟𝗘 𝗖𝗢𝗠𝗠𝗔𝗡𝗗𝗦`, { parse_mode: "Markdown", reply_to_message_id: msg.message_id });
        }

        let args = [];
        let commandName = '';
        let hasPrefix = false;

        if (config.usePrefix !== false && currentPrefix && text.startsWith(currentPrefix)) {
            hasPrefix = true;
            const withoutPrefix = text.slice(currentPrefix.length).trim();
            args = withoutPrefix.split(/ +/);
            let rawCmd = args.shift().toLowerCase();
            commandName = rawCmd.includes('@') ? rawCmd.split('@')[0] : rawCmd;
        } else if (config.noPrefix === true || (config.noPrefix !== true && userRole > 0)) {
            // noPrefix=true: all users; noPrefix=false: only Owner/Admin/Developer.
            const tempArgs = text.split(/ +/);
            const firstWord = tempArgs[0].toLowerCase();
            let cleanFirstWord = firstWord.includes('@') ? firstWord.split('@')[0] : firstWord;
            if (commands.has(cleanFirstWord) || aliases.has(cleanFirstWord)) {
                args = tempArgs;
                let rawCmd = args.shift().toLowerCase();
                commandName = rawCmd.includes('@') ? rawCmd.split('@')[0] : rawCmd;
                hasPrefix = true;
            }
        }

        if (!hasPrefix) return;

        if (msg.chat.type === 'private' && userRole < 2) {
            const commandCount = userStore.incrementCommandCount(userId);
            const privateCommandLimit = Number(config.limits && config.limits.privateCommandLimit) || 10;
            if (commandCount >= privateCommandLimit) {
                const now = new Date();
                const time = now.toLocaleTimeString('en-GB', { timeZone: 'Asia/Dhaka', hour12: false });
                const date = now.toLocaleDateString('en-GB', { timeZone: 'Asia/Dhaka' });
                const userData = userStore.get(userId);
                const name = userData?.name || 'Unknown';
                const reason = '🤭🔰✅';
                userStore.set(userId, {
                    banned: { status: true, reason, date: date + ' - ' + time, timeOnly: time, dateOnly: date }
                });
                userStore.resetCommandCount(userId);
                return bot.sendMessage(chatId, `━━━━━━━━━━━━━━━
👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑
━━━━━━━━━━━━━━━
🆔 𝐀𝐔𝐓𝐎-𝐁𝐀𝐍𝐍𝐄𝐃
━━━━━━━━━━━━━━━
» 👤 𝐍𝐚𝐦𝐞: ${name}
» 🆔 𝐔𝐈𝐃: ${userId}
» ⏰ 𝐓𝐢𝐦𝐞: ${time}
» 📅 𝐃𝐚𝐭𝐞: ${date}
» 📌 𝐑𝐞𝐚𝐬𝐨𝐧: ${reason}
━━━━━━━━━━━━━━━
🧚‍♀️ 𝐍𝐈𝐉𝐇𝐔𝐌 𝐂𝐇𝐀𝐓𝐁𝐎𝐓
━━━━━━━━━━━━━━━`, { reply_to_message_id: msg.message_id });
            }
        }

        // Group access is not blocked merely because the bot was newly added.
        // The previous pending-chat gate had no matching approval command and
        // permanently blocked regular members in every newly added group.

        const actualCommandName = commands.has(commandName) ? commandName : aliases.get(commandName);

        if (!actualCommandName || !commands.has(actualCommandName)) {
            const helpCommand = currentPrefix + "help";
            return bot.sendMessage(chatId, `🔎 𝗖𝗢𝗠𝗠𝗔𝗡𝗗 "${commandName}" 𝗗𝗢𝗘𝗦 𝗡𝗢𝗧 𝗘𝗫𝗜𝗦𝗧, 𝗧𝗬𝗣𝗘 \`${helpCommand}\` 𝗧𝗢 𝗦𝗘𝗘 𝗔𝗟𝗟 𝗔𝗩𝗔𝗜𝗟𝗔𝗕𝗟𝗘 𝗖𝗢𝗠𝗠𝗔𝗡𝗗𝗦`, { parse_mode: "Markdown", reply_to_message_id: msg.message_id });
        }

        const command = commands.get(actualCommandName);
        dashboardStats.commandRuns++;
        const rawCmdRole = command.role !== undefined ? command.role : (command.config && command.config.role !== undefined ? command.config.role : 0);
        const roleNames = { user: 0, member: 0, group_admin: 1, admin: 1, bot_admin: 2, box_admin: 2, owner: 2, main_owner: 2 };
        const roleKey = String(rawCmdRole).trim().toLowerCase();
        const cmdRole = typeof rawCmdRole === 'string'
            ? (Object.prototype.hasOwnProperty.call(roleNames, roleKey)
                ? roleNames[roleKey]
                : (Number.isFinite(Number(rawCmdRole)) ? Number(rawCmdRole) : 0))
            : rawCmdRole;

        if (userRole < cmdRole) {
            return bot.sendMessage(chatId, "𝐌𝐘 𝐁𝐎𝐒𝐒 𝐒𝐈𝐘𝐀𝐌 𝐎𝐍𝐋𝐘", { reply_to_message_id: msg.message_id });
        }

        try {
            if (typeof command.execute === 'function') {
                return await command.execute(bot, msg, args);
            } else if (typeof command.onStart === 'function') {
                const reply = text => bot.sendMessage(chatId, String(text ?? ''), {
                    reply_to_message_id: msg.message_id
                });
                return await command.onStart({
                    bot,
                    msg,
                    args,
                    reply,
                    event: msg,
                    message: { ...msg, reply },
                    jid: chatId,
                    senderJid: String(msg.from && msg.from.id || '')
                });
            }
        } catch (error) {
            dashboardStats.commandRunsFailed++;
            console.error(`Error executing ${actualCommandName}:`, error.message);
            return bot.sendMessage(chatId, `❌ সিয়াম ভাই, কমান্ড রান করতে সমস্যা হইছে!`, { reply_to_message_id: msg.message_id });
        }

    } catch (err) {
        console.error("Global Error:", err.message);
    }
});

bot.on('message_reaction', async (update) => {
    try {
        if (!update || !update.chat || !update.message_id || !update.user) return;
        const commandManager = commands.get('cmd');
        if (commandManager && typeof commandManager.handleReaction === 'function') {
            const handled = await commandManager.handleReaction(bot, update);
            if (handled) return;
        }
        const actorId = String(update.user.id);
        const isConfiguredAdmin = actorId === String(config.ownerID) ||
            (config.adminIDs || []).map(String).includes(actorId);
        if (!isConfiguredAdmin) return;

        const tracked = global.sallTracker.get(update.chat.id, 'bot')
            .some(item => Number(item.message_id) === Number(update.message_id));
        if (!tracked) return;

        const allowedEmoji = new Set(['👏', '😡', '😁']);
        const reacted = (update.new_reaction || []).some(reaction =>
            reaction && reaction.type === 'emoji' && allowedEmoji.has(reaction.emoji)
        );
        if (!reacted) return;

        await bot.deleteMessage(update.chat.id, update.message_id);
        global.sallTracker.remove(update.chat.id, update.message_id);
    } catch (error) {
        console.error('[SALL Reaction Delete Error]:', error.message);
    }
});

bot.on('callback_query', async (query) => {
    try {
        const callbackUserId = query && query.from ? String(query.from.id) : "0";
        const callbackWhitelist = getWhitelistSettings();
        if (callbackWhitelist.enabled && !callbackWhitelist.ids.includes(callbackUserId)) {
            return;
        }
        if (bot.commands.has('cmd')) {
            const cmdModule = bot.commands.get('cmd');
            if (typeof cmdModule.handleCallback === 'function') {
                await cmdModule.handleCallback(bot, query);
            }
        }

        await Promise.all([...commands.values()].map(async (command) => {
            if (typeof command.onCallbackQuery !== 'function') return;
            try {
                await command.onCallbackQuery(bot, query);
            } catch (error) {
                console.error(`Callback Handler Error [${command.name || 'unknown'}]:`, error.message);
            }
        }));
    } catch (err) {
        console.error("Callback Query Error:", err.message);
    }
});

console.log('Telegram Bot Engine Active and Ready!');
