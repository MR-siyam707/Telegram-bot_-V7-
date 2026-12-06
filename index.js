const TelegramBot = require('node-telegram-bot-api');
const fs = require('fs');
const path = require('path');
require('./utils/canvasFonts');
const config = require('./config');
const userStore = require('./utils/userStore');

global.activeReplies = new Map();
global.telegramPendingChats = [];

process.on('uncaughtException', (err) => {
    console.error('Crash Prevented:', err.message);
});

process.on('unhandledRejection', (reason) => {
    console.error('Crash Prevented:', reason);
});

const token = config.botToken;

const bot = new TelegramBot(token, { 
    polling: {
        interval: 300,
        autoStart: true,
        params: { timeout: 10, allowed_updates: ['message', 'callback_query', 'chat_join_request', 'my_chat_member', 'chat_member'] }
    }
});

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
bot.commands = commands;
bot.aliases = aliases;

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

    const loadFromDirectory = (dirPath, label) => {
        if (!fs.existsSync(dirPath)) return;
        const files = fs.readdirSync(dirPath);
        for (const file of files) {
            if (file.endsWith('.js')) {
                const filePath = path.join(dirPath, file);
                delete require.cache[require.resolve(filePath)];
                try {
                    const moduleExport = require(filePath);
                    if (label === 'events') {
                        if (typeof moduleExport === 'function') moduleExport(bot);
                    } else {
                        registerCommand(moduleExport);
                    }
                } catch (error) {
                    console.error(`Error loading ${file}:`, error.message);
                }
            }
        }
    };

    loadFromDirectory(commandsDir, 'commands');
    loadFromDirectory(privateDir, 'private');
    loadFromDirectory(eventsDir, 'events');
}

loadAllModules();

function getUserRole(userId) {
    const idStr = String(userId);
    if (idStr === String(config.ownerID) || (config.adminIDs && config.adminIDs.map(String).includes(idStr))) return 2;
    if (config.modIDs && config.modIDs.map(String).includes(idStr)) return 1;
    return 0;
}

function getAdminOnlySettings() {
    const settingsPath = path.join(__dirname, 'data', 'admin-only.json');
    try {
        const saved = JSON.parse(fs.readFileSync(settingsPath, 'utf8'));
        return {
            enabled: saved.enabled === true,
            notify: saved.notify !== false
        };
    } catch (error) {
        return { enabled: false, notify: true };
    }
}

function getWhitelistSettings() {
    const settingsPath = path.join(__dirname, 'data', 'whitelist.json');
    const protectedIds = [
        String(config.ownerID),
        ...(config.adminIDs || []).map(String)
    ].filter(Boolean);
    try {
        const saved = JSON.parse(fs.readFileSync(settingsPath, 'utf8'));
        const ids = Array.isArray(saved.whiteListIds) ? saved.whiteListIds.map(String) : [];
        return {
            enabled: saved.enable === true,
            ids: [...new Set([...ids, ...protectedIds])]
        };
    } catch (error) {
        const initial = config.whitelistMode || {};
        return {
            enabled: initial.enable === true,
            ids: [...new Set([...(initial.whiteListIds || []).map(String), ...protectedIds])]
        };
    }
}

