const axios = require("axios");
const userStore = require("../utils/userStore");

const AUTHOR = "𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍";

function getDisplayName(user) {
    return [user.first_name, user.last_name].filter(Boolean).join(" ") || user.username || "Telegram User";
}

function findCachedUser(username) {
    const clean = String(username || "").replace(/^@/, "").toLowerCase();
    if (!clean) return null;

    return userStore.getAll().find(user =>
        String(user.username || "").replace(/^@/, "").toLowerCase() === clean
    ) || null;
}

function getMentionedUser(msg) {
    const entities = [
        ...(msg.entities || []),
        ...(msg.caption_entities || [])
    ];

    for (const entity of entities) {
        if (entity.type === "text_mention" && entity.user) {
            return entity.user;
        }
    }
    return null;
}

async function getTargetUser(bot, msg, args) {
    // 1. Explicit numeric Telegram ID or a previously-seen @username.
    const requested = (args || []).find(arg => arg && !/^https?:\/\//i.test(arg));
    if (requested) {
        const value = requested.replace(/^@/, "").trim();
        if (/^-?\d+$/.test(value)) {
            const cached = userStore.get(value);
            return {
                id: Number(value),
                first_name: cached?.name || "Telegram User",
                username: cached?.username || null
            };
        }

        const cached = findCachedUser(value);
        if (cached) {
            return {
                id: Number(cached.userID),
                first_name: cached.name || "Telegram User",
                username: cached.username || value
            };
        }

        throw new Error("এই @username বটের পরিচিত ইউজার তালিকায় নেই। ওই ইউজারকে আগে বটের সঙ্গে private chat-এ /start দিতে হবে অথবা বট থাকা গ্রুপে একটি মেসেজ পাঠাতে হবে।");
    }

    // 2. Reply to a user's message.
    if (msg.reply_to_message?.from) {
        return msg.reply_to_message.from;
    }

    // 3. Telegram text_mention entity contains the actual user object and ID.
    const textMention = getMentionedUser(msg);
    if (textMention) return textMention;

    // 4. Plain @username entity: resolve only from users previously seen by this bot.
    const entities = [...(msg.entities || []), ...(msg.caption_entities || [])];
    for (const entity of entities) {
        if (entity.type === "mention") {
            const mentionedText = (msg.text || msg.caption || "").slice(entity.offset, entity.offset + entity.length);
            const cached = findCachedUser(mentionedText);
            if (cached) {
                return {
                    id: Number(cached.userID),
                    first_name: cached.name || "Telegram User",
                    username: cached.username
                };
            }
        }
    }

    // 5. Default to the command sender.
    return msg.from;
}

async function getAvatarUrl(bot, userId) {
    const photos = await bot.getUserProfilePhotos(userId, { limit: 1 });
    if (!photos || !photos.total_count || !photos.photos?.[0]?.length) {
        throw new Error("এই ইউজারের প্রোফাইল ছবি বট দেখতে পাচ্ছে না।");
    }

    // Largest available size from the first profile-photo set.
    const sizes = photos.photos[0];
    const photo = sizes[sizes.length - 1];
    return bot.getFileLink(photo.file_id);
}

module.exports = {
    name: "nokia",
    aliases: ["nok"],
    version: "2.0",
    author: AUTHOR,
    role: 0,
    shortDescription: "Apply Nokia screen effect to a Telegram profile photo",
    longDescription: "Creates a Nokia-style image from your, replied user's, mentioned user's, or known username's Telegram profile photo.",
    category: "fun",

    execute: async (bot, msg, args) => {
        const chatId = msg.chat.id;
        const replyOptions = { reply_to_message_id: msg.message_id };

        try {
            const target = await getTargetUser(bot, msg, args);
            if (!target?.id) {
                return bot.sendMessage(chatId, "❌ ইউজার শনাক্ত করা যায়নি।", replyOptions);
            }

            const avatarURL = await getAvatarUrl(bot, target.id);
            const apiURL = "https://api.popcat.xyz/v2/nokia?image=" + encodeURIComponent(avatarURL);
            const response = await axios.get(apiURL, {
                responseType: "arraybuffer",
                timeout: 30000,
                maxContentLength: 15 * 1024 * 1024
            });

            const imageBuffer = Buffer.from(response.data);
            const contentType = String(response.headers["content-type"] || "");
            if (!imageBuffer.length || contentType.includes("application/json") || contentType.includes("text/")) {
                throw new Error("Nokia image API সঠিক ছবি দেয়নি। কিছুক্ষণ পর আবার চেষ্টা করুন।");
            }

            const displayName = getDisplayName(target);
            const username = target.username ? "@" + target.username : "Not available";

            await bot.sendPhoto(chatId, imageBuffer, {
                ...replyOptions,
                caption: `» 👑 ${AUTHOR} 👑
───────────────
» 📱 𝗛𝗲𝗿𝗲'𝘀 ${displayName}
» 🥚 𝗡𝗼𝗸𝗶𝗮 𝘀𝗰𝗿𝗲𝗲𝗻 𝗲𝗳𝗳𝗲𝗰𝘁!
» 👤 𝗨𝘀𝗲𝗿: ${username}
───────────────
» 🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`
            });
        } catch (error) {
            console.error("[NOKIA COMMAND ERROR]", error.message);
            const message = error.message && !/ETELEGRAM|timeout|ENOTFOUND|ECONN/i.test(error.message)
                ? error.message
                : "Nokia image তৈরি করা যায়নি। API বা Telegram প্রোফাইল ছবিতে সমস্যা হতে পারে।";
            await bot.sendMessage(chatId, `» 👑 ${AUTHOR} 👑
───────────────
» ❌ 𝗙𝗮𝗶𝗹𝗲𝗱 𝘁𝗼 𝗴𝗲𝗻𝗲𝗿𝗮𝘁𝗲
» 🧑‍🚀 ${message}
───────────────
» 🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`, replyOptions);
        }
    }
};
