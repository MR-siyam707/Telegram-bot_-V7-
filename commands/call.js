const fs = require("fs");
const path = require("path");
const config = require("../config");

const LOCKED_AUTHOR = "𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍";
const ADMIN_IDS = [...new Set([
  String(config.ownerID || ""),
  ...((config.adminIDs || []).map(String))
].filter(Boolean))];

if (!global.telegramCallReplyRoutes) global.telegramCallReplyRoutes = new Map();

function isMedia(msg) {
  return Boolean(msg && (
    msg.photo || msg.video || msg.animation || msg.audio ||
    msg.document || msg.voice || msg.video_note || msg.sticker
  ));
}

function displayName(user) {
  return [user && user.first_name, user && user.last_name].filter(Boolean).join(" ")
    || (user && user.username ? "@" + user.username : "Telegram User");
}

function safeText(value, max = 3000) {
  return String(value || "").slice(0, max);
}

module.exports = {
  name: "call",
  aliases: ["callad", "called"],
  version: "5.0.0",
  author: LOCKED_AUTHOR,
  role: 0,
  category: "support",
  shortDescription: "Send a support report to the bot admins' Telegram inbox",
  longDescription: "Send text and/or replied media directly to configured Telegram admins.",
  guide: "/call <message> — অথবা কোনো মিডিয়াতে Reply দিয়ে /call",

  execute: async (bot, msg, args = []) => {
    if (module.exports.author !== LOCKED_AUTHOR) {
      return bot.sendMessage(msg.chat.id, "» ⛔ 𝗙𝗜𝗟𝗘 𝗟𝗢𝗖𝗞𝗘𝗗\n» Author পরিবর্তন শনাক্ত হয়েছে।", {
        reply_to_message_id: msg.message_id
      });
    }

    const mediaSource = isMedia(msg) ? msg : (isMedia(msg.reply_to_message) ? msg.reply_to_message : null);
    const text = args.join(" ").trim() || safeText(msg.caption || "");
    if (!text && !mediaSource) {
      return bot.sendMessage(msg.chat.id,
        "» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑\n───────────────\n» 📌 𝗖𝗔𝗟𝗟 𝗚𝗨𝗜𝗗𝗘\n» /call আপনার মেসেজ লিখুন\n» অথবা ছবি/ভিডিও/ভয়েসে Reply দিয়ে /call লিখুন\n» চাইলে /call লিখে সরাসরি মিডিয়াও পাঠাতে পারবেন\n───────────────\n» 🧚‍♀️ 𝗡𝗜𝗝𝗛𝗨𝗠 𝗕𝗢𝗧",
        { reply_to_message_id: msg.message_id }
      );
    }

    if (!ADMIN_IDS.length) {
      return bot.sendMessage(msg.chat.id, "❌ config.js-এ Owner/Admin Telegram ID সেট করা নেই।", {
        reply_to_message_id: msg.message_id
      });
    }

    const sender = msg.from || {};
    const senderName = displayName(sender);
    const groupName = ["group", "supergroup"].includes(msg.chat.type) ? (msg.chat.title || "Telegram Group") : "PRIVATE";
    const report =
      "» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑\n" +
      "───────────────\n» 📩 𝗡𝗘𝗪 𝗖𝗔𝗟𝗟 𝗥𝗘𝗣𝗢𝗥𝗧\n" +
      "» 👤 𝗡𝗔𝗠𝗘 ➔ " + safeText(senderName, 120) + "\n" +
      "» 🆔 𝗨𝗜𝗗 ➔ " + String(sender.id || "Unknown") + "\n" +
      "» 👥 𝗖𝗛𝗔𝗧 ➔ " + safeText(groupName, 150) + "\n" +
      "» 🆔 𝗖𝗛𝗔𝗧 𝗜𝗗 ➔ " + String(msg.chat.id) + "\n" +
      "───────────────\n» 💭 𝗠𝗘𝗦𝗦𝗔𝗚𝗘\n" + safeText(text || "📎 Media attached", 2500) +
      "\n───────────────\n» ↩️ এই রিপোর্টে Reply দিলে উত্তরটি ব্যবহারকারীর কাছে যাবে।";

    let delivered = 0;
    const failures = [];

    for (const adminId of ADMIN_IDS) {
      try {
        const header = await bot.sendMessage(adminId, report, { disable_web_page_preview: true });
        global.telegramCallReplyRoutes.set(String(header.message_id), {
          userChatId: msg.chat.id,
          userId: sender.id,
          adminId: String(adminId),
          createdAt: Date.now()
        });

        if (mediaSource) {
          try {
            const copied = await bot.copyMessage(adminId, mediaSource.chat.id, mediaSource.message_id);
            global.telegramCallReplyRoutes.set(String(copied.message_id), {
              userChatId: msg.chat.id,
              userId: sender.id,
              adminId: String(adminId),
              createdAt: Date.now()
            });
          } catch (mediaError) {
            await bot.sendMessage(adminId, "⚠️ রিপোর্টের মিডিয়া কপি করা যায়নি: " + safeText(mediaError.message, 300));
          }
        }
        delivered++;
      } catch (error) {
        failures.push(String(adminId) + ": " + safeText(error.message, 180));
      }
    }

    if (!delivered) {
      return bot.sendMessage(msg.chat.id,
        "» ❌ 𝗦𝗘𝗡𝗗 𝗙𝗔𝗜𝗟𝗘𝗗\n» Admin Inbox-এ পাঠানো যায়নি।\n" +
        failures.slice(0, 3).join("\n") +
        "\n» প্রত্যেক Admin-কে আগে বটের Private Chat খুলে /start দিতে হবে।",
        { reply_to_message_id: msg.message_id }
      );
    }

    return bot.sendMessage(msg.chat.id,
      "» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑\n───────────────\n» ✅ 𝗠𝗘𝗦𝗦𝗔𝗚𝗘 𝗦𝗘𝗡𝗧\n» 💌 আপনার রিপোর্ট " + delivered + " জন Admin-এর Telegram Inbox-এ পাঠানো হয়েছে।\n» ↩️ Admin আপনার রিপোর্টে Reply করলে উত্তর এখানে পাবেন।\n───────────────\n» 🧚‍♀️ 𝗡𝗜𝗝𝗛𝗨𝗠 𝗕𝗢𝗧",
      { reply_to_message_id: msg.message_id }
    );
  },

  onChat: async ({ bot, msg }) => {
    if (!msg || !msg.from || !msg.reply_to_message) return;
    const route = global.telegramCallReplyRoutes.get(String(msg.reply_to_message.message_id));
    if (!route) return;
    if (String(msg.from.id) !== route.adminId) return;

    const isReplyMedia = isMedia(msg);
    const replyText = safeText(msg.text || msg.caption || "", 3500);
    try {
      if (replyText) {
        await bot.sendMessage(route.userChatId,
          "» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑\n───────────────\n» 📬 𝗔𝗗𝗠𝗜𝗡 𝗥𝗘𝗣𝗟𝗬\n» 💬 " + replyText + "\n───────────────\n» 🧚‍♀️ 𝗡𝗜𝗝𝗛𝗨𝗠 𝗕𝗢𝗧");
      }
      if (isReplyMedia) {
        await bot.copyMessage(route.userChatId, msg.chat.id, msg.message_id);
      }
      if (!replyText && !isReplyMedia) {
        await bot.sendMessage(route.userChatId, "» 📬 Admin একটি Reply পাঠিয়েছেন।");
      }
      await bot.sendMessage(msg.chat.id, "» ✅ উত্তর ব্যবহারকারীর কাছে পাঠানো হয়েছে。", {
        reply_to_message_id: msg.message_id
      });
    } catch (error) {
      await bot.sendMessage(msg.chat.id,
        "» ❌ উত্তর পাঠানো যায়নি: " + safeText(error.message, 250),
        { reply_to_message_id: msg.message_id }
      );
    }
  }
};
