module.exports = {
  config: {
    name: "tid",
    version: "1.2",
    author: "𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍",
    role: 0,
    description: {
      en: "View the Telegram chat ID of this chat",
      bn: "এই Telegram চ্যাটের আইডি দেখুন"
    },
    category: "box chat"
  },

  onStart: async function ({ bot, msg }) {
    await bot.sendMessage(msg.chat.id, String(msg.chat.id), {
      reply_to_message_id: msg.message_id
    });
  }
};
