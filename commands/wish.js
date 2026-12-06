const fs = require("fs-extra");
const path = require("path");
require("../utils/canvasFonts");
const { createCanvas, loadImage } = require("canvas");

module.exports = {
  config: {
    name: "wish",
    aliases: ["ws"],
    version: "3.0.0",
    author: "SIYAM HASAN",
    countDown: 5,
    role: 0,
    shortDescription: "Generate a HD Birthday Wish Card",
    longDescription: "Creates a ultra-hd birthday wish card with avatar, Telegram name, golden frame, and custom wishes.",
    category: "fun",
    guide: {
      en: "{p}ws [@mention | reply to a message | leave blank]"
    }
  },

  onStart: async function ({ bot, msg }) {
    const cacheDir = path.join(__dirname, "cache");
    await fs.ensureDir(cacheDir);

    const imagePath = path.join(cacheDir, "birthday_" + msg.chat.id + "_" + Date.now() + ".png");
    let targetUser = null;
    let targetName = "";
    let senderName = "";

    try {
      const sender = msg.from || {};
      senderName = [sender.first_name, sender.last_name].filter(Boolean).join(" ") || sender.username || "Your Friend";

      const entities = msg.entities || msg.caption_entities || [];
      const textMention = entities.find(entity => entity.type === "text_mention" && entity.user);
      const replyUser = msg.reply_to_message && msg.reply_to_message.from;

      if (textMention) {
        targetUser = textMention.user;
      } else if (replyUser) {
        targetUser = replyUser;
      } else {
        const plainMention = entities.some(entity => entity.type === "mention");
        if (plainMention) {
          return bot.sendMessage(
            msg.chat.id,
            "⚠️ Telegram-এর সাধারণ @username থেকে ইউজারের প্রোফাইল তথ্য পাওয়া যায় না। ইউজারের মেসেজে Reply করে /wish দিন অথবা mention list থেকে ইউজার সিলেক্ট করুন।",
            { reply_to_message_id: msg.message_id }
          );
        }
        targetUser = sender;
      }

      const targetID = targetUser.id;
      targetName = [targetUser.first_name, targetUser.last_name].filter(Boolean).join(" ") || targetUser.username || "Dear Friend";

      let avatarImage;
      try {
        const photos = await bot.getUserProfilePhotos(targetID, { limit: 1 });
        if (photos.total_count > 0 && photos.photos[0] && photos.photos[0].length) {
          const photo = photos.photos[0][photos.photos[0].length - 1];
          const avatarUrl = await bot.getFileLink(photo.file_id);
          avatarImage = await loadImage(avatarUrl);
        }
      } catch (e) {
        console.log("Wish avatar unavailable:", e.message);
      }

      if (!avatarImage) {
        avatarImage = await loadImage("https://i.ibb.co/3pQ0X4G/default-avatar.png");
      }

      const canvas = createCanvas(1200, 850);
      const ctx = canvas.getContext("2d");

      const bgGrad = ctx.createRadialGradient(600, 425, 100, 600, 425, 750);
      bgGrad.addColorStop(0, "#3A0057");
      bgGrad.addColorStop(0.5, "#1F0033");
      bgGrad.addColorStop(1, "#0A0012");
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, 1200, 850);

      for (let i = 0; i < 110; i++) {
        const x = Math.random() * 1200;
        const y = Math.random() * 850;
        const size = Math.random() * 3.5 + 1;
        const alpha = Math.random() * 0.8 + 0.2;
        const colors = ["#FFD700", "#FF69B4", "#00FFFF", "#FFFFFF", "#FF4500"];
        ctx.beginPath();
        ctx.arc(x, y, size, 0, Math.PI * 2);
        ctx.fillStyle = colors[Math.floor(Math.random() * colors.length)];
        ctx.globalAlpha = alpha;
        ctx.fill();
      }
      ctx.globalAlpha = 1.0;

      ctx.lineWidth = 22;
      const borderGrad = ctx.createLinearGradient(0, 0, 1200, 850);
      borderGrad.addColorStop(0, "#FFD700");
      borderGrad.addColorStop(0.2, "#FFF8DC");
      borderGrad.addColorStop(0.5, "#DAA520");
      borderGrad.addColorStop(0.8, "#FFD700");
      borderGrad.addColorStop(1, "#B8860B");
      ctx.strokeStyle = borderGrad;
      ctx.strokeRect(25, 25, 1150, 800);

      ctx.lineWidth = 4;
      ctx.strokeStyle = "rgba(255, 255, 255, 0.6)";
      ctx.strokeRect(40, 40, 1120, 770);

      const centerX = 600;
      const centerY = 290;
      const avatarRadius = 155;

      ctx.save();
      ctx.shadowColor = "#FFD700";
      ctx.shadowBlur = 40;
      ctx.beginPath();
      ctx.arc(centerX, centerY, avatarRadius + 15, 0, Math.PI * 2);
      ctx.fillStyle = borderGrad;
      ctx.fill();
      ctx.restore();

      ctx.beginPath();
      ctx.arc(centerX, centerY, avatarRadius + 5, 0, Math.PI * 2);
      ctx.fillStyle = "#0A0012";
      ctx.fill();

      ctx.save();
      ctx.beginPath();
      ctx.arc(centerX, centerY, avatarRadius, 0, Math.PI * 2);
      ctx.clip();
      ctx.drawImage(avatarImage, centerX - avatarRadius, centerY - avatarRadius, avatarRadius * 2, avatarRadius * 2);
      ctx.restore();

      ctx.beginPath();
      ctx.arc(centerX, centerY, avatarRadius, 0, Math.PI * 2);
      ctx.lineWidth = 7;
      ctx.strokeStyle = "#FFFFFF";
      ctx.stroke();

      ctx.textAlign = "center";

      ctx.font = 'bold 50px "Noto Sans Bengali", "Noto Sans", "Noto Sans Symbols 2", "Noto Color Emoji", sans-serif';
      ctx.fillStyle = "#FFD700";
      ctx.shadowColor = "rgba(255, 215, 0, 0.9)";
      ctx.shadowBlur = 20;
      ctx.fillText("🎉 HAPPY BIRTHDAY 🎉", 600, 510);

      ctx.font = 'bold 65px "Noto Sans Bengali", "Noto Sans", "Noto Sans Symbols 2", "Noto Color Emoji", sans-serif';
      const nameGrad = ctx.createLinearGradient(0, 530, 1200, 600);
      nameGrad.addColorStop(0, "#FFFFFF");
      nameGrad.addColorStop(0.3, "#FFF8DC");
      nameGrad.addColorStop(0.7, "#FFD700");
      nameGrad.addColorStop(1, "#FF8C00");
      ctx.fillStyle = nameGrad;
      ctx.shadowColor = "rgba(0, 0, 0, 0.95)";
      ctx.shadowBlur = 25;
      ctx.fillText(targetName.toUpperCase(), 600, 595);

      ctx.font = 'bold 28px "Noto Sans Bengali", "Noto Sans", "Noto Sans Symbols 2", "Noto Color Emoji", sans-serif';
      ctx.fillStyle = "#E0E6ED";
      ctx.shadowColor = "rgba(0, 0, 0, 0.8)";
      ctx.shadowBlur = 10;
      ctx.fillText("WISHING YOU A DAY FILLED WITH LOVE, JOY & HAPPINESS!", 600, 660);

      ctx.beginPath();
      ctx.moveTo(300, 700);
      ctx.lineTo(900, 700);
      ctx.lineWidth = 3;
      ctx.strokeStyle = "rgba(255, 215, 0, 0.6)";
      ctx.stroke();

      ctx.font = 'bold 26px "Noto Sans Bengali", "Noto Sans", "Noto Sans Symbols 2", "Noto Color Emoji", sans-serif';
      ctx.fillStyle = "#00FFFF";
      ctx.shadowColor = "rgba(0, 255, 255, 0.8)";
      ctx.shadowBlur = 12;
      ctx.fillText("👑 OWNER ➜ SIYAM-HASAN 👑", 600, 760);

      await fs.writeFile(imagePath, canvas.toBuffer("image/png"));

      const wishText = "🎉✦ 𝗛𝗔𝗣𝗣𝗬 𝗕𝗜𝗥𝗧𝗛𝗗𝗔𝗬 ✦\n\n" +
        "❖ Dear " + targetName + ",\n\n" +
        "আজকের দিনটি তোমার জীবনের অন্যতম সুন্দর একটি দিন।\n" +
        "শুভ জন্মদিন! 🎂\n\n" +
        "◈ তোমার প্রতিটি স্বপ্ন পূরণ হোক।\n" +
        "◈ জীবন ভরে উঠুক সুখ, শান্তি ও সফলতায়।\n" +
        "◈ প্রতিটি নতুন দিন বয়ে আনুক আনন্দ ও আশীর্বাদ।\n\n" +
        "🤲 আল্লাহ তোমাকে সুস্থতা, দীর্ঘ নেক হায়াত,\n" +
        "হালাল রিজিক ও সুন্দর ভবিষ্যৎ দান করুন। আমীন।\n\n" +
        "✦ 𝗠𝗮𝗻𝘆 𝗛𝗮𝗽𝗽𝘆 𝗥𝗲𝘁𝘂𝗿𝗻𝘀 𝗢𝗳 𝗧𝗵𝗲 𝗗𝗮𝘆 ✦\n\n" +
        "— 𝗕𝗲𝘀𝘁 𝗪𝗶𝘀𝗵𝗲𝘀\n" + senderName + "\n\n" +
        "👑  𝗢𝗪𝗡𝗘𝗥 ➜ 𝆠፝𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑";

      await bot.sendPhoto(msg.chat.id, imagePath, {
        caption: wishText,
        reply_to_message_id: msg.message_id
      });

    } catch (error) {
      console.error("Wish Command Error:", error.message);
      await bot.sendMessage(
        msg.chat.id,
        "❌ বার্থডে উইশ কার্ড তৈরি করতে সমস্যা হয়েছে! পরে আবার চেষ্টা করুন।",
        { reply_to_message_id: msg.message_id }
      ).catch(() => {});
    } finally {
      if (await fs.pathExists(imagePath)) {
        await fs.unlink(imagePath).catch(() => {});
      }
    }
  }
};
