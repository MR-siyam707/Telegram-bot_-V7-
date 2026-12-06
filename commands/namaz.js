const axios = require("axios");

const baseApiUrl = async () => {
    const base = await axios.get("https://raw.githubusercontent.com/mahmudx7/HINATA/main/baseApiUrl.json");
    return base.data.mahmud;
};

async function setReaction(bot, msg, emoji) {
    try {
        await bot.setMessageReaction(msg.chat.id, msg.message_id, [
            { type: "emoji", emoji }
        ]);
    } catch (error) {
        // Reactions may be unavailable in some chats or bot API configurations.
    }
}

module.exports = {
    name: "namaz",
    aliases: ["prayer", "salah", "নামাজ"],
    version: "1.7",
    author: "MahMUD",
    role: 0,
    shortDescription: "আপনার শহরের নামাজের সময়সূচী জানুন",
    longDescription: "Get prayer times for your city",
    category: "Islamic",

    execute: async function (bot, msg, args) {
        const authorName = String.fromCharCode(77, 97, 104, 77, 85, 68);
        if (this.author !== authorName) {
            return bot.sendMessage(
                msg.chat.id,
                "You are not authorized to change the author name.",
                { reply_to_message_id: msg.message_id }
            );
        }

        const city = (args || []).join(" ").trim() || "Dhaka";
        const replyOptions = { reply_to_message_id: msg.message_id };

        try {
            await setReaction(bot, msg, "⏳");

            const baseUrl = await baseApiUrl();
            const apiUrl = `${baseUrl}/api/namaz/font3/${encodeURIComponent(city)}`;

            const response = await axios.get(apiUrl, {
                headers: { "author": authorName }
            });

            if (response.data?.error) {
                await setReaction(bot, msg, "❌");
                return bot.sendMessage(msg.chat.id, response.data.error, replyOptions);
            }

            if (response.data?.message) {
                await setReaction(bot, msg, "✅");
                return bot.sendMessage(msg.chat.id, response.data.message, replyOptions);
            }

            await setReaction(bot, msg, "❓");
            return bot.sendMessage(
                msg.chat.id,
                `× দুঃখিত, ${city} শহরের নামাজের সময় পাওয়া যায়নি। 🕌`,
                replyOptions
            );

        } catch (err) {
            console.error("Namaz Error:", err);
            await setReaction(bot, msg, "❌");
            const errorMsg = err.response?.data?.error || err.message;
            return bot.sendMessage(
                msg.chat.id,
                `× সমস্যা হয়েছে: ${errorMsg}। প্রয়োজনে Contact MahMUD.`,
                replyOptions
            );
        }
    }
};
