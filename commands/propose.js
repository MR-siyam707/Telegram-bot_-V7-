const fs = require("fs-extra");
const path = require("path");
const { createCanvas, loadImage } = require("canvas");

module.exports = {
  config: {
    name: "propose",
    version: "3.1",
    author: "𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍",
    countDown: 10,
    role: 0,
    category: "love",
    description: "Create a propose image by replying to or mentioning a Telegram user.",
    guide: {
      en: "{pn} (reply to a user) | {pn} <Telegram user ID>"
    }
  },

  onStart: async function ({ bot, msg, args }) {
    const chatId = msg.chat.id;
    const messageId = msg.message_id;
    const senderId = msg.from.id;

    let targetId = null;
    let targetName = "User";

    if (msg.reply_to_message && msg.reply_to_message.from) {
      targetId = msg.reply_to_message.from.id;
      const target = msg.reply_to_message.from;
      targetName = [target.first_name, target.last_name].filter(Boolean).join(" ") || target.username || "User";
    } else if (Array.isArray(msg.entities)) {
      const textMention = msg.entities.find(entity => entity.type === "text_mention" && entity.user);
      if (textMention) {
        targetId = textMention.user.id;
        targetName = [textMention.user.first_name, textMention.user.last_name].filter(Boolean).join(" ") || textMention.user.username || "User";
      }
    }

    if (!targetId && args[0] && /^\d+$/.test(args[0])) {
      targetId = Number(args[0]);
    }

    if (!targetId) {
      return bot.sendMessage(
        chatId,
        "» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑\n───────────────\n» ⚠️ 𝗨𝗦𝗔𝗚𝗘\n» 📌 কাউকে মেনশন করুন (Text Mention)\n» 🌹 অথবা তার মেসেজে রিপ্লাই দিন!\n» 🆔 চাইলে Telegram User ID দিন\n───────────────\n» 🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧",
        { reply_to_message_id: messageId }
      );
    }

    const cacheDir = path.join(__dirname, "cache");
    const imgPath = path.join(cacheDir, `propose_${chatId}_${messageId}_${Date.now()}.png`);

    try {
      fs.ensureDirSync(cacheDir);

      const senderName = [msg.from.first_name, msg.from.last_name].filter(Boolean).join(" ") || msg.from.username || "User";

      if (targetName === "User") {
        try {
          const chatInfo = await bot.getChat(targetId);
          targetName = [chatInfo.first_name, chatInfo.last_name].filter(Boolean).join(" ") || chatInfo.title || chatInfo.username || "User";
        } catch (_) {
          targetName = String(targetId);
        }
      }

      const getAvatar = async (userId) => {
        try {
          const photos = await bot.getUserProfilePhotos(userId, { limit: 1 });
          if (!photos || !photos.total_count || !photos.photos.length) return null;
          const sizes = photos.photos[0];
          const photo = sizes[sizes.length - 1];
          const fileUrl = await bot.getFileLink(photo.file_id);
          return await loadImage(fileUrl);
        } catch (_) {
          return null;
        }
      };

      const backgroundUrl = "https://i.ibb.co/HpXZtX2t/fd52b9bc7357.jpg";
      const [bgImg, senderAvatar, targetAvatar] = await Promise.all([
        loadImage(backgroundUrl),
        getAvatar(senderId),
        getAvatar(targetId)
      ]);

      const canvas = createCanvas(bgImg.width, bgImg.height);
      const ctx = canvas.getContext("2d");
      ctx.drawImage(bgImg, 0, 0, canvas.width, canvas.height);

      const drawFallback = (x, y, radius, label) => {
        ctx.save();
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fillStyle = "#777777";
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.font = "bold 24px Arial";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText((label || "U").charAt(0).toUpperCase(), x, y);
        ctx.restore();
      };

      const drawCircle = (img, x, y, radius, label) => {
        if (!img) return drawFallback(x, y, radius, label);
        ctx.save();
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.closePath();
        ctx.clip();
        ctx.drawImage(img, x - radius, y - radius, radius * 2, radius * 2);
        ctx.restore();
      };

      // Telegram does not provide users' gender, so the original gender-based
      // background selection cannot be reproduced reliably.
      drawCircle(senderAvatar, 335, 370, 30, senderName);
      drawCircle(targetAvatar, 185, 310, 30, targetName);

      fs.writeFileSync(imgPath, canvas.toBuffer("image/png"));

      const caption = `» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑\n───────────────\n» 💍 𝗣𝗥𝗢𝗣𝗢𝗦𝗘\n» 👤 ${senderName}\n» 👀 ${targetName}\n» 🥱 কে প্রপোজ করেছে! ❤\n───────────────\n» 🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`;

      return await bot.sendPhoto(chatId, imgPath, {
        caption,
        reply_to_message_id: messageId
      });
    } catch (error) {
      console.error("[Propose Command Error]:", error);
      return bot.sendMessage(
        chatId,
        "» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑\n───────────────\n» ⚠️ 𝗘𝗥𝗥𝗢𝗥\n» ❌ সমস্যা হয়েছে!\n» 🔄 অনুগ্রহ করে আবার চেষ্টা করুন।\n───────────────\n» 🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧",
        { reply_to_message_id: messageId }
      );
    } finally {
      if (fs.existsSync(imgPath)) {
        try { fs.unlinkSync(imgPath); } catch (_) {}
      }
    }
  }
};
