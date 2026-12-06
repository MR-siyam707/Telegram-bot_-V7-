const moment = require("moment-timezone");
const config = require("../config");

const ADMIN_IDS = [...new Set([
  String(config.ownerID || ""),
  ...(config.adminIDs || []).map(String)
].filter(id => /^\d+$/.test(id)))];

function dateTime() {
  return moment().tz("Asia/Dhaka").format("DD/MM/YYYY hh:mm:ss A");
}

function userLabel(user) {
  if (!user) return "Unknown";
  const name = [user.first_name, user.last_name].filter(Boolean).join(" ") || "Unknown";
  return name + " (UID: " + user.id + ")" + (user.username ? " @" + user.username : "");
}

function chatLabel(chat) {
  return (chat && chat.title) || (chat && chat.username ? "@" + chat.username : "Unknown Chat");
}

module.exports = (bot) => {
  async function notifyAdmins(text) {
    if (!ADMIN_IDS.length) {
      console.error("[BotLogger] No valid owner/admin IDs configured.");
      return;
    }
    await Promise.all(ADMIN_IDS.map(async id => {
      try {
        await bot.sendMessage(id, text, { disable_web_page_preview: true });
      } catch (error) {
        console.error("[BotLogger] Could not DM admin " + id + ": " + error.message);
      }
    }));
  }

  function makeLog(title, chat, lines = []) {
    return [
      "👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑",
      "━━━━━━━━━━━━━━━━",
      title,
      "📌 Group: " + chatLabel(chat),
      "🆔 Group ID: " + (chat ? chat.id : "Unknown"),
      ...lines,
      "🕒 Dhaka: " + dateTime(),
      "━━━━━━━━━━━━━━━━",
      "🧚‍♀️ 𝐍𝐈𝐉𝐇𝐔𝐌 𝐂𝐇𝐀𝐓𝐁𝐎𝐓"
    ].join("\n");
  }

  // Bot added, removed, or its group permissions/status changed.
  bot.on("my_chat_member", async update => {
    try {
      if (!update || !update.chat || !update.new_chat_member) return;
      const oldMember = update.old_chat_member || {};
      const newMember = update.new_chat_member;
      const oldStatus = oldMember.status || "unknown";
      const newStatus = newMember.status || "unknown";
      const actor = userLabel(update.from);
      const botUser = userLabel(newMember.user);

      let title;
      if (["member", "administrator"].includes(newStatus) &&
          ["left", "kicked"].includes(oldStatus)) {
        title = "🚨 TELEGRAM BOT ADDED TO GROUP";
      } else if (["left", "kicked"].includes(newStatus) &&
                 ["member", "administrator", "restricted"].includes(oldStatus)) {
        title = newStatus === "kicked" ? "⛔ TELEGRAM BOT REMOVED/KICKED" : "⚠️ TELEGRAM BOT LEFT GROUP";
      } else {
        title = "🔧 TELEGRAM BOT STATUS / PERMISSION UPDATED";
      }

      const lines = [
        "👤 Action By: " + actor,
        "🤖 Bot: " + botUser,
        "📍 Old Status: " + oldStatus,
        "📍 New Status: " + newStatus
      ];
      if (newMember.can_manage_chat !== undefined) lines.push("🛡 Manage Chat: " + (newMember.can_manage_chat ? "YES" : "NO"));
      if (newMember.can_invite_users !== undefined) lines.push("🔗 Invite Users: " + (newMember.can_invite_users ? "YES" : "NO"));
      if (newMember.can_delete_messages !== undefined) lines.push("🗑 Delete Messages: " + (newMember.can_delete_messages ? "YES" : "NO"));

      await notifyAdmins(makeLog(title, update.chat, lines));
    } catch (error) {
      console.error("[BotLogger my_chat_member Error]:", error.message);
    }
  });

  // Group member promotions, demotions, restrictions, or membership changes.
  bot.on("chat_member", async update => {
    try {
      if (!update || !update.chat || !update.new_chat_member) return;
      const oldMember = update.old_chat_member || {};
      const newMember = update.new_chat_member;
      const oldStatus = oldMember.status || "unknown";
      const newStatus = newMember.status || "unknown";
      if (oldStatus === newStatus &&
          JSON.stringify(oldMember) === JSON.stringify(newMember)) return;

      await notifyAdmins(makeLog("👥 GROUP MEMBER / ADMIN STATUS CHANGED", update.chat, [
        "👤 Changed By: " + userLabel(update.from),
        "🎯 Target: " + userLabel(newMember.user),
        "📍 Old Status: " + oldStatus,
        "📍 New Status: " + newStatus
      ]));
    } catch (error) {
      console.error("[BotLogger chat_member Error]:", error.message);
    }
  });

  // Telegram service messages: group title updates and new members.
  bot.on("message", async msg => {
    try {
      if (!msg || !msg.chat || !msg.chat.title) return;

      if (msg.new_chat_title) {
        await notifyAdmins(makeLog("✏️ TELEGRAM GROUP TITLE CHANGED", msg.chat, [
          "👤 Changed By: " + userLabel(msg.from),
          "📝 New Group Title: " + msg.new_chat_title
        ]));
      }

      if (Array.isArray(msg.new_chat_members) && msg.new_chat_members.length) {
        const joined = msg.new_chat_members.filter(user => !user.is_bot || String(user.id) !== String(config.botId || ""));
        if (joined.length) {
          await notifyAdmins(makeLog("➕ NEW MEMBER(S) JOINED GROUP", msg.chat, [
            "👥 Joined: " + joined.map(userLabel).join("\n")
          ]));
        }
      }
    } catch (error) {
      console.error("[BotLogger message Error]:", error.message);
    }
  });

  console.log("[BotLogger] Telegram admin inbox event logger loaded.");
};
