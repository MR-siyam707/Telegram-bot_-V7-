module.exports = {
  config: {
    name: "delete",
    aliases: ["del"],
    version: "1.0.0",
    author: "𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍",
    role: 1,
    category: "admin",
    shortDescription: "Delete a replied-to group message",
    countDown: 3
  },
  onStart: async ({ bot, msg }) => {
    const chatId = msg.chat.id;
    if (!msg.reply_to_message) {
      return bot.sendMessage(chatId, "⚠️ যে মেসেজটি ডিলিট করতে চাও, সেটিতে Reply করে /delete লিখো।", {
        reply_to_message_id: msg.message_id
      });
    }
    try {
      await bot.deleteMessage(chatId, msg.reply_to_message.message_id);
      return bot.deleteMessage(chatId, msg.message_id).catch(() => {});
    } catch (error) {
      console.error("[DELETE]", error.message);
      return bot.sendMessage(chatId, "❌ মেসেজটি ডিলিট করা যায়নি। Bot-কে group admin করে Delete messages permission দিন।", {
        reply_to_message_id: msg.message_id
      });
    }
  }
};
