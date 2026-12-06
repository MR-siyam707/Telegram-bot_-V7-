const config = require('../config');
const usersData = require('../utils/userStore');

function isBotAdmin(userID) {
    const id = String(userID);
    return id === String(config.ownerID)
        || (config.adminIDs || []).map(String).includes(id);
}

function getRole(userID) {
    return isBotAdmin(userID) ? 2 : 0;
}

function getDateTime() {
    const now = new Date();
    return {
        time: now.toLocaleTimeString('en-GB', { timeZone: 'Asia/Dhaka', hour12: false }),
        date: now.toLocaleDateString('en-GB', { timeZone: 'Asia/Dhaka' })
    };
}

function getTargetFromMessage(msg, args, offset = 1) {
    if (msg.reply_to_message && msg.reply_to_message.from) {
        return {
            id: String(msg.reply_to_message.from.id),
            name: [msg.reply_to_message.from.first_name, msg.reply_to_message.from.last_name].filter(Boolean).join(' ') || 'Unknown',
            reason: args.slice(1).join(' ')
        };
    }

    const textMention = (msg.entities || []).find(entity => entity.type === 'text_mention' && entity.user);
    if (textMention) {
        const target = textMention.user;
        return {
            id: String(target.id),
            name: [target.first_name, target.last_name].filter(Boolean).join(' ') || target.username || 'Unknown',
            reason: args.slice(offset + 1).join(' ')
        };
    }

    if (args[offset]) {
        const id = args[offset].replace(/^@/, '');
        return {
            id,
            name: usersData.get(id)?.name || 'Unknown',
            reason: args.slice(offset + 1).join(' ')
        };
    }

    return null;
}

function formatUser(user, index) {
    return `[ ${index + 1} ] 👤 𝐍𝐚𝐦𝐞: ${user.name || 'Unknown'}
     🆔 𝐔𝐈𝐃: ${user.userID}
     📌 𝐑𝐞𝐚𝐬𝐨𝐧: ${user.banned?.reason || 'No reason'}
     ⏰ 𝐓𝐢𝐦𝐞: ${user.banned?.timeOnly || 'Unknown'}
     📅 𝐃𝐚𝐭𝐞: ${user.banned?.dateOnly || user.banned?.date || 'Unknown'}`;
}

