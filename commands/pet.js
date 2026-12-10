const axios = require("axios");

module.exports = {
  config: {
    name: "pet",
    aliases: ["petpet"],
    version: "1.1",
    author: "𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍",
    countDown: 5,
    role: 0,
    shortDescription: "Pet a user",
    longDescription: "Generates a pet GIF for a tagged or replied Telegram user.",
    category: "fun",
    guide: "/pet (reply to a user's message)"
  },

  onStart: async ({ bot, msg, args = [] }) => {
    const chatId = msg.chat.id;
    let target = msg.reply_to_message && msg.reply_to_message.from
      ? msg.reply_to_message.from
      : null;

    if (!target) {
      const entities = msg.entities || [];
      const text = msg.text || "";
      const mention = entities.find(entity => entity.type === "text_mention" && entity.user);
      if (mention && mention.user) target = mention.user;
      if (!target) {
        const username = text.match(/@([a-zA-Z0-9_]{5,})/)?.[1] ||
          args.find(arg => /^@[a-zA-Z0-9_]{5,}$/.test(arg))?.slice(1);
        if (username) target = await bot.getChat("@" + username);
      }
    }

    if (!target || !target.id) {
      return bot.sendMessage(chatId,
        "» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑\n───────────────\n» ⚠️ যাকে পেট করতে চান তাকে @মেনশন করুন অথবা তার মেসেজে রিপ্লাই দিন!\n───────────────\n» 🧚‍♀️ ‿𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧",
        { reply_to_message_id: msg.message_id }
      );
    }

    try {
      const photos = await bot.getUserProfilePhotos(target.id, { limit: 1 });
      if (!photos || !photos.total_count || !photos.photos || !photos.photos[0] || !photos.photos[0].length) {
        throw new Error("Target profile picture is unavailable");
      }
      const photo = photos.photos[0][photos.photos[0].length - 1];
      const avatarUrl = await bot.getFileLink(photo.file_id);
      const petUrl = "https://api.popcat.xyz/pet?image=" + encodeURIComponent(avatarUrl);
      const response = await axios.get(petUrl, {
        responseType: "arraybuffer",
        timeout: 30000,
        maxContentLength: 12 * 1024 * 1024,
        headers: { "User-Agent": "Mozilla/5.0" }
      });
      const gif = Buffer.from(response.data);
      const type = String(response.headers["content-type"] || "").toLowerCase();
      if (!gif.length || type.includes("text/html") || type.includes("application/json")) {
        throw new Error("Pet GIF API returned invalid data");
      }
      const name = [target.first_name, target.last_name].filter(Boolean).join(" ") || target.username || "User";
      return bot.sendAnimation(chatId, gif, {
        caption: `» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑
───────────────
» 🐾 𝗣𝗘𝗧 𝗣𝗘𝗧
» 🐱 ${name}-কে কিউট একটা আদর দেওয়া হলো!
───────────────
» 🧚‍♀️ ‿𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`,
        reply_to_message_id: msg.message_id
      });
    } catch (error) {
      console.error("[PET] Telegram command error:", error.message);
      return bot.sendMessage(chatId,
        "» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑\n───────────────\n» ⚠️ পেট GIF তৈরি করতে সমস্যা হয়েছে!\n» 🔁 পরে আবার চেষ্টা করুন\n───────────────\n» 🧚‍♀️ ‿𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧",
        { reply_to_message_id: msg.message_id }
      );
    }
  }
};
