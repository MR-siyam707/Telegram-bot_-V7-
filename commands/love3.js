const axios = require("axios");
const canvas = require("canvas");

const TEMPLATE_URL = "https://i.imgur.com/hUgBlU3.jpeg";
const REF_W = 1536;
const REF_H = 1024;
const LEFT = { x: 426, y: 474, rx: 164, ry: 166 };
const RIGHT = { x: 1115, y: 475, rx: 166, ry: 166 };

const CAPTIONS = [
  "তুমি পাশে থাকলেই দিনটা সুন্দর লাগে 💖",
  "হাজার ভিড়েও আমার চোখ শুধু তোমাকেই খোঁজে 💕",
  "তোমার হাসিতেই আমার সব ক্লান্তি দূর হয়ে যায় 🥰",
  "হাতটা ধরো, অনেক দূর হাঁটতে চাই তোমার সাথে 🌹",
  "তুমি আমার সবচেয়ে প্রিয় অভ্যাস ❤️",
  "মন খারাপের দিনেও তুমি আমার শান্তি 🫶",
  "ভোরের আলো আর রাতের তারা—সবকিছুতেই তুমি 🌙",
  "তুমি থাকলে আর কিছুই চাওয়ার থাকে না 💗",
  "ছোট্ট এই জীবনে তুমিই সবচেয়ে বড় পাওয়া 💍",
  "তোমার চোখেই আমার সব সুখ খুঁজে পাই ✨",
  "কথা কম, ভালোবাসা বেশি—শুধু তোমার জন্য 💘",
  "আজ, কাল, চিরদিন—আমার পছন্দ শুধুই তুমি 💋"
];

async function getImage(url) {
  const response = await axios.get(url, {
    responseType: "arraybuffer",
    timeout: 20000,
    maxContentLength: 15 * 1024 * 1024
  });
  return canvas.loadImage(Buffer.from(response.data));
}

async function getAvatar(bot, id) {
  try {
    const photos = await bot.getUserProfilePhotos(id, { limit: 1 });
    if (!photos.total_count || !photos.photos?.[0]?.length) return null;
    const file = photos.photos[0][photos.photos[0].length - 1];
    return await getImage(await bot.getFileLink(file.file_id));
  } catch (error) {
    console.warn("[LOVE3] Telegram avatar unavailable:", error?.message || error);
    return null;
  }
}

function displayName(user) {
  return [user?.first_name, user?.last_name].filter(Boolean).join(" ").trim() ||
    (user?.username ? "@" + user.username : "Friend");
}

function drawAvatar(ctx, image, point, sx, sy) {
  const cx = point.x * sx;
  const cy = point.y * sy;
  const rx = point.rx * sx;
  const ry = point.ry * sy;
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.clip();
  if (image) {
    const scale = Math.max((rx * 2) / image.width, (ry * 2) / image.height);
    const width = image.width * scale;
    const height = image.height * scale;
    ctx.drawImage(image, cx - width / 2, cy - height / 2, width, height);
  } else {
    ctx.fillStyle = "#f7b7c9";
    ctx.fillRect(cx - rx, cy - ry, rx * 2, ry * 2);
    ctx.fillStyle = "#fff";
    ctx.font = "bold 72px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("♥", cx, cy);
  }
  ctx.restore();
}

function drawName(ctx, name, x, y, maxWidth) {
  const text = String(name || "Friend").replace(/[\r\n]/g, " ").trim().slice(0, 32);
  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineJoin = "round";
  ctx.shadowColor = "rgba(0,0,0,0.75)";
  ctx.shadowBlur = 8;
  let size = 58;
  do {
    ctx.font = "bold " + size + "px 'Hind Siliguri', 'Noto Sans Bengali', sans-serif";
    if (ctx.measureText(text).width <= maxWidth) break;
    size -= 2;
  } while (size > 24);
  ctx.lineWidth = Math.max(5, size * 0.12);
  ctx.strokeStyle = "rgba(35, 12, 28, 0.92)";
  ctx.strokeText(text, x, y, maxWidth);
  ctx.fillStyle = "#ffffff";
  ctx.fillText(text, x, y, maxWidth);
  ctx.restore();
}

async function makeLoveCard(bot, first, second) {
  const [template, firstAvatar, secondAvatar] = await Promise.all([
    getImage(TEMPLATE_URL),
    getAvatar(bot, first.id),
    getAvatar(bot, second.id)
  ]);
  const width = template.width || REF_W;
  const height = template.height || REF_H;
  const sx = width / REF_W;
  const sy = height / REF_H;
  const image = canvas.createCanvas(width, height);
  const ctx = image.getContext("2d");
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(template, 0, 0, width, height);
  drawAvatar(ctx, firstAvatar, LEFT, sx, sy);
  drawAvatar(ctx, secondAvatar, RIGHT, sx, sy);
  const labelY = Math.min(height - 70, 760 * sy);
  drawName(ctx, displayName(first), LEFT.x * sx, labelY, 390 * sx);
  drawName(ctx, displayName(second), RIGHT.x * sx, labelY, 390 * sx);
  return image.toBuffer("image/png");
}

module.exports = {
  config: {
    name: "love3",
    aliases: ["love"],
    version: "1.1.0",
    author: "𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍",
    countDown: 40,
    role: 0,
    description: "BF & GF love banner",
    category: "banner",
    guide: "/love3 @mention অথবা কারও মেসেজে reply"
  },

  onStart: async function ({ bot, msg }) {
    let first = msg.from;
    let second = null;
    const replyUser = msg.reply_to_message?.from;
    if (replyUser && replyUser.id !== msg.from.id) {
      second = replyUser;
    } else {
      const entities = msg.entities || msg.caption_entities || [];
      const mention = entities.find(item => item.type === "text_mention" && item.user?.id);
      if (mention) second = mention.user;
      if (!second) {
        const username = (msg.text || "").match(/@([a-zA-Z0-9_]{5,})/)?.[1];
        if (username) {
          try { second = await bot.getChat("@" + username); } catch {}
        }
      }
    }

    if (!second || second.id === first.id) {
      return bot.sendMessage(msg.chat.id,
        "» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑\n───────────────\n» ⚠️ একজনকে মেনশন করো অথবা তার মেসেজে reply দাও\n» 📌 উদাহরণ: /love3 @username\n───────────────",
        { reply_to_message_id: msg.message_id });
    }

    try {
      const photo = await makeLoveCard(bot, first, second);
      const caption = "👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑\n💞 " +
        displayName(first) + " × " + displayName(second) + "\n" +
        CAPTIONS[Math.floor(Math.random() * CAPTIONS.length)];
      return bot.sendPhoto(msg.chat.id, photo, {
        caption,
        reply_to_message_id: msg.message_id
      });
    } catch (error) {
      console.error("[LOVE3] Telegram error:", error?.message || error);
      return bot.sendMessage(msg.chat.id, "❌ Love3 কার্ড তৈরি করা যায়নি। একটু পরে আবার চেষ্টা করো।", {
        reply_to_message_id: msg.message_id
      });
    }
  }
};