module.exports = {
    config: {
        name: 'user',
        aliases: ['users'],
        version: '2.3',
        author: '𝆠፝𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍',
        role: 0,
        description: 'Manage users in bot system',
        category: 'owner'
    },

    onStart: async function ({ bot, msg, args }) {
        const type = (args[0] || '').toLowerCase();
        const senderID = String(msg.from.id);

        if (type === 'find' || type === '-f' || type === 'search' || type === '-s') {
            const keyword = args.slice(1).join(' ').trim().toLowerCase();
            if (!keyword) {
                return bot.sendMessage(msg.chat.id, '❌ ইউজারের নাম লিখুন।', { reply_to_message_id: msg.message_id });
            }

            const result = usersData.getAll().filter(user => (user.name || '').toLowerCase().includes(keyword));
            if (!result.length) {
                return bot.sendMessage(msg.chat.id, `❌ “${keyword}” নামে কোনো ইউজার পাওয়া যায়নি।`, { reply_to_message_id: msg.message_id });
            }

            const output = result.slice(0, 50).map((user, index) =>
                `\n╭𝐍𝐚𝐦𝐞: ${user.name || 'Unknown'}\n╰𝐈𝐃: ${user.userID}`
            ).join('');
            return bot.sendMessage(msg.chat.id, `🔎 ${result.length} জন ইউজার পাওয়া গেছে:\n${output}`, { reply_to_message_id: msg.message_id });
        }

        if (type === 'ban' || type === '-b') {
            if (getRole(senderID) < 2) {
                return bot.sendMessage(msg.chat.id, '❌ অনলি মাই বস 𝐒𝐈𝐘𝐀𝐌 🧘🫣', { reply_to_message_id: msg.message_id });
            }

            const target = getTargetFromMessage(msg, args, 1);
            if (!target || !target.id) {
                return bot.sendMessage(msg.chat.id, 'ব্যবহার: /user ban <userID> <reason> অথবা ইউজারের মেসেজে reply দিয়ে /user ban <reason>', { reply_to_message_id: msg.message_id });
            }
            if (isBotAdmin(target.id)) {
                return bot.sendMessage(msg.chat.id, '❌ এই অ্যাডমিনকে ব্যান করা যাবে না।', { reply_to_message_id: msg.message_id });
            }
            if (!target.reason || !target.reason.trim()) {
                return bot.sendMessage(msg.chat.id, '❌ ব্যান করার কারণ লিখুন।', { reply_to_message_id: msg.message_id });
            }

            const userData = usersData.get(target.id);
            if (!userData && target.name === 'Unknown') {
                return bot.sendMessage(msg.chat.id, '❌ এই ইউজারটি বটের ডাটাবেজে নেই। আগে তাকে বটের সঙ্গে যোগাযোগ করতে হবে।', { reply_to_message_id: msg.message_id });
            }

            const name = userData?.name || target.name || 'Unknown';
            if (userData?.banned?.status === true) {
                return bot.sendMessage(msg.chat.id, `এই ইউজার আগে থেকেই ব্যান আছে।\n» কারণ: ${userData.banned.reason || 'No reason'}\n» সময়: ${userData.banned.date || 'Unknown'}`, { reply_to_message_id: msg.message_id });
            }

            const reason = target.reason.replace(/\s+/g, ' ').trim();
            const { time, date } = getDateTime();
            usersData.set(target.id, {
                name,
                banned: { status: true, reason, date: `${date} - ${time}`, timeOnly: time, dateOnly: date }
            });
            usersData.resetCommandCount(target.id);

            const success = `
━━━━━━━━━━━━━━━
👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑
━━━━━━━━━━━━━━━
🆔 𝐁𝐀𝐍-𝐒𝐔𝐂𝐂𝐄𝐒𝐒
━━━━━━━━━━━━━━━
» 👤 𝐍𝐚𝐦𝐞: ${name}
» 🆔 𝐔𝐈𝐃: ${target.id}
» ⏰ 𝐓𝐢𝐦𝐞: ${time}
» 📅 𝐃𝐚𝐭𝐞: ${date}
» 📌 𝐑𝐞𝐚𝐬𝐨𝐧: ${reason}
━━━━━━━━━━━━━━━
🧚‍♀️ 𝐍𝐈𝐉𝐇𝐔𝐌 𝐂𝐇𝐀𝐓𝐁𝐎𝐓
━━━━━━━━━━━━━━━`;
            return bot.sendMessage(msg.chat.id, success, { reply_to_message_id: msg.message_id });
        }

        if (type === 'unban' || type === '-u') {
            if (getRole(senderID) < 2) {
                return bot.sendMessage(msg.chat.id, '❌ অনলি মাই বয় বস 𝐒𝐈𝐘𝐀𝐌!', { reply_to_message_id: msg.message_id });
            }

            const target = getTargetFromMessage(msg, args, 1);
            if (!target || !target.id) {
                return bot.sendMessage(msg.chat.id, 'ব্যবহার: /user unban <userID> অথবা ইউজারের মেসেজে reply দিয়ে /user unban', { reply_to_message_id: msg.message_id });
            }
            const userData = usersData.get(target.id);
            if (!userData || userData.banned?.status !== true) {
                return bot.sendMessage(msg.chat.id, `এই ইউজার ব্যান নেই: ${target.id}`, { reply_to_message_id: msg.message_id });
            }

            usersData.set(target.id, {
                banned: { status: false, reason: null, date: null, timeOnly: null, dateOnly: null }
            });
            usersData.resetCommandCount(target.id);

            const success = `
━━━━━━━━━━━━━━━
👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑
━━━━━━━━━━━━━━━
🆔 𝐔𝐍𝐁𝐀𝐍-𝐒𝐔𝐂𝐂𝐄𝐒𝐒
━━━━━━━━━━━━━━━
» 👤 𝐍𝐚𝐦𝐞: ${userData.name || 'Unknown'}
» 🆔 𝐔𝐈𝐃: ${target.id}
━━━━━━━━━━━━━━━
🧚‍♀️ 𝐍𝐈𝐉𝐇𝐔𝐌 𝐂𝐇𝐀𝐓𝐁𝐎𝐓
━━━━━━━━━━━━━━━`;
            return bot.sendMessage(msg.chat.id, success, { reply_to_message_id: msg.message_id });
        }

        if (type === 'list' || type === '-l') {
            const bannedUsers = usersData.getAll().filter(user => user.banned?.status === true);
            if (!bannedUsers.length) {
                const noBanMsg = `
━━━━━━━━━━━━━━━
👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑
━━━━━━━━━━━━━━━
🆔 𝐁𝐀𝐍-𝟎𝟎
━━━━━━━━━━━━━━━
» ❌ বর্তমানে কোনো
» 😭 ব্যান ইউজার নেই!
━━━━━━━━━━━━━━━
🧚‍♀️ 𝐍𝐈𝐉𝐇𝐔𝐌 𝐂𝐇𝐀𝐓𝐁𝐎𝐓
━━━━━━━━━━━━━━━`;
                return bot.sendMessage(msg.chat.id, noBanMsg, { reply_to_message_id: msg.message_id });
            }

            const shownUsers = bannedUsers.slice(0, 50);
            const listText = shownUsers.map(formatUser).join('\n\n');
            const keyboard = [];
            for (let i = 0; i < shownUsers.length; i++) {
                keyboard.push([{ text: `🔓 Unban ${i + 1} · ${(shownUsers[i].name || 'User').slice(0, 24)}`, callback_data: `user_unban:${shownUsers[i].userID}` }]);
            }
            const form = `
━━━━━━━━━━━━━━━
👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑
━━━━━━━━━━━━━━━
📸 𝐓𝐨𝐭𝐚𝐥 𝐁𝐚𝐧𝐧𝐞𝐝: ${bannedUsers.length}
🆔 𝐁𝐀𝐍-𝐋𝐈𝐒𝐓
━━━━━━━━━━━━━━━
${listText}
━━━━━━━━━━━━━━━
🧚‍♀️ 𝐍𝐈𝐉𝐇𝐔𝐌 𝐂𝐇𝐀𝐓𝐁𝐎𝐓
━━━━━━━━━━━━━━━`;
            return bot.sendMessage(msg.chat.id, form, {
                reply_to_message_id: msg.message_id,
                reply_markup: { inline_keyboard: keyboard }
            });
        }

        return bot.sendMessage(msg.chat.id,
            'ব্যবহার: /user ban | unban | list | find <name>',
            { reply_to_message_id: msg.message_id }
        );
    },

    onCallbackQuery: async function (bot, query) {
        if (!query.data || !query.data.startsWith('user_unban:')) return;
        if (!isBotAdmin(query.from.id)) {
            return bot.answerCallbackQuery(query.id, { text: 'শুধু বট অ্যাডমিন আনব্যান করতে পারবেন।', show_alert: true });
        }

        const userID = query.data.slice('user_unban:'.length);
        const userData = usersData.get(userID);
        if (!userData || userData.banned?.status !== true) {
            return bot.answerCallbackQuery(query.id, { text: 'এই ইউজারটি আর ব্যান নেই।', show_alert: true });
        }

        usersData.set(userID, {
            banned: { status: false, reason: null, date: null, timeOnly: null, dateOnly: null }
        });
        usersData.resetCommandCount(userID);

        await bot.answerCallbackQuery(query.id, { text: 'ইউজার আনব্যান হয়েছে।' });
        if (query.message) {
            return bot.sendMessage(query.message.chat.id, `✅ ${userData.name || userID} সফলভাবে আনব্যান করা হয়েছে।`, {
                reply_to_message_id: query.message.message_id
            });
        }
    }
};
