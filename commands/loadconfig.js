const config = require("../config");

module.exports = {
  name: "loadconfig",
  aliases: ["loadcf"],
  version: "1.4",
  author: "𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍",
  countDown: 5,
  role: 2,
  shortDescription: "Load again config of bot",
  longDescription: "বটের কনফিগারেশন ফাইল রিস্টার্ট ছাড়া পুনরায় লোড করুন",
  category: "owner",
  guide: "/loadconfig অথবা /loadcf",

  execute: async (bot, msg) => {
    try {
      const configPath = require.resolve("../config");
      delete require.cache[configPath];

      const freshConfig = require("../config");

      // Preserve the original exported object so modules holding its reference
      // continue to see the refreshed settings.
      for (const key of Object.keys(config)) {
        delete config[key];
      }
      Object.assign(config, freshConfig);

      return bot.sendMessage(msg.chat.id,
`» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑
───────────────
» ⚙️ বটের কনফিগারেশন
» 👑 সফলভাবে রিলোড
» ⏳ করা হয়েছে
───────────────
» 🧚‍♀️ ‿𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`,
        { reply_to_message_id: msg.message_id }
      );
    } catch (error) {
      console.error("[LOADCONFIG] Reload failed:", error);
      return bot.sendMessage(msg.chat.id,
        "❌ কনফিগারেশন রিলোড করা যায়নি। Console log পরীক্ষা করুন।",
        { reply_to_message_id: msg.message_id }
      );
    }
  }
};
