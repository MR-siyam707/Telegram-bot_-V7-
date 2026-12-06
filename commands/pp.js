const config = require("../config");

module.exports = {
  name: "pp",
  aliases: ["profile", "avatar"],
  version: "1.0.1",
  author: "𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍✅",
  role: 0,
  category: "utility",
  shortDescription: "Shows profile picture",
  longDescription: "Shows user profile picture with custom design",
  guide: "{pn}",

  execute: async (bot, msg, args) => {
    const chatId = msg.chat.id;
    const messageId = msg.message_id;

    const BOT_USERNAME = config.botUsername || "SiyamSM_2026Bot";
    const OWNER_USERNAME = config.ownerUsername || "ri_siyam";

    const replyMarkup = {
      inline_keyboard: [
        [
          { text: "𝐀𝐃𝐃 𝐆𝐑𝐎𝐔𝐏", url: `https://t.me/${BOT_USERNAME}?startgroup=true` },
          { text: "📜 𝐂𝐌𝐃 𝐋𝐈𝐒𝐓", callback_data: "cmd_list" }
        ],
        [
          { text: "𝐎𝐖𝐍𝐄𝐑", url: `https://t.me/${OWNER_USERNAME}` }
        ]
      ]
    };

    const escapeHtml = (value) => String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");

    try {
      let targetUser = msg.from;

      if (msg.reply_to_message && msg.reply_to_message.from) {
        targetUser = msg.reply_to_message.from;
      } else if (args[0] && /^\d+$/.test(args[0])) {
        const userId = Number(args[0]);
        targetUser = { id: userId, first_name: String(userId) };
      }

      if (!targetUser || !targetUser.id) {
        throw new Error("Target user ID is unavailable");
      }

      const userId = targetUser.id;
      const firstName = [targetUser.first_name, targetUser.last_name]
        .filter(Boolean)
        .join(" ") || "User";

      const captionText =
`👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑
───────────────
📸 𝗣𝗥𝗢𝗙𝗜𝗟𝗘 𝗣𝗜𝗖𝗧𝗨𝗥𝗘
👤 𝐍𝐚𝐦𝐞: ${escapeHtml(firstName)}
🆔 𝐔𝐈𝐃: <code>${userId}</code>
🌸 আপনার পিকচার!
───────────────
🧚‍♀️ 𝐍𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`;

      const userProfilePhotos = await bot.getUserProfilePhotos(userId, {
        limit: 1
      });

      if (!userProfilePhotos || !userProfilePhotos.photos || !userProfilePhotos.photos.length) {
        return await bot.sendMessage(
          chatId,
          captionText + "\n\n⚠️ ইউজার কোনো প্রোফাইল পিকচার সেট করেনি!",
          {
            parse_mode: "HTML",
            reply_to_message_id: messageId,
            reply_markup: replyMarkup
          }
        );
      }

      const photos = userProfilePhotos.photos[0];
      const profilePhoto = photos[photos.length - 1];

      if (!profilePhoto || !profilePhoto.file_id) {
        throw new Error("Profile photo file_id is unavailable");
      }

      return await bot.sendPhoto(chatId, profilePhoto.file_id, {
        caption: captionText,
        parse_mode: "HTML",
        reply_to_message_id: messageId,
        reply_markup: replyMarkup
      });

    } catch (error) {
      console.error("PP Command Error:", error.response?.body || error.message || error);

      return bot.sendMessage(
        chatId,
        "❌ প্রোফাইল পিকচার আনতে কোনো সমস্যা হয়েছে!\n\n⚠️ ইউজারটি আগে বটের সাথে যোগাযোগ করেছে কিনা অথবা তার প্রোফাইল পিকচার দেখা যাচ্ছে কিনা নিশ্চিত করুন।",
        {
          reply_to_message_id: messageId,
          reply_markup: replyMarkup
        }
      );
    }
  }
};
