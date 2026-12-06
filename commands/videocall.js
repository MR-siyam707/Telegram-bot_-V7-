const fs = require("fs-extra");
const axios = require("axios");
const path = require("path");
require("../utils/canvasFonts");
const { loadImage, createCanvas } = require("canvas");

module.exports = {
  config: {
    name: "videocall",
    aliases: ["vcall"],
    version: "1.0.0",
    author: "𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍",
    role: 0,
    category: "fun",
    description: {
      en: "Fake video call screen with you and target",
      bn: "তুমি আর target এর ফেক ভিডিও কল স্ক্রিন"
    },
    guide: "/videocall (কাউকে reply দিয়ে অথবা mention list থেকে নির্বাচন করে)"
  },

  onStart: async function ({ bot, msg, args }) {
    const cacheDir = path.join(__dirname, "cache");
    const ts = Date.now();
    const senderAvtPath = path.join(cacheDir, "vc_sender_" + ts + ".jpg");
    const targetAvtPath = path.join(cacheDir, "vc_target_" + ts + ".jpg");
    const outputPath = path.join(cacheDir, "vc_out_" + ts + ".jpg");
    const tempFiles = [senderAvtPath, targetAvtPath, outputPath];

    try {
      let target = msg.reply_to_message?.from || null;
      const entities = [...(msg.entities || []), ...(msg.caption_entities || [])];
      if (!target) {
        const mention = entities.find(entity => entity.type === "text_mention" && entity.user);
        if (mention) target = mention.user;
      }
      if (!target && args[0] && /^\d+$/.test(args[0])) {
        try {
          target = await bot.getChat(args[0]);
        } catch (_) {}
      }

      if (!target) {
        return bot.sendMessage(msg.chat.id,
          "❌ | কাউকে reply করুন অথবা mention list থেকে নির্বাচন করুন!",
          { reply_to_message_id: msg.message_id }
        );
      }

      const sender = msg.from;
      if (!sender) throw new Error("Sender information unavailable");

      const targetName = [target.first_name, target.last_name].filter(Boolean).join(" ") ||
        target.username || "Unknown";

      await fs.ensureDir(cacheDir);

      async function getAvatar(userId, outputPath) {
        try {
          const photos = await bot.getUserProfilePhotos(userId, { limit: 1 });
          const photo = photos.photos?.[0];
          if (!photo?.length) return null;
          const file = photo[photo.length - 1];
          const url = await bot.getFileLink(file.file_id);
          const response = await axios.get(url, { responseType: "arraybuffer", timeout: 15000 });
          await fs.writeFile(outputPath, Buffer.from(response.data));
          return await loadImage(outputPath);
        } catch (_) {
          return null;
        }
      }

      const [senderImg, targetImg] = await Promise.all([
        getAvatar(sender.id, senderAvtPath),
        getAvatar(target.id, targetAvtPath)
      ]);

      const W = 720;
      const H = 1280;
      const canvas = createCanvas(W, H);
      const ctx = canvas.getContext("2d");

      if (targetImg) {
        drawCoverBlurred(ctx, targetImg, 0, 0, W, H);
      } else {
        const bg = ctx.createLinearGradient(0, 0, W, H);
        bg.addColorStop(0, "#26364a");
        bg.addColorStop(1, "#111827");
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, W, H);
      }

      const overlay = ctx.createLinearGradient(0, 0, 0, H);
      overlay.addColorStop(0, "rgba(0,0,0,0.55)");
      overlay.addColorStop(0.2, "rgba(0,0,0,0.05)");
      overlay.addColorStop(0.8, "rgba(0,0,0,0.05)");
      overlay.addColorStop(1, "rgba(0,0,0,0.6)");
      ctx.fillStyle = overlay;
      ctx.fillRect(0, 0, W, H);

      ctx.fillStyle = "#ffffff";
      ctx.font = 'bold 36px "Noto Sans Bengali", "Noto Sans", "Noto Sans Symbols 2", "Noto Color Emoji", sans-serif';
      ctx.textAlign = "center";
      ctx.fillText(targetName, W / 2, 90);

      ctx.fillStyle = "#d9dee3";
      ctx.font = '24px "Noto Sans Bengali", "Noto Sans", "Noto Sans Symbols 2", "Noto Color Emoji", sans-serif';
      ctx.fillText("00:14", W / 2, 130);

      const pipW = 200;
      const pipH = 270;
      const pipX = W - pipW - 30;
      const pipY = 60;
      const radius = 18;

      ctx.save();
      roundRectPath(ctx, pipX, pipY, pipW, pipH, radius);
      ctx.clip();
      if (senderImg) {
        drawCoverImage(ctx, senderImg, pipX, pipY, pipW, pipH);
      } else {
        drawAvatarPlaceholder(ctx, sender, pipX, pipY, pipW, pipH);
      }
      ctx.restore();

      ctx.strokeStyle = "rgba(255,255,255,0.6)";
      ctx.lineWidth = 3;
      roundRectPath(ctx, pipX, pipY, pipW, pipH, radius);
      ctx.stroke();

      const btnY = H - 150;
      const spacing = 130;
      const centerX = W / 2;
      const positions = [centerX - spacing, centerX, centerX + spacing];

      ctx.fillStyle = "rgba(255,255,255,0.18)";
      ctx.beginPath();
      ctx.arc(positions[0], btnY, 55, 0, Math.PI * 2);
      ctx.fill();
      drawMicIcon(ctx, positions[0], btnY, "#ffffff");

      ctx.fillStyle = "#e53950";
      ctx.beginPath();
      ctx.arc(positions[1], btnY, 60, 0, Math.PI * 2);
      ctx.fill();
      ctx.save();
      ctx.translate(positions[1], btnY);
      ctx.rotate((135 * Math.PI) / 180);
      drawPhoneIcon(ctx, "#ffffff");
      ctx.restore();

      ctx.fillStyle = "rgba(255,255,255,0.18)";
      ctx.beginPath();
      ctx.arc(positions[2], btnY, 55, 0, Math.PI * 2);
      ctx.fill();
      drawCameraIcon(ctx, positions[2], btnY, "#ffffff");

      await fs.writeFile(outputPath, canvas.toBuffer("image/jpeg", { quality: 0.92 }));
      await bot.sendPhoto(msg.chat.id, outputPath, {
        caption: "📹 Video call with " + targetName,
        reply_to_message_id: msg.message_id
      });
    } catch (err) {
      console.error("Videocall Error:", err);
      await bot.sendMessage(msg.chat.id, "❌ | তৈরি করতে সমস্যা হয়েছে।", {
        reply_to_message_id: msg.message_id
      }).catch(() => {});
    } finally {
      for (const file of tempFiles) {
        await fs.remove(file).catch(() => {});
      }
    }
  }
};

