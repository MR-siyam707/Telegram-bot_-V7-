const userCooldown = new Map();

module.exports = (bot) => {
  bot.on('message', async (msg) => {
    if (!msg || !msg.chat || !msg.from) return;
    if (msg.chat.type === 'private') return;

    const userId = msg.from.id;
    const chatId = msg.chat.id;
    // Never delete slash commands: Telegram group commands must remain visible and usable.
    if (typeof msg.text === 'string' && /^\\/[a-z0-9_]+(?:@[a-z0-9_]+)?(?:\\s|$)/i.test(msg.text.trim())) return;
    const currentTime = Date.now();

    if (!userCooldown.has(chatId)) {
      userCooldown.set(chatId, new Map());
    }

    const chatMap = userCooldown.get(chatId);
    const lastTime = chatMap.get(userId) || 0;

    if (currentTime - lastTime < 1500) { 
      try {
        await bot.deleteMessage(chatId, msg.message_id);
      } catch (e) {}
      return;
    }

    chatMap.set(userId, currentTime);
  });
};
