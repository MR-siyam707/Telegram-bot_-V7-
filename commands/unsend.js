module.exports = {
  config: {
    name: "unsend",
    aliases: ["u", "uns", "r"],
    version: "1.6",
    author: "𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍",
    role: 0,
    description: {
      en: "Unsend bot message",
      bn: "বটের মেসেজ ডিলিট করুন"
    },
    category: "box chat"
  },

  onStart: async function ({ bot, msg }) {
    const replied = msg.reply_to_message;
    if (!replied || !replied.from || replied.from.id !== bot.botInfo?.id && !(await isBotMessage(bot, replied))) {
      return bot.sendMessage(msg.chat.id,
        "⚠️ 𝗠𝗜𝗦𝗦𝗜𝗡𝗚 𝗥𝗘𝗣𝗟𝗬\n───────────────\n» ❌ 𝗣𝗹𝗲𝗮𝘀𝗲 𝗿𝗲𝗽𝗹𝘆 𝘁𝗼 𝗮 𝗯𝗼𝘁 𝗺𝗲𝘀𝘀𝗮𝗴𝗲.\n───────────────\n» 👑 𝗕𝗢𝗧 𝗢𝗪𝗡𝗘𝗥 : 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍",
        { reply_to_message_id: msg.message_id }
      );
    }

    try {
      await bot.deleteMessage(msg.chat.id, replied.message_id);
    } catch (err) {
      console.error("Unsend Error:", err);
      await bot.sendMessage(msg.chat.id, "❌ | বটের মেসেজটি ডিলিট করা যায়নি।", {
        reply_to_message_id: msg.message_id
      });
    }
  },

  onChat: async function ({ bot, msg }) {
    if (!msg.text || !msg.reply_to_message || !msg.reply_to_message.from) return;

    const text = msg.text.toLowerCase().trim();
    const silent = [
      "u", "uns", "r", "unsend", "s", "siyam",
      "ডিলিট করো", "আনসেন্ট", "ডিলিট কর বট"
    ];

    if (!silent.includes(text)) return;
    if (!(await isBotMessage(bot, msg.reply_to_message))) return;

    try {
      await bot.deleteMessage(msg.chat.id, msg.reply_to_message.message_id);
    } catch (err) {
      console.error("Unsend Auto Error:", err);
    }
  }
};

async function isBotMessage(bot, message) {
  try {
    const me = bot.botInfo || await bot.getMe();
    return Boolean(message.from && me && message.from.id === me.id);
  } catch (err) {
    console.error("Unsend Bot Check Error:", err);
    return false;
  }
}
