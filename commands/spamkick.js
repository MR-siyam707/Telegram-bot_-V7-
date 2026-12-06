const spamGroups = global.telegramSpamKickGroups || (global.telegramSpamKickGroups = new Map());
const messageWindows = global.telegramSpamKickWindows || (global.telegramSpamKickWindows = new Map());

const TIME_LIMIT = 80 * 1000;
const MESSAGE_LIMIT = 14;

async function isGroupAdmin(bot, chatId, userId) {
  const member = await bot.getChatMember(chatId, userId);
  return member.status === "creator" || member.status === "administrator";
}

module.exports = {
  config: {
    name: "spamkick",
    aliases: ["antispamkick"],
    version: "1.0.0",
    role: 0,
    author: "𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍",
    description: {
      en: "Automatically remove users who send too many messages in a group"
    },
    category: "group",
    guide: {
      en: "/spamkick on — enable; /spamkick off — disable; /spamkick settings — show settings"
    },
    countDown: 5
  },

  onStart: async function ({ bot, msg, args }) {
    const chatId = msg.chat.id;
    const userId = msg.from && msg.from.id;

    if (!["group", "supergroup"].includes(msg.chat.type)) {
      return bot.sendMessage(chatId, "এই কমান্ডটি শুধু গ্রুপে ব্যবহার করা যাবে।", {
        reply_to_message_id: msg.message_id
      });
    }

    try {
      if (!await isGroupAdmin(bot, chatId, userId)) {
        return bot.sendMessage(chatId, "শুধু গ্রুপ অ্যাডমিনরা Spam Kick চালু বা বন্ধ করতে পারবেন।", {
          reply_to_message_id: msg.message_id
        });
      }

      const action = String(args[0] || "settings").toLowerCase();

      if (action === "on") {
        spamGroups.set(String(chatId), true);
        messageWindows.delete(String(chatId));
        return bot.sendMessage(chatId, "✅ এই গ্রুপে Spam Kick চালু হয়েছে।\n৮০ সেকেন্ডে ১৪টির বেশি মেসেজ পাঠালে সদস্যকে সরানো হবে।", {
          reply_to_message_id: msg.message_id
        });
      }

      if (action === "off") {
        spamGroups.delete(String(chatId));
        messageWindows.delete(String(chatId));
        return bot.sendMessage(chatId, "⏸️ এই গ্রুপে Spam Kick বন্ধ করা হয়েছে।", {
          reply_to_message_id: msg.message_id
        });
      }

      return bot.sendMessage(chatId,
        `🛡️ Spam Kick Settings\n\nStatus: ${spamGroups.has(String(chatId)) ? "ON" : "OFF"}\nLimit: ${MESSAGE_LIMIT + 1} messages\nTime: 80 seconds\n\nচালু: /spamkick on\nবন্ধ: /spamkick off`,
        { reply_to_message_id: msg.message_id }
      );
    } catch (error) {
      console.error("[spamkick settings]", error);
      return bot.sendMessage(chatId, "❌ গ্রুপ অ্যাডমিন তথ্য যাচাই করা যায়নি। বটকে গ্রুপে রাখুন এবং প্রয়োজনীয় Admin permission দিন।", {
        reply_to_message_id: msg.message_id
      });
    }
  },

  onChat: async function ({ bot, msg }) {
    if (!msg || !msg.chat || !msg.from) return;
    if (!["group", "supergroup"].includes(msg.chat.type)) return;

    const chatKey = String(msg.chat.id);
    if (!spamGroups.get(chatKey)) return;

    // কমান্ড, সার্ভিস মেসেজ এবং বটের নিজের মেসেজ গণনা করা হবে না।
    if (msg.from.is_bot || (msg.text && msg.text.startsWith("/"))) return;
    if (msg.new_chat_members || msg.left_chat_member) return;

    const userKey = String(msg.from.id);
    const windowKey = chatKey + ":" + userKey;
    const now = Date.now();

    try {
      // গ্রুপ অ্যাডমিন বা মালিককে কখনো অটো-রিমুভ করা হবে না।
      if (await isGroupAdmin(bot, msg.chat.id, msg.from.id)) {
        messageWindows.delete(windowKey);
        return;
      }

      let record = messageWindows.get(windowKey);
      if (!record || now - record.startedAt >= TIME_LIMIT) {
        record = { count: 1, startedAt: now, removing: false };
        messageWindows.set(windowKey, record);
        return;
      }

      record.count += 1;
      if (record.count <= MESSAGE_LIMIT || record.removing) return;

      record.removing = true;
      messageWindows.set(windowKey, record);

      const botMember = await bot.getChatMember(msg.chat.id, (await bot.getMe()).id);
      if (botMember.status !== "administrator" && botMember.status !== "creator") {
        console.warn("[spamkick] Bot is not a group administrator.");
        messageWindows.delete(windowKey);
        return;
      }

      const permissions = botMember.can_restrict_members;
      if (botMember.status !== "creator" && !permissions) {
        console.warn("[spamkick] Bot lacks permission to restrict members.");
        messageWindows.delete(windowKey);
        return;
      }

      await bot.banChatMember(msg.chat.id, msg.from.id);
      await bot.unbanChatMember(msg.chat.id, msg.from.id, { only_if_banned: true });

      const displayName = [msg.from.first_name, msg.from.last_name].filter(Boolean).join(" ") || "Unknown";
      await bot.sendMessage(msg.chat.id,
        `🚫 ${displayName} স্প্যাম করার কারণে গ্রুপ থেকে সরানো হয়েছে।\n🆔 User ID: ${msg.from.id}`,
        { reply_to_message_id: msg.message_id }
      );
    } catch (error) {
      console.error("[spamkick moderation]", error);
      messageWindows.delete(windowKey);
    }
  }
};