function drawCoverImage(ctx, img, x, y, w, h) {
  const scale = Math.max(w / img.width, h / img.height);
  const dw = img.width * scale;
  const dh = img.height * scale;
  const dx = x + (w - dw) / 2;
  const dy = y + (h - dh) / 2;
  ctx.drawImage(img, dx, dy, dw, dh);
}

function drawCoverBlurred(ctx, img, x, y, w, h) {
  ctx.save();
  ctx.filter = "blur(18px)";
  drawCoverImage(ctx, img, x - 20, y - 20, w + 40, h + 40);
  ctx.restore();
}

function drawAvatarPlaceholder(ctx, user, x, y, w, h) {
  ctx.fillStyle = "#475569";
  ctx.fillRect(x, y, w, h);
  const initials = (user.first_name || "U").slice(0, 1).toUpperCase();
  ctx.fillStyle = "#ffffff";
  ctx.font = 'bold 100px "Noto Sans Bengali", "Noto Sans", "Noto Sans Symbols 2", "Noto Color Emoji", sans-serif';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(initials, x + w / 2, y + h / 2);
  ctx.textBaseline = "alphabetic";
}

function roundRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawPhoneIcon(ctx, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-18, -22);
  ctx.lineTo(-6, -22);
  ctx.lineTo(-2, -10);
  ctx.lineTo(-9, -3);
  ctx.bezierCurveTo(-4, 8, 4, 16, 15, 21);
  ctx.lineTo(22, 14);
  ctx.lineTo(34, 18);
  ctx.lineTo(34, 30);
  ctx.bezierCurveTo(34, 33, 31, 35, 28, 35);
  ctx.bezierCurveTo(0, 35, -35, 0, -35, -28);
  ctx.bezierCurveTo(-35, -31, -33, -34, -30, -34);
  ctx.lineTo(-18, -22);
  ctx.closePath();
  ctx.fill();
}

function drawMicIcon(ctx, cx, cy, color) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-10, -22);
  ctx.lineTo(10, -22);
  ctx.arcTo(20, -12, 10, 0, 10);
  ctx.lineTo(-10, 0);
  ctx.arcTo(-20, -12, -10, -22, 10);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 0, 22, 0.2 * Math.PI, 0.8 * Math.PI);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, 22);
  ctx.lineTo(0, 32);
  ctx.moveTo(-12, 32);
  ctx.lineTo(12, 32);
  ctx.stroke();
  ctx.restore();
}

function drawCameraIcon(ctx, cx, cy, color) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = color;
  ctx.beginPath();
  if (typeof ctx.roundRect === "function") ctx.roundRect(-22, -16, 32, 32, 6);
  else ctx.rect(-22, -16, 32, 32);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(10, -8);
  ctx.lineTo(24, -16);
  ctx.lineTo(24, 16);
  ctx.lineTo(10, 8);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}
