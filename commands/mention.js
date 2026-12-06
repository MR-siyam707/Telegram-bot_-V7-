const config = require("../config");

if (!global.activeMentions) global.activeMentions = new Map();

const MAX_COUNT = 5;
const DELAY_MS = 2000;
const ADMIN_IDS = new Set([
  String(config.ownerID || ""),
  ...((config.adminIDs || []).map(String))
].filter(Boolean));

function escapeHtml(value) {
  return String(value || "").replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[char]));
}

async function isAuthorized(bot, msg) {
  const userId = String(msg.from && msg.from.id || "");
  if (ADMIN_IDS.has(userId)) return true;
  if (!["group", "supergroup"].includes(msg.chat.type)) return false;
  try {
    const member = await bot.getChatMember(msg.chat.id, msg.from.id);
    return member.status === "creator" || member.status === "administrator";
  } catch (_) {
    return false;
  }
}

function getEntityUsername(msg) {
  const source = String(msg.text || msg.caption || "");
  const entities = [
    ...(Array.isArray(msg.entities) ? msg.entities : []),
    ...(Array.isArray(msg.caption_entities) ? msg.caption_entities : [])
  ];
  const entity = entities.find(item => item.type === "mention");
  if (!entity) return null;
  const value = source.slice(entity.offset, entity.offset + entity.length);
  return /^@[A-Za-z0-9_]{5,32}$/.test(value) ? value : null;
}

async function resolveTarget(bot, msg, args) {
  const repliedUser = msg.reply_to_message && msg.reply_to_message.from;
  if (repliedUser && !repliedUser.is_bot) {
    const name = [repliedUser.first_name, repliedUser.last_name].filter(Boolean).join(" ") || repliedUser.username || "Telegram User";
    return { id: repliedUser.id, name };
  }

  const entities = [
    ...(Array.isArray(msg.entities) ? msg.entities : []),
    ...(Array.isArray(msg.caption_entities) ? msg.caption_entities : [])
  ];
  const textMention = entities.find(item => item.type === "text_mention" && item.user);
  if (textMention && !textMention.user.is_bot) {
    const user = textMention.user;
    return {
      id: user.id,
      name: [user.first_name, user.last_name].filter(Boolean).join(" ") || user.username || "Telegram User"
    };
  }

  const username = getEntityUsername(msg) || args.find(value => /^@[A-Za-z0-9_]{5,32}$/.test(value));
  if (username) return { username: username.slice(1), name: username };

  const numericId = args.find(value => /^\d+$/.test(value));
  if (numericId) {
    try {
      const member = await bot.getChatMember(msg.chat.id, Number(numericId));
      const user = member.user;
      return {
        id: user.id,
        name: [user.first_name, user.last_name].filter(Boolean).join(" ") || user.username || "Telegram User"
      };
    } catch (_) {
      return null;
    }
  }
  return null;
}

function makeMention(target) {
  if (target.id) {
    return '<a href="tg://user?id=' + target.id + '">' + escapeHtml(target.name) + '</a>';
  }
  return '<a href="https://t.me/' + encodeURIComponent(target.username) + '">' + escapeHtml(target.name) + '</a>';
}

module.exports = {
  name: "mention",
  version: "1.0.0",
  role: 2,
  author: "𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍",
  category: "group",
  shortDescription: "Mention a group member with a stop option",
  longDescription: "Telegram-compatible repeated mention command.",
  guide: "/mention [count] (reply to a user / @username / user ID) অথবা /mention off",

  execute: async (bot, msg, args = []) => {
    const chatId = msg.chat.id;
    const commandArgs = Array.isArray(args) ? args.map(String) : [];

    if (!await isAuthorized(bot, msg)) {
      return bot.sendMessage(chatId, "❌ এই কমান্ডটি শুধু গ্রুপ অ্যাডমিন ব্যবহার করতে পারবেন।", {
        reply_to_message_id: msg.message_id
      });
    }

    if (commandArgs[0] && commandArgs[0].toLowerCase() === "off") {
      if (global.activeMentions.has(chatId)) {
        global.activeMentions.get(chatId).stopped = true;
        global.activeMentions.delete(chatId);
        return bot.sendMessage(chatId, "✅ মেনশন বন্ধ করা হয়েছে।", {
          reply_to_message_id: msg.message_id
        });
      }
      return bot.sendMessage(chatId, "ℹ️ এই চ্যাটে কোনো মেনশন চালু নেই।", {
        reply_to_message_id: msg.message_id
      });
    }

    if (!["group", "supergroup"].includes(msg.chat.type)) {
      return bot.sendMessage(chatId, "❌ এই কমান্ডটি শুধু গ্রুপে ব্যবহার করা যাবে।", {
        reply_to_message_id: msg.message_id
      });
    }

    if (commandArgs.some(value => value.toLowerCase() === "everyone")) {
      return bot.sendMessage(chatId,
        "ℹ️ Telegram Bot API দিয়ে গ্রুপের সব সদস্যকে একসঙ্গে শনাক্ত করে আলাদা মেনশন করা যায় না। কাউকে মেনশন করতে তার মেসেজে Reply দিন অথবা @username ব্যবহার করুন।",
        { reply_to_message_id: msg.message_id }
      );
    }

    let count = 1;
    if (commandArgs[0] && /^\d+$/.test(commandArgs[0]) && Number(commandArgs[0]) <= 100) {
      count = Math.max(1, Math.min(MAX_COUNT, Number(commandArgs.shift())));
    }

    const target = await resolveTarget(bot, msg, commandArgs);
    if (!target) {
      return bot.sendMessage(chatId,
        "❌ ইউজার শনাক্ত করা যায়নি। ওই ব্যক্তির মেসেজে Reply দিয়ে /mention লিখুন, অথবা /mention 3 @username ব্যবহার করুন।",
        { reply_to_message_id: msg.message_id }
      );
    }

    const session = { stopped: false };
    global.activeMentions.set(chatId, session);
    const mention = makeMention(target);
    const lines = [
      mention + "\nচ্যাটে আপনাকে খোঁজা হচ্ছে! 👋",
      mention + "\nএকটু এখানে আসুন! 🔔",
      mention + "\nআপনার জন্য মেসেজ আছে! ✨"
    ];

    for (let index = 0; index < count; index++) {
      if (session.stopped || global.activeMentions.get(chatId) !== session) break;
      try {
        await bot.sendMessage(chatId, lines[Math.floor(Math.random() * lines.length)], {
          parse_mode: "HTML",
          reply_to_message_id: msg.message_id,
          disable_web_page_preview: true
        });
      } catch (error) {
        console.warn("[MENTION] Send failed:", error.message || error);
        break;
      }
      if (index < count - 1) {
        await new Promise(resolve => setTimeout(resolve, DELAY_MS));
      }
    }

    if (global.activeMentions.get(chatId) === session) {
      global.activeMentions.delete(chatId);
    }
  }
};
