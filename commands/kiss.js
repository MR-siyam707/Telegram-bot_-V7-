const axios = require("axios");

module.exports = {
  config: {
    name: "kiss",
    aliases: ["kis"],
    version: "1.1",
    author: "𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍",
    countDown: 5,
    role: 0,
    description: "Send a kiss animation to a mentioned or replied user",
    category: "love",
    guide: "/kiss (reply to a user's message) or /kiss @username"
  },

  onStart: async function ({ bot, msg, args = [] }) {
    const chatId = msg.chat.id;
    let target = msg.reply_to_message?.from || null;
    if (!target) {
      const entity = (msg.entities || []).find(item => item.type === "text_mention" && item.user);
      if (entity) target = entity.user;
    }
    if (!target) {
      const username = (msg.text || "").match(/@([a-zA-Z0-9_]{5,})/)?.[1] ||
        args.find(value => /^@[a-zA-Z0-9_]{5,}$/.test(value))?.slice(1);
      if (username) {
        try { target = await bot.getChat("@" + username); } catch {}
      }
    }
    if (!target?.id) {
      return bot.sendMessage(chatId, "༻﹡﹡﹡﹡﹡﹡﹡༺\n\nএকজনকে মেনশন করুন অথবা তার মেসেজে রিপ্লাই দিন ❗\n\n༻﹡﹡﹡﹡﹡﹡﹡༺", {
        reply_to_message_id: msg.message_id
      });
    }

    const gifs = [
      "https://i.postimg.cc/yxDKkJyH/02d4453f3eb0a76a87148433395b3ec3.gif",
      "https://i.postimg.cc/nLTf2Kdx/1483589602-6b6484adddd5d3e70b9eaaaccdf6867e.gif",
      "https://i.postimg.cc/Wpyjxnsb/574fcc797b21e-1533876813029926506824.gif",
      "https://i.postimg.cc/xdsT8SVL/kiss-anime.gif"
    ];

    try {
      const url = gifs[Math.floor(Math.random() * gifs.length)];
      const response = await axios.get(url, {
        responseType: "arraybuffer", timeout: 25000, maxContentLength: 12 * 1024 * 1024
      });
      const gif = Buffer.from(response.data);
      if (!gif.length) throw new Error("Empty GIF response");
      const name = [target.first_name, target.last_name].filter(Boolean).join(" ") || target.username || "Friend";
      return bot.sendAnimation(chatId, gif, {
        caption: "⚝──⭒─⭑─⭒──⚝\n\n" + name + ", 𝐁𝐚𝐞 𝐠𝐢𝐯𝐞 𝐦𝐞 𝐚 𝐬𝐰𝐞𝐞𝐭 𝐤𝐢𝐬𝐬 💞\n\n⚝──⭒─⭑─⭒──⚝",
        reply_to_message_id: msg.message_id
      });
    } catch (error) {
      console.error("[KISS] Telegram error:", error?.message || error);
      return bot.sendMessage(chatId, "❌ Kiss GIF পাঠানো যায়নি। একটু পরে আবার চেষ্টা করুন।", {
        reply_to_message_id: msg.message_id
      });
    }
  }
};
