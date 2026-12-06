const moment = require("moment-timezone");

// Replace these demo values with your real Telegram IDs.
const SUPPORT_GROUP_ID = "-1001234567890"; // এখানে টেলিগ্রাম গ্রুপ আইডি বসাও
const ADMIN_USER_ID = "123456789"; // এখানে অ্যাডমিনের টেলিগ্রাম ইউজার আইডি বসাও

function getTargetUser(msg) {
  if (msg.reply_to_message && msg.reply_to_message.from) {
    return msg.reply_to_message.from;
  }

  const entities = [
    ...(msg.entities || []),
    ...(msg.caption_entities || [])
  ];

  const mention = entities.find(entity => entity.type === "text_mention" && entity.user);
  if (mention) return mention.user;

  return null;
}

function getRuntime() {
  const uptime = Math.floor(process.uptime());
  const hours = Math.floor(uptime / 3600);
  const minutes = Math.floor((uptime % 3600) / 60);
  const seconds = uptime % 60;
  return `${hours}h ${minutes}m ${seconds}s`;
}

function makeCard(title, user, details, time, date, uptime) {
  const top = `╔═══════════════╗
       👑 𝗦𝗜𝗬𝗔𝗠 𝗛𝗔𝗦𝗔𝗡 👑
╚═══════════════╝`;

  const bottom = `╔══════════════╗
       👑 𝗡𝗜𝗝𝗛𝗨𝗠 𝗕𝗢𝗧 👑
╚══════════════╝`;

  return `${top}

${title}

👤 নাম : ${user.first_name || "Unknown"}
🆔 Telegram ID : ${user.id}

${details}

━━━━━━━━━━━━━━━━━━
⏰ সময় : ${time}
📅 তারিখ : ${date}
🚀 Bot Uptime : ${uptime}
━━━━━━━━━━━━━━━━━━

${bottom}`;
}

module.exports = {
  config: {
    name: "supportgc",
    aliases: ["supportbox"],
    version: "3.1",
    author: "𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍",
    role: 0,
    shortDescription: {
      en: "Invite a mentioned user to the support group"
    },
    longDescription: {
      en: "Invite a replied-to or text-mentioned Telegram user to the support group"
    },
    category: "support",
    guide: {
      en: "/supportgc (reply to a user's message or use a Telegram text mention)"
    }
  },

  onStart: async function ({ bot, msg }) {
    const now = moment.tz("Asia/Dhaka");
    const time = now.format("hh:mm:ss A");
    const date = now.format("DD/MM/YYYY");
    const uptime = getRuntime();

    if (!/^-[0-9]+$/.test(SUPPORT_GROUP_ID) || SUPPORT_GROUP_ID === "-1001234567890") {
      return bot.sendMessage(msg.chat.id,
        "⚠️ আগে commands/supportgc.js ফাইলে আসল Telegram Support Group ID বসাও।\n\nএখানে টেলিগ্রাম গ্রুপ আইডি বসাও",
        { reply_to_message_id: msg.message_id }
      );
    }

    if (!/^\\d+$/.test(ADMIN_USER_ID) || ADMIN_USER_ID === "123456789") {
      // Admin notification is skipped until the real Telegram user ID is configured.
    }

    const targetUser = getTargetUser(msg);
    if (!targetUser || !targetUser.id) {
      return bot.sendMessage(msg.chat.id,
        "⚠️ যাকে Support Group-এ যুক্ত করতে চাও, তার মেসেজে Reply করে /supportgc লিখো অথবা Telegram-এর user mention ব্যবহার করো।\n\nশুধু @username লিখলে Telegram থেকে সবসময় User ID পাওয়া যায় না।",
        { reply_to_message_id: msg.message_id }
      );
    }

    if (targetUser.is_bot) {
      return bot.sendMessage(msg.chat.id, "❌ Bot account-কে Support Group-এ যুক্ত করা যাবে না।", {
        reply_to_message_id: msg.message_id
      });
    }

    const user = {
      id: targetUser.id,
      first_name: [targetUser.first_name, targetUser.last_name].filter(Boolean).join(" ") || targetUser.username || "Unknown"
    };

    try {
      const member = await bot.getChatMember(SUPPORT_GROUP_ID, user.id);
      const alreadyInGroup =
        member.status === "creator" ||
        member.status === "administrator" ||
        member.status === "member" ||
        (member.status === "restricted" && member.is_member);

      if (alreadyInGroup) {
        const card = makeCard(
          "⚠️ 𝐀𝐋𝐑𝐄𝐀𝐃𝐘 𝐈𝐍 𝐆𝐑𝐎𝐔𝐏",
          user,
          "📌 এই ইউজার আগে থেকেই Support Group-এ আছে।",
          time, date, uptime
        );
        return bot.sendMessage(msg.chat.id, card, { reply_to_message_id: msg.message_id });
      }
    } catch (error) {
      // A "left" or "kicked" member may not be returned consistently by every Bot API response.
      if (!/user not found|chat not found|participant_id_invalid/i.test(error.message || "")) {
        console.error("[supportgc] Membership check:", error.message);
      }
    }

    try {
      await bot.inviteChatMember(SUPPORT_GROUP_ID, user.id);

      const success = makeCard(
        "✅ 𝐔𝐒𝐄𝐑 𝐀𝐃𝐃𝐄𝐃 𝐒𝐔𝐂𝐂𝐄𝐒𝐒𝐅𝐔𝐋𝐋𝐘",
        user,
        "🎉 ইউজারকে Support Group-এ আমন্ত্রণ পাঠানো হয়েছে।",
        time, date, uptime
      );

      await bot.sendMessage(msg.chat.id, success, { reply_to_message_id: msg.message_id });

      const notification = makeCard(
        "📌 𝐍𝐄𝐖 𝐔𝐒𝐄𝐑 𝐈𝐍𝐕𝐈𝐓𝐄",
        user,
        "✅ নতুন ইউজারকে Support Group-এ আমন্ত্রণ জানানো হয়েছে।",
        time, date, uptime
      );

      try {
        await bot.sendMessage(SUPPORT_GROUP_ID, notification);
      } catch (error) {
        console.error("[supportgc] Group notification failed:", error.message);
      }

      if (/^\\d+$/.test(ADMIN_USER_ID) && ADMIN_USER_ID !== "123456789") {
        try {
          await bot.sendMessage(ADMIN_USER_ID, notification);
        } catch (error) {
          console.error("[supportgc] Admin notification failed:", error.message);
        }
      }
    } catch (error) {
      const failure = makeCard(
        "❌ 𝐔𝐒𝐄𝐑 𝐈𝐍𝐕𝐈𝐓𝐄 𝐅𝐀𝐈𝐋𝐄𝐃",
        user,
        "⚠️ ইউজারকে Support Group-এ আমন্ত্রণ পাঠানো যায়নি।\n\n🔒 সম্ভাব্য কারণ:\n• Bot-কে গ্রুপে Admin করা হয়নি\n• Invite Users permission নেই\n• ভুল Support Group ID\n• ইউজারকে Telegram-এর privacy বা restriction বাধা দিচ্ছে",
        time, date, uptime
      );

      await bot.sendMessage(msg.chat.id, failure, { reply_to_message_id: msg.message_id });
      console.error("[supportgc] Invite failed:", error.message);
    }
  }
};
