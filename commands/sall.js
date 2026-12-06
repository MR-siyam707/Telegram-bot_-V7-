const config = require("../config");

const ADMIN_IDS = new Set([
  String(config.ownerID || ""),
  ...(config.adminIDs || []).map(String)
]);

module.exports = {
  name: "sall",
  aliases: ["sball"],
  version: "1.0.0",
  author: "𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍",
  role: 2,
  category: "admin",
  description: "Delete tracked recent group messages or only the bot's messages",

  execute: async (bot, msg) => {
    const chat = msg.chat;
    const senderId = String(msg.from && msg.from.id || "");
    if (!ADMIN_IDS.has(senderId)) {
      return bot.sendMessage(chat.id, "⛔ এই কমান্ড শুধু Owner/Admin ব্যবহার করতে পারবেন।", {
        reply_to_message_id: msg.message_id
      });
    }

    if (!chat || !["group", "supergroup"].includes(chat.type)) {
      return bot.sendMessage(chat.id, "⚠️ এই কমান্ডটি শুধু Group-এ ব্যবহার করা যাবে।");
    }

    if (!global.sallTracker || typeof global.sallTracker.get !== "function") {
      return bot.sendMessage(chat.id, "❌ Message tracker চালু নেই। Bot restart করে আবার চেষ্টা করুন.");
    }

    const firstToken = String(msg.text || msg.caption || "").trim().split(/\s+/)[0].toLowerCase();
    const botOnly = firstToken.includes("sball");
    const mode = botOnly ? "bot" : "all";
    const targets = global.sallTracker.get(chat.id, mode);

    if (!targets.length) {
      return bot.sendMessage(chat.id, botOnly
        ? "ℹ️ এই Group-এ বটের ট্র্যাক করা সাম্প্রতিক কোনো মেসেজ নেই।"
        : "ℹ️ এই Group-এ ট্র্যাক করা সাম্প্রতিক কোনো মেসেজ নেই।", {
          reply_to_message_id: msg.message_id
        });
    }

    let deleted = 0;
    let failed = 0;

    // Small batches help avoid Telegram API flood limits.
    for (let i = 0; i < targets.length; i += 8) {
      const batch = targets.slice(i, i + 8);
      const results = await Promise.all(batch.map(async item => {
        try {
          await bot.deleteMessage(chat.id, item.message_id);
          global.sallTracker.remove(chat.id, item.message_id);
          return true;
        } catch (error) {
          console.error("[SALL Delete Error]", chat.id, item.message_id, error.message);
          return false;
        }
      }));
      for (const success of results) {
        if (success) deleted++;
        else failed++;
      }
    }

    const label = botOnly ? "শুধু বটের মেসেজ" : "বট ও মেম্বারদের ট্র্যাক করা মেসেজ";
    const summary = [
      "🧹 𝐌𝐄𝐒𝐒𝐀𝐆𝐄 𝐂𝐋𝐄𝐀𝐍𝐔𝐏 𝐂𝐎𝐌𝐏𝐋𝐄𝐓𝐄",
      "━━━━━━━━━━━━━━━━",
      "📌 Mode: " + label,
      "✅ Deleted: " + deleted,
      "⚠️ Failed: " + failed,
      "━━━━━━━━━━━━━━━━"
    ].join("\n");

    return bot.sendMessage(chat.id, summary, {
      reply_to_message_id: msg.message_id
    });
  }
};
