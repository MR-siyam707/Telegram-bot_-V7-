const config = require("../config");

const SUPPORT_GROUP_ID = "-1004332907530";
const SUPPORT_CALLBACK = "botinfo:support";

function formatUptime(totalSeconds) {
  const seconds = Math.max(0, Math.floor(totalSeconds));
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainingSeconds = seconds % 60;
  return [days ? days + "d" : null, hours + "h", minutes + "m", remainingSeconds + "s"]
    .filter(Boolean).join(" ");
}

function escapeText(value) {
  return String(value || "").replace(/[&<>]/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;"
  }[char]));
}

async function getPersonLabel(bot, userId, fallbackName, fallbackUsername) {
  let name = fallbackName || "Unknown";
  let username = fallbackUsername || "";

  try {
    const chat = await bot.getChat(userId);
    name = [chat.first_name, chat.last_name].filter(Boolean).join(" ") || chat.title || name;
    username = chat.username || username;
  } catch (_) {
    // A bot may not be able to look up a user who has never started it.
  }

  const safeName = escapeText(name);
  return username
    ? '<a href="https://t.me/' + encodeURIComponent(username) + '">' + safeName + '</a>'
    : '<a href="tg://user?id=' + encodeURIComponent(String(userId)) + '">' + safeName + '</a>';
}

async function getSupportGroupUrl(bot) {
  try {
    const chat = await bot.getChat(SUPPORT_GROUP_ID);
    if (chat.username) return "https://t.me/" + chat.username;
  } catch (error) {
    console.warn("[BOTINFO] Could not read support group:", error.message);
  }
  return null;
}

