// AUTHOR: 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍
// Bestu & Besti banner — Telegram adaptation

const axios = require("axios");
const { createCanvas, loadImage } = require("canvas");

const TEMPLATE_URL = "https://i.imgur.com/FQXrVsu.jpeg";
const REF_W = 1774;
const REF_H = 887;
const LEFT = { x: 407, y: 391, rx: 211, ry: 199, cut: 548 };
const RIGHT = { x: 1387, y: 399, rx: 224, ry: 199, cut: 545 };
const FOCUS_Y = 0.35;
const CAPTIONS = [
  "💖 বেস্টি মানে শুধু বন্ধু নয়, একটা ছোট্ট পৃথিবী 🌍❤️ যার সাথে সব সুখ-দুঃখ ভাগ করা যায়।",
  "🌸 জীবনে অনেক মানুষ আসবে যাবে, কিন্তু কিছু মানুষ স্মৃতিতে থেকে যায় 💫",
  "🦋 পাগলামি, ঝগড়া আর হাসাহাসি—সবকিছুর সঙ্গী তুমি 😍 বন্ধুত্বটা এমনই থাকুক।",
  "🌹 সম্পর্কের নাম বেস্টি, কিন্তু অনুভূতিটা পরিবারের মতো 🏡💖",
  "✨ হাজার বন্ধুর ভিড়ে একজনই থাকে মনের মতো 🫶 সে হলো আমার বেস্টি।",
  "💫 কখনো ঝগড়া, কখনো অভিমান, তবুও বন্ধুত্ব থাকবে অটুট 🤍",
  "🌙 যে আমার নীরবতাও বুঝে, সে-ই আমার আসল বেস্টি ❤️",
  "🌈 দূরত্ব যতই হোক, সত্যিকারের বেস্টি হৃদয়ের কাছেই থাকে 🫶"
];

async function fetchImage(url) {
  const response = await axios.get(url, {
    responseType: "arraybuffer",
    timeout: 30000,
    maxContentLength: 12 * 1024 * 1024,
    headers: { "User-Agent": "Mozilla/5.0" }
  });
  return loadImage(Buffer.from(response.data));
}
async function getAvatar(bot, userId) {
  const photos = await bot.getUserProfilePhotos(userId, { limit: 1 });
  if (!photos || !photos.total_count || !photos.photos?.[0]?.length) {
    throw new Error("Profile picture unavailable");
  }
  const photo = photos.photos[0][photos.photos[0].length - 1];
  return fetchImage(await bot.getFileLink(photo.file_id));
}
function drawAvatar(ctx, image, frame, sx, sy) {
  const cx = frame.x * sx;
  const cy = frame.y * sy;
  const rx = frame.rx * sx;
  const ry = frame.ry * sy;
  const width = rx * 2;
  const height = ry * 2;
  const scale = Math.max(width / image.width, height / image.height);
  const dw = image.width * scale;
  const dh = image.height * scale;
  let dy = cy - ry - (dh - height) * FOCUS_Y;
  dy = Math.min(dy, cy - ry);
  dy = Math.max(dy, cy + ry - dh);
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.clip();
  if (frame.cut) {
    ctx.beginPath();
    ctx.rect(0, 0, ctx.canvas.width, frame.cut * sy);
    ctx.clip();
  }
  ctx.drawImage(image, cx - dw / 2, dy, dw, dh);
  ctx.restore();
}
function escapeHtml(value) {
  return String(value || "").replace(/[&<>"']/g, ch => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[ch]));
}
function userLink(user, fallback) {
  const name = [user.first_name, user.last_name].filter(Boolean).join(" ") || user.username || fallback;
  return '<a href="tg://user?id=' + user.id + '">' + escapeHtml(name) + '</a>';
}

module.exports = {
  config: {
    name: "bestu",
    aliases: ["besti"],
    version: "1.0.0",
    author: "𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍",
    role: 0,
    countDown: 40,
    shortDescription: "Bestu & Besti banner",
    longDescription: "দুইজনের Telegram প্রোফাইল ছবি দিয়ে Bestu-Besti ব্যানার তৈরি করে।",
    category: "fun",
    guide: "/bestu [@mention | reply]"
  },
  onStart: async ({ bot, msg }) => {
    const chatId = msg.chat.id;
    let target = msg.reply_to_message?.from || null;
    if (!target) {
      const entities = msg.entities || [];
      const mention = entities.find(e => e.type === "text_mention" && e.user);
      if (mention) target = mention.user;
      if (!target) {
        const username = (msg.text || "").match(/@([a-zA-Z0-9_]{5,})/)?.[1];
        if (username) target = await bot.getChat("@" + username).catch(() => null);
      }
    }
    if (!target?.id) {
      return bot.sendMessage(chatId, "⚠️ একজনকে @মেনশন করুন অথবা তার মেসেজে রিপ্লাই দিন।\nউদাহরণ: /bestu @friend", {
        reply_to_message_id: msg.message_id
      });
    }
    if (Number(target.id) === Number(msg.from.id)) {
      return bot.sendMessage(chatId, "⚠️ নিজের সঙ্গে ব্যানার বানাতে অন্য একজনকে মেনশন করুন।", {
        reply_to_message_id: msg.message_id
      });
    }
    try {
      const [template, avatar1, avatar2] = await Promise.all([
        fetchImage(TEMPLATE_URL),
        getAvatar(bot, msg.from.id),
        getAvatar(bot, target.id)
      ]);
      const width = template.width;
      const height = template.height;
      const sx = width / REF_W;
      const sy = height / REF_H;
      const canvas = createCanvas(width, height);
      const ctx = canvas.getContext("2d");
      ctx.drawImage(template, 0, 0, width, height);
      drawAvatar(ctx, avatar1, LEFT, sx, sy);
      drawAvatar(ctx, avatar2, RIGHT, sx, sy);

      const caption = `╔════════════════════╗
🫶 𝐁𝐄𝐒𝐓𝐔  ×  𝐁𝐄𝐒𝐓𝐈 🎀
╚════════════════════╝

👤 ${userLink(msg.from, "User")}
💞 ${userLink(target, "Friend")}

${CAPTIONS[Math.floor(Math.random() * CAPTIONS.length)]}

━━━━━━━━━━━━━━━━━━━
🪪 Credit ➤ 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍`;
      return bot.sendPhoto(chatId, canvas.toBuffer("image/png"), {
        caption,
        parse_mode: "HTML",
        reply_to_message_id: msg.message_id
      });
    } catch (error) {
      console.error("[BESTU] Telegram error:", error.message);
      return bot.sendMessage(chatId, "❌ Bestu-Besti ব্যানার তৈরি করা যায়নি। প্রোফাইল ছবি বা টেমপ্লেট লোড হচ্ছে না—পরে আবার চেষ্টা করুন।", {
        reply_to_message_id: msg.message_id
      });
    }
  }
};
