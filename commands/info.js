const config = require("../config");

let mediaIndex = 0;

module.exports = {
    name: "info",
    aliases: ["owner", "developer", "about"],
    version: "4.5.0",
    author: "𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍",
    role: 0,
    countDown: 20,
    category: "owner",
    shortDescription: "Owner & bot info",
    longDescription: "Show full stylish owner and bot information",
    guide: "{pn}",

    execute: async (bot, msg) => {
        const chatId = msg.chat.id;
        const messageId = msg.message_id;
        const now = new Date();

        const date = now.toLocaleDateString("en-US", {
            timeZone: "Asia/Dhaka",
            year: "numeric",
            month: "long",
            day: "numeric"
        });
        const time = now.toLocaleTimeString("en-US", {
            timeZone: "Asia/Dhaka",
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
            hour12: true
        });

        const uptime = process.uptime();
        const days = Math.floor(uptime / 86400);
        const hours = Math.floor((uptime % 86400) / 3600);
        const minutes = Math.floor((uptime % 3600) / 60);
        const seconds = Math.floor(uptime % 60);
        const uptimeString = days + "d " + hours + "h " + minutes + "m " + seconds + "s";

        const groupName = msg.chat.title || msg.chat.first_name ||
            "বলবো না 😁 সিয়াম বস কে প্রেম করাই দাও নাই😴";

        let botUsername = config.botUsername || "SiyamSM_2026Bot";
        try {
            const me = await bot.getMe();
            if (me && me.username) botUsername = me.username;
        } catch (error) {
            console.warn("[INFO] Could not fetch bot username:", error.message);
        }

        const captionText = `  𝗢𝗪𝗡𝗘𝗥 𝗦𝗜𝗬𝗔𝗠-𝗛𝗔𝗦𝗔𝗡
───────────────
» 👑 𝆠፝𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑
» 🤖 𝗕𝗢𝗧: @${botUsername}
» 🎂 𝗔𝗚𝗘: 18 𝟏7+
» 🚻 𝗚𝗘𝗡𝗗𝗘𝗥: 𝐌𝐀𝐋𝐄
» ☪ 𝗥𝗘𝗟𝗜𝗚𝗜𝗢𝗡: 𝐈𝐒𝐋𝐀𝐌
───────────────
» 🏠 𝗔𝗗𝗗𝗥𝗘𝗦𝗦: 𝐊𝐈𝐒𝐇𝐎𝐑𝐄𝐆𝐀𝐍𝐉 → 𝐁𝐀𝐍𝐆𝐋𝐀𝐃𝐄𝐒𝐇
» 🏫 𝗦𝗖𝗛𝗢𝗢𝗟: 𝐌 𝐀 𝐌𝐀𝐍𝐍𝐀𝐍 𝐌𝐀𝐍𝐈𝐊 𝐇𝐈𝐆𝐇 𝐒𝐂𝐇𝐎𝐎𝐋
» 💔 𝗥𝗘𝗟𝗔𝗧𝗜𝗢𝗡𝗦𝗛𝗜𝗣: 𝐒𝐈𝐍𝐆𝐋𝐄
» 🛠 𝗪𝗢𝗥𝗞: 𝐍𝐎𝐓 𝐖𝐎𝐑𝐊𝐈𝐍𝐆
» 🕒 𝗧𝗜𝗠𝗘: ${time}
» 📅 𝗗𝗔𝗧𝗘: ${date}
───────────────
» 👑 𝗚𝗥𝗢𝗨𝗣: ${groupName}
» ⚙️ 𝗣𝗥𝗘𝗙𝗜𝗫: ${config.prefix || "/"}
» 💬 𝗛𝗘𝗟𝗣: ${config.prefix || "/"}help2
» 📦 𝗖𝗢𝗠𝗠𝗔𝗡𝗗𝗦: ${bot.commands ? bot.commands.size : 0}
» ⏳ 𝗨𝗣𝗧𝗜𝗠𝗘: ${uptimeString}
───────────────
» 🌐 𝗦𝗢𝗖𝗜𝗔𝗟 𝗟𝗜𝗡𝗞𝗦: নিচের বাটনে চাপ দিন`;

        const replyMarkup = {
            inline_keyboard: [
                [
                    { text: "🔵 𝗙𝗔𝗖𝗘𝗕𝗢𝗢𝗞", url: "https://www.facebook.com/share/1Dp6PZSfbn/" },
                    { text: "🟢 𝗪𝗛𝗔𝗧𝗦𝗔𝗣𝗣", url: "https://wa.me/+8801789138157" }
                ],
                [
                    { text: "➕ 𝐀𝐃𝐃 𝐆𝐑𝐎𝐔𝐏", url: "https://t.me/" + botUsername + "?startgroup=true" },
                    { text: "📜 𝐂𝐌𝐃 𝐋𝐈𝐒𝐓", callback_data: "cmd_list" }
                ],
                [
                    { text: "👑 𝐎𝐖𝐍𝐄𝐑", url: "https://t.me/" + (config.ownerUsername || "ri_siyam") }
                ]
            ]
        };

        const mediaFiles = [
            "https://files.catbox.moe/wpen1s.mp4",
            "https://files.catbox.moe/isyzx3.mp4"
        ];

        const mediaUrl = mediaFiles[mediaIndex % mediaFiles.length];
        mediaIndex = (mediaIndex + 1) % mediaFiles.length;

        try {
            return await bot.sendVideo(chatId, mediaUrl, {
                caption: captionText,
                reply_to_message_id: messageId,
                reply_markup: replyMarkup
            });
        } catch (error) {
            console.error("[INFO] Video send failed; using text fallback:", error.message);
            return bot.sendMessage(chatId, captionText, {
                reply_to_message_id: messageId,
                reply_markup: replyMarkup,
                disable_web_page_preview: true
            });
        }
    }
};