bot.on('message', async (msg) => {
    try {
        if (!msg || !msg.chat) return;
        const text = msg.text ? msg.text.trim() : (msg.caption ? msg.caption.trim() : '');
        const chatId = msg.chat.id;
        const userId = msg.from ? String(msg.from.id) : "0";
        const userRole = getUserRole(userId);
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
        let systemPrefix = config.prefix !== undefined ? config.prefix : '/';
        try {
            if (fs.existsSync(globalPrefixFile)) {
                const saved = JSON.parse(fs.readFileSync(globalPrefixFile, 'utf8'));
                if (saved.prefix !== undefined) systemPrefix = saved.prefix;
            }
        } catch (error) {
            console.error('[Prefix Load Error]:', error.message);
        }
        let currentPrefix = systemPrefix;
        if (msg.chat.type === 'group' || msg.chat.type === 'supergroup') {
            try {
                if (fs.existsSync(groupPrefixFile)) {
                    const groupPrefixes = JSON.parse(fs.readFileSync(groupPrefixFile, 'utf8'));
                    if (groupPrefixes[String(chatId)]) currentPrefix = groupPrefixes[String(chatId)];
                }
            } catch (error) {
                console.error('[Group Prefix Load Error]:', error.message);
            }
        }

        // Run only registered onChat handlers concurrently so one slow hook
        // does not block every other handler for this incoming group message.
        if (onChatHandlers.size) {
            await Promise.all([...onChatHandlers].map(async (command) => {
                try {
                    await command.onChat({ bot, msg });
                } catch (err) {
                    console.error(`onChat Error [${command.name || 'unknown'}]:`, err.message);
                }
            }));
        }

        // The bare "prefix" trigger is handled by the prefix command's onChat hook.
        // Stop here so privileged users do not execute the same command a second time.
        if (text && text.trim().toLowerCase() === 'prefix') return;

        if (!text) return;

        if (text === currentPrefix) {
            const helpCommand = currentPrefix + "help";
            return bot.sendMessage(chatId, `📜 𝗧𝗛𝗘 𝗖𝗢𝗠𝗠𝗔𝗡𝗗 𝗬𝗢𝗨 𝗔𝗥𝗘 𝗨𝗦𝗜𝗡𝗚 𝗗𝗢𝗘𝗦 𝗡𝗢𝗧 𝗘𝗫𝗜𝗦𝗧, 𝗧𝗬𝗣𝗘 \`${helpCommand}\` 𝗧𝗢 𝗦𝗘𝗘 𝗔𝗟𝗟 𝗔𝗩𝗔𝗜𝗟𝗔𝗕𝗟𝗘 𝗖𝗢𝗠𝗠𝗔𝗡𝗗𝗦`, { parse_mode: "Markdown", reply_to_message_id: msg.message_id });
        }

        let args = [];
        let commandName = '';
        let hasPrefix = false;

        if (text.startsWith(currentPrefix)) {
            hasPrefix = true;
            const withoutPrefix = text.slice(currentPrefix.length).trim();
            args = withoutPrefix.split(/ +/);
            let rawCmd = args.shift().toLowerCase();
            commandName = rawCmd.includes('@') ? rawCmd.split('@')[0] : rawCmd;
        } else {
            if (userRole > 0) {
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
        }

        if (!hasPrefix) return;

        if (userRole < 2) {
            const commandCount = userStore.incrementCommandCount(userId);
            if (commandCount >= 10) {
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

        if (msg.chat.type === 'group' || msg.chat.type === 'supergroup') {
            if (userRole < 2) {
                const isPending = global.telegramPendingChats && global.telegramPendingChats.some(c => c.id === chatId);
                if (isPending) {
                    const groupTitle = msg.chat.title || "Unknown Group";
                    const notApprovedText = 
`╭━❮ 𝐒𝐍𝐂-𝐁𝐎𝐓 ❯━╮
├═━═━═━═━═━═━══━═
├‣ ❌ 𝗡𝗢𝗧 𝗔𝗣𝗥𝗢𝗩𝗘𝗗
├‣ 📛 𝗚𝗿𝗼𝘂𝗽: ${groupTitle}
├‣ 🆔 𝗜𝗗: ${chatId}
├═━═━═━═━═━═━═━═
├‣ ⚠️ Approval Needed!
╰━═━═━═━═━═━═━═━╯`;

                    return bot.sendMessage(chatId, notApprovedText, {
                        reply_to_message_id: msg.message_id,
                        reply_markup: {
                            inline_keyboard: [
                                [{ text: "👑 𝐂𝐎𝐍𝐓𝐀𝐂𝐓 𝐎𝐖𝐍𝐄𝐑", url: "https://t.me/ri_siyam" }]
                            ]
                        }
                    });
                }
            }
        }

        const actualCommandName = commands.has(commandName) ? commandName : aliases.get(commandName);

        if (!actualCommandName || !commands.has(actualCommandName)) {
            const helpCommand = currentPrefix + "help";
            return bot.sendMessage(chatId, `🔎 𝗖𝗢𝗠𝗠𝗔𝗡𝗗 "${commandName}" 𝗗𝗢𝗘𝗦 𝗡𝗢𝗧 𝗘𝗫𝗜𝗦𝗧, 𝗧𝗬𝗣𝗘 \`${helpCommand}\` 𝗧𝗢 𝗦𝗘𝗘 𝗔𝗟𝗟 𝗔𝗩𝗔𝗜𝗟𝗔𝗕𝗟𝗘 𝗖𝗢𝗠𝗠𝗔𝗡𝗗𝗦`, { parse_mode: "Markdown", reply_to_message_id: msg.message_id });
        }

        const command = commands.get(actualCommandName);
        const cmdRole = command.role !== undefined ? command.role : (command.config && command.config.role !== undefined ? command.config.role : 0);

        if (userRole < cmdRole) {
            return bot.sendMessage(chatId, "𝐌𝐘 𝐁𝐎𝐒𝐒 𝐒𝐈𝐘𝐀𝐌 𝐎𝐍𝐋𝐘", { reply_to_message_id: msg.message_id });
        }

        try {
            if (typeof command.execute === 'function') {
                return await command.execute(bot, msg, args);
            } else if (typeof command.onStart === 'function') {
                return await command.onStart({ bot, msg, args });
            }
        } catch (error) {
            console.error(`Error executing ${actualCommandName}:`, error.message);
            return bot.sendMessage(chatId, `❌ সিয়াম ভাই, কমান্ড রান করতে সমস্যা হইছে!`, { reply_to_message_id: msg.message_id });
        }

    } catch (err) {
        console.error("Global Error:", err.message);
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

        for (const command of commands.values()) {
            if (typeof command.onCallbackQuery === 'function') {
                await command.onCallbackQuery(bot, query);
            }
        }
    } catch (err) {
        console.error("Callback Query Error:", err.message);
    }
});

console.log('Telegram Bot Engine Active and Ready!');
