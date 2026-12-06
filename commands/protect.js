const fs = require("fs-extra");
const path = require("path");

const DATA_DIR = path.join(__dirname, "cache");
const DATA_FILE = path.join(DATA_DIR, "protect.json");

function readData() {
  try {
    fs.ensureDirSync(DATA_DIR);
    if (!fs.existsSync(DATA_FILE)) fs.writeJsonSync(DATA_FILE, {});
    return fs.readJsonSync(DATA_FILE);
  } catch (_) {
    return {};
  }
}

function writeData(data) {
  fs.ensureDirSync(DATA_DIR);
  fs.writeJsonSync(DATA_FILE, data, { spaces: 2 });
}

async function isGroupAdmin(bot, chatId, userId) {
  try {
    const member = await bot.getChatMember(chatId, userId);
    return member.status === "creator" || member.status === "administrator";
  } catch (_) {
    return false;
  }
}

module.exports = {
  config: {
    name: "protect",
    version: "3.1",
    author: "𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍",
    countDown: 1,
    role: 1,
    category: "group",
    description: "Protect the Telegram group title from unauthorized changes.",
    guide: "{pn} on/off"
  },

  onStart: async function ({ bot, msg, args }) {
    const chatId = msg.chat.id;
    if (msg.chat.type !== "group" && msg.chat.type !== "supergroup") {
      return bot.sendMessage(chatId, "» ⚠️ এই কমান্ডটি শুধু গ্রুপে ব্যবহার করা যাবে।", {
        reply_to_message_id: msg.message_id
      });
    }

    if (!await isGroupAdmin(bot, chatId, msg.from.id)) {
      return bot.sendMessage(chatId, "» ❌ শুধু গ্রুপ অ্যাডমিন Protect চালু বা বন্ধ করতে পারবেন।", {
        reply_to_message_id: msg.message_id
      });
    }

    const action = (args[0] || "").toLowerCase();
    const data = readData();

    if (action === "on") {
      const chat = await bot.getChat(chatId);
      data[String(chatId)] = {
        enabled: true,
        title: chat.title || "",
        warnings: {}
      };
      writeData(data);
      return bot.sendMessage(
        chatId,
        "» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑\n───────────────\n» 🛡️ 𝗣𝗥𝗢𝗧𝗘𝗖𝗧 𝗘𝗡𝗔𝗕𝗟𝗘𝗗\n» 🔒 𝗚𝗿𝗼𝘂𝗽 𝗧𝗶𝘁𝗹𝗲 𝗟𝗼𝗰𝗸𝗲𝗱\n» ⚠️ নাম পরিবর্তন করলে Warning\n» 🚪 দ্বিতীয়বার পরিবর্তন করলে Kick\n───────────────\n» 🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧",
        { reply_to_message_id: msg.message_id }
      );
    }

    if (action === "off") {
      delete data[String(chatId)];
      writeData(data);
      return bot.sendMessage(
        chatId,
        "» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑\n───────────────\n» 🔓 𝗣𝗥𝗢𝗧𝗘𝗖𝗧 𝗗𝗜𝗦𝗔𝗕𝗟𝗘𝗗\n» 💥 𝗚𝗿𝗼𝘂𝗽 𝗧𝗶𝘁𝗹𝗲 𝗟𝗼𝗰𝗸 𝗢𝗙𝗙\n───────────────\n» 🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧",
        { reply_to_message_id: msg.message_id }
      );
    }

    return bot.sendMessage(
      chatId,
      "» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑\n───────────────\n» ⚠️ 𝗨𝗦𝗔𝗚𝗘\n» 📌 /protect on\n» 📌 /protect off\n───────────────\n» 🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧",
      { reply_to_message_id: msg.message_id }
    );
  },

  onChat: async function ({ bot, msg }) {
    if (!msg || !msg.chat || !msg.from) return;
    if (msg.chat.type !== "group" && msg.chat.type !== "supergroup") return;
    if (!msg.new_chat_title) return;

    const chatId = msg.chat.id;
    const actorId = msg.from.id;
    const data = readData();
    const protect = data[String(chatId)];
    if (!protect || !protect.enabled) return;

    if (actorId === (bot.botInfo && bot.botInfo.id)) return;
    if (await isGroupAdmin(bot, chatId, actorId)) {
      protect.title = msg.new_chat_title;
      writeData(data);
      return;
    }

    try {
      const botMember = await bot.getChatMember(chatId, bot.botInfo.id);
      if (botMember.status !== "administrator" && botMember.status !== "creator") return;
      await bot.setChatTitle(chatId, protect.title || "");
    } catch (error) {
      console.error("[Protect Restore Title Error]:", error.message);
      return;
    }

    const userKey = String(actorId);
    if (!protect.warnings) protect.warnings = {};

    if (!protect.warnings[userKey]) {
      protect.warnings[userKey] = true;
      writeData(data);
      const name = [msg.from.first_name, msg.from.last_name].filter(Boolean).join(" ") || "User";
      return bot.sendMessage(
        chatId,
        `» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑\n───────────────\n» 👤 𝗨𝘀𝗲𝗿: ${name}\n» ⚠️ 𝗪𝗔𝗥𝗡𝗜𝗡𝗚\n» 🚫 গ্রুপের নাম পরিবর্তন করা নিষেধ।\n» 📛 আবার পরিবর্তন করলে গ্রুপ থেকে Kick করা হবে।\n───────────────\n» 🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`,
        { reply_to_message_id: msg.message_id }
      );
    }

    try {
      await bot.banChatMember(chatId, actorId);
      await bot.unbanChatMember(chatId, actorId, { only_if_banned: true });
      const name = [msg.from.first_name, msg.from.last_name].filter(Boolean).join(" ") || "User";
      await bot.sendMessage(
        chatId,
        `» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑\n───────────────\n» 👤 𝗨𝘀𝗲𝗿: ${name}\n» 🚫 দ্বিতীয়বার গ্রুপের নাম পরিবর্তন করায়\n» 👢 গ্রুপ থেকে Kick করা হয়েছে।\n───────────────\n» 🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`,
        { reply_to_message_id: msg.message_id }
      );
    } catch (error) {
      console.error("[Protect Kick Error]:", error.message);
      await bot.sendMessage(chatId, "» ❌ Kick করা যায়নি। বটকে গ্রুপে Ban Users permission দিন।");
    }
  }
};