module.exports = {
  name: "botinfo",
  aliases: ["botinformation", "bot_info"],
  version: "1.0.0",
  author: "SIYAM-HASAN",
  role: 0,
  countDown: 10,
  category: "system",
  shortDescription: "Show bot, owner, admin and support information",
  longDescription: "Display live bot details, owner/admin contacts, group status, uptime and useful inline buttons.",
  guide: "{pn}",

  execute: async (bot, msg) => {
    const chat = msg.chat || {};
    const chatId = chat.id;
    const now = new Date();
    const date = now.toLocaleDateString("en-GB", {
      timeZone: "Asia/Dhaka", day: "2-digit", month: "long", year: "numeric"
    });
    const time = now.toLocaleTimeString("en-GB", {
      timeZone: "Asia/Dhaka", hour: "2-digit", minute: "2-digit", second: "2-digit",
      hour12: true
    });

    let me = null;
    try {
      me = await bot.getMe();
    } catch (error) {
      console.warn("[BOTINFO] getMe failed:", error.message);
    }

    const botName = escapeText(config.botName || (me && me.first_name) || "Telegram Bot");
    const botUsername = (me && me.username) || config.botUsername || "";
    const botLink = botUsername ? "https://t.me/" + botUsername : null;
    const prefix = escapeText(config.prefix || "/");
    const commandCount = bot.commands && typeof bot.commands.size === "number"
      ? bot.commands.size : "N/A";

    let groupCount = "N/A";
    let chatType = chat.type || "unknown";
    let chatTitle = chat.title || chat.first_name || "Private Chat";
    if (["group", "supergroup"].includes(chat.type)) {
      try {
        groupCount = await bot.getChatMemberCount(chatId);
      } catch (error) {
        console.warn("[BOTINFO] Group member count unavailable:", error.message);
      }
    }

    const ownerId = config.ownerID;
    const ownerName = config.ownerName || config.author || "Bot Owner";
    const ownerUsername = config.ownerUsername || "";
    let ownerLine = escapeText(ownerName);
    if (ownerUsername) {
      ownerLine = '<a href="https://t.me/' + encodeURIComponent(ownerUsername) + '">' +
        escapeText(ownerName) + " (@" + escapeText(ownerUsername) + ")</a>";
    } else if (ownerId) {
      ownerLine = await getPersonLabel(bot, ownerId, ownerName);
    }

    const adminIds = Array.isArray(config.adminIDs) ? config.adminIDs : [];
    const uniqueAdminIds = [...new Set(adminIds.map(String).filter(Boolean))]
      .filter(id => !ownerId || id !== String(ownerId));
    const adminLines = [];
    for (const id of uniqueAdminIds.slice(0, 5)) {
      adminLines.push("• " + await getPersonLabel(bot, id, "Admin"));
    }
    const extraAdmins = Math.max(0, uniqueAdminIds.length - adminLines.length);

    const supportUrl = await getSupportGroupUrl(bot);
    const keyboard = [];
    const firstRow = [];
    if (botLink) {
      firstRow.push({ text: "➕ ADD ME TO GROUP", url: botLink + "?startgroup=true" });
    }
    firstRow.push({ text: "📚 COMMANDS", callback_data: "help:menu:0" });
    if (firstRow.length) keyboard.push(firstRow);

    keyboard.push([{
      text: "🛟 SUPPORT GROUP",
      ...(supportUrl ? { url: supportUrl } : { callback_data: SUPPORT_CALLBACK })
    }]);

    const contactRow = [];
    if (ownerUsername) {
      contactRow.push({ text: "👑 OWNER", url: "https://t.me/" + ownerUsername });
    } else if (ownerId) {
      contactRow.push({ text: "👑 OWNER", url: "tg://user?id=" + ownerId });
    }
    if (contactRow.length) keyboard.push(contactRow);

    const lines = [
      "╭━━━━━━━━━━━━━━━━━━━━╮",
      "       🤖 <b>BOT INFORMATION</b>",
      "╰━━━━━━━━━━━━━━━━━━━━╯",
      "",
      "🏷 <b>Bot:</b> " + (botLink ? '<a href="' + botLink + '">' + botName + "</a>" : botName),
      "🔗 <b>Username:</b> " + (botUsername ? "@" + escapeText(botUsername) : "Unavailable"),
      "🆔 <b>Bot ID:</b> " + (me ? me.id : "Unavailable"),
      "⚙️ <b>Prefix:</b> <code>" + prefix + "</code>",
      "📦 <b>Loaded commands:</b> " + commandCount,
      "⏳ <b>Uptime:</b> " + formatUptime(process.uptime()),
      "",
      "💬 <b>THIS CHAT</b>",
      "• <b>Name:</b> " + escapeText(chatTitle),
      "• <b>Type:</b> " + escapeText(chatType),
      "• <b>Chat ID:</b> <code>" + escapeText(chatId) + "</code>",
      "• <b>Members:</b> " + groupCount,
      "",
      "👑 <b>OWNER</b>",
      "• " + ownerLine,
      "",
      "🛡 <b>ADMINS</b>",
      ...(adminLines.length ? adminLines : ["• No additional admins configured"]),
      ...(extraAdmins ? ["• And " + extraAdmins + " more admin(s)"] : []),
      "",
      "🕒 <b>Bangladesh time:</b> " + time,
      "📅 <b>Date:</b> " + date,
      "",
      "Tap a button below for commands, support or to add the bot."
    ];

    return bot.sendMessage(chatId, lines.join("\n"), {
      reply_to_message_id: msg.message_id,
      parse_mode: "HTML",
      disable_web_page_preview: true,
      reply_markup: { inline_keyboard: keyboard }
    });
  },

  onCallbackQuery: async (bot, query) => {
    if (!query || query.data !== SUPPORT_CALLBACK) return;

    try {
      const invite = await bot.createChatInviteLink(SUPPORT_GROUP_ID, {
        name: "Bot Info Support Button"
      });
      await bot.answerCallbackQuery(query.id, { text: "Support group invite link ready." });
      if (!query.message || !query.message.chat) return;
      return bot.sendMessage(query.message.chat.id,
        "🛟 <b>SUPPORT GROUP JOIN LINK</b>\nনিচের লিংকে চাপ দিয়ে সাপোর্ট গ্রুপে যোগ দাও:\n" +
          '<a href="' + escapeText(invite.invite_link) + '">Join Support Group</a>',
        { parse_mode: "HTML", disable_web_page_preview: true }
      );
    } catch (error) {
      console.error("[BOTINFO] Support invite creation failed:", error.message);
      return bot.answerCallbackQuery(query.id, {
        text: "সাপোর্ট গ্রুপের লিংক পেতে বটকে ওই গ্রুপে Invite Users permission-সহ Admin করতে হবে।",
        show_alert: true
      });
    }
  }
};
