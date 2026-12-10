const axios = require("axios");
const canvas = require("canvas");

const TEMPLATE_URL = "https://i.imgur.com/R339POP.jpeg";
const CAPTIONS = [
  "😂 জুটি মানেই হাসি, গল্প আর সুন্দর মুহূর্ত!",
  "🥰 একসাথে থাকুক বন্ধুত্ব আর সম্মান!",
  "✨ দুজনের জন্য রইল অনেক শুভকামনা!",
  "🌸 হাসিখুশি থাকুক এই জুটি, প্রতিটি দিন!"
];

function fitText(ctx, text, maxWidth, startSize) {
  let size = startSize;
  do {
    ctx.font = "bold " + size + "px sans-serif";
    if (ctx.measureText(text).width <= maxWidth) break;
    size -= 2;
  } while (size > 16);
  return size;
}
async function getAvatar(bot, id) {
  try {
    const photos = await bot.getUserProfilePhotos(id, { limit: 1 });
    if (!photos.total_count || !photos.photos?.[0]?.length) return null;
    const file = photos.photos[0][photos.photos[0].length - 1];
    const url = await bot.getFileLink(file.file_id);
    const response = await axios.get(url, { responseType: "arraybuffer", timeout: 15000 });
    return await canvas.loadImage(Buffer.from(response.data));
  } catch { return null; }
}
async function getBackground() {
  try {
    const response = await axios.get(TEMPLATE_URL, { responseType: "arraybuffer", timeout: 20000 });
    return await canvas.loadImage(Buffer.from(response.data));
  } catch { return null; }
}
function drawAvatar(ctx, image, x, y) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, 92, 0, Math.PI * 2);
  ctx.clip();
  if (image) ctx.drawImage(image, x - 92, y - 92, 184, 184);
  else {
    ctx.fillStyle = "#f7b7c9";
    ctx.fillRect(x - 92, y - 92, 184, 184);
    ctx.fillStyle = "#fff";
    ctx.font = "bold 58px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("♥", x, y);
  }
  ctx.restore();
}
function drawName(ctx, name, x, y) {
  const safe = String(name || "Friend").replace(/[\r\n]/g, " ").trim().slice(0, 32);
  ctx.save();
  ctx.fillStyle = "rgba(35,15,30,0.78)";
  ctx.beginPath();
  ctx.roundRect(x - 150, y - 32, 300, 64, 18);
  ctx.fill();
  ctx.fillStyle = "#fff";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const size = fitText(ctx, safe, 270, 34);
  ctx.font = "bold " + size + "px sans-serif";
  ctx.shadowColor = "rgba(0,0,0,0.65)";
  ctx.shadowBlur = 3;
  ctx.fillText(safe, x, y, 270);
  ctx.restore();
}

module.exports = {
  config: {
    name: "juti",
    aliases: [],
    version: "3.1",
    author: "𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍",
    countDown: 15,
    role: 0,
    description: "Two-person fun banner",
    category: "banner",
    guide: "/juti (mention two people)"
  },
  onStart: async function ({ bot, msg }) {
    const entities = msg.entities || [];
    const users = [];
    for (const entity of entities) {
      if (entity.type === "text_mention" && entity.user?.id) users.push(entity.user);
    }
    const replyUser = msg.reply_to_message?.from;
    if (replyUser?.id && users.length === 0) users.push(replyUser);
    if (users.length < 2) {
      return bot.sendMessage(msg.chat.id, "⚠️ ব্যানার বানাতে দুজনকেই মেনশন করুন (text mention), অথবা একজনকে মেনশন করে অন্যজনের মেসেজে রিপ্লাই দিন।", {
        reply_to_message_id: msg.message_id
      });
    }
    const [one, two] = users.slice(0, 2);
    try {
      const [bg, av1, av2] = await Promise.all([
        getBackground(), getAvatar(bot, one.id), getAvatar(bot, two.id)
      ]);
      const W = 1254, H = 1254;
      const image = canvas.createCanvas(W, H);
      const ctx = image.getContext("2d");
      if (bg) ctx.drawImage(bg, 0, 0, W, H);
      else {
        const gradient = ctx.createLinearGradient(0, 0, W, H);
        gradient.addColorStop(0, "#ffd2df");
        gradient.addColorStop(1, "#8f456f");
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, W, H);
      }
      drawAvatar(ctx, av1, 482, 359);
      drawAvatar(ctx, av2, 784, 359);
      drawName(ctx, [one.first_name, one.last_name].filter(Boolean).join(" ") || "Friend 1", 482, 520);
      drawName(ctx, [two.first_name, two.last_name].filter(Boolean).join(" ") || "Friend 2", 784, 520);
      const caption = "👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑\n" + CAPTIONS[Math.floor(Math.random() * CAPTIONS.length)];
      return bot.sendPhoto(msg.chat.id, image.toBuffer("image/png"), {
        caption,
        reply_to_message_id: msg.message_id
      });
    } catch (error) {
      console.error("[JUTI] Telegram error:", error?.message || error);
      return bot.sendMessage(msg.chat.id, "❌ Juti ব্যানার তৈরি করা যায়নি। পরে আবার চেষ্টা করুন।", {
        reply_to_message_id: msg.message_id
      });
    }
  }
};
