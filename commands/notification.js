const fs = require("fs");
const path = require("path");

const DATA_DIR = path.join(__dirname, "..", "data");
const GROUPS_FILE = path.join(DATA_DIR, "notification_groups.json");
const DELAY_PER_GROUP = 250;

function readGroups() {
  try {
    if (!fs.existsSync(GROUPS_FILE)) return {};
    const data = JSON.parse(fs.readFileSync(GROUPS_FILE, "utf8"));
    return data && typeof data === "object" && !Array.isArray(data) ? data : {};
  } catch (error) {
    console.error("[NOTIFICATION] Group list read error:", error.message);
    return {};
  }
}

function saveGroups(groups) {
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(GROUPS_FILE, JSON.stringify(groups, null, 2));
  } catch (error) {
    console.error("[NOTIFICATION] Group list save error:", error.message);
  }
}

function isMediaMessage(msg) {
  return Boolean(msg && (
    msg.photo || msg.video || msg.animation || msg.audio ||
    msg.document || msg.voice || msg.video_note || msg.sticker
  ));
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

module.exports = {
  name: "notification",
  aliases: ["notify", "noti"],
  version: "1.0.0",
  author: "𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍",
  role: 2,
  category: "owner",
  shortDescription: "Send an admin notice to registered groups",
  longDescription: "Broadcasts an admin notification to groups where the bot has received messages.",
  guide: "notification <message>",

  onChat: async ({ msg }) => {
    if (!msg || !msg.chat || !["group", "supergroup"].includes(msg.chat.type)) return;
    const id = String(msg.chat.id);
    const groups = readGroups();
    const old = groups[id] || {};
    groups[id] = {
      id: msg.chat.id,
      title: msg.chat.title || old.title || "Telegram Group",
      type: msg.chat.type,
      lastSeen: Date.now()
    };
    saveGroups(groups);
  },

  execute: async (bot, msg, args = []) => {
    const chatId = msg.chat.id;
    const messageText = args.join(" ").trim();
    const reply = msg.reply_to_message;
    const sources = [];
    if (isMediaMessage(msg)) sources.push(msg);
    if (reply && isMediaMessage(reply) && reply.message_id !== msg.message_id) sources.push(reply);

    if (!messageText && sources.length === 0) {
      return bot.sendMessage(chatId,
        "» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑\n───────────────\n» ✍️ 𝗠𝗲𝘀𝘀𝗮𝗴𝗲 𝗼𝗿 𝗺𝗲𝗱𝗶𝗮 𝗻𝗲𝗲𝗱𝗲𝗱\n» ⚠️ 𝗨𝘀𝗲: /notification <message>",
        { reply_to_message_id: msg.message_id }
      );
    }

    const groups = readGroups();
    const targets = Object.values(groups);
    if (!targets.length) {
      return bot.sendMessage(chatId,
        "⚠️ এখনো কোনো গ্রুপ রেজিস্টার হয়নি। বটকে গ্রুপে মেসেজ পাওয়ার সুযোগ দিন, তারপর আবার চেষ্টা করুন।",
        { reply_to_message_id: msg.message_id }
      );
    }

    const noticeText = "» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑\n" +
      "───────────────\n» 📢 𝗔𝗱𝗺𝗶𝗻 𝗡𝗼𝘁𝗶𝗰𝗲\n───────────────\n" +
      (messageText || "» 📎 𝗔𝗱𝗺𝗶𝗻 𝗠𝗲𝗱𝗶𝗮 𝗡𝗼𝘁𝗶𝗰𝗲") +
      "\n───────────────\n» 🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧";

    await bot.sendMessage(chatId,
      "» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑\n───────────────\n» 🚀 𝗧𝗮𝗿𝗴𝗲𝘁: " +
      targets.length + " 𝗯𝗼𝘅\n» ⏳ 𝗦𝗲𝗻𝗱𝗶𝗻𝗴 𝗻𝗼𝘄...",
      { reply_to_message_id: msg.message_id }
    );

    let success = 0;
    const failures = [];
    const staleIds = [];
    const me = await bot.getMe();

    for (const group of targets) {
      const targetId = group.id;
      try {
        const member = await bot.getChatMember(targetId, me.id);
        if (member.status === "left" || member.status === "kicked") {
          staleIds.push(String(targetId));
          continue;
        }

        await bot.sendMessage(targetId, noticeText);
        for (const source of sources) {
          await bot.copyMessage(targetId, source.chat.id, source.message_id);
        }
        success++;
      } catch (error) {
        failures.push({ id: targetId, title: group.title || String(targetId), error: error.message || "Send failed" });
      }
      await sleep(DELAY_PER_GROUP);
    }

    if (staleIds.length) {
      for (const id of staleIds) delete groups[id];
      saveGroups(groups);
    }

    let result = "» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑\n───────────────\n" +
      "» ✨ 𝗦𝘂𝗰𝗰𝗲𝘀𝘀: " + success + " 𝗯𝗼𝘅\n" +
      "» ⚠️ 𝗙𝗮𝗶𝗹𝗲𝗱: " + failures.length + " 𝗯𝗼𝘅";
    if (failures.length) {
      result += "\n───────────────\n" + failures.slice(0, 10)
        .map(item => "• " + item.title + ": " + item.error).join("\n");
      if (failures.length > 10) result += "\n• এবং আরও " + (failures.length - 10) + "টি";
    }
    result += "\n───────────────\n» 🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧";

    return bot.sendMessage(chatId, result, { reply_to_message_id: msg.message_id });
  }
};
