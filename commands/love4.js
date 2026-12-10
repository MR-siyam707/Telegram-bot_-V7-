const axios = require("axios");
const { createCanvas, loadImage } = require("canvas");
const GIFEncoder = require("gifencoder");
const fs = require("fs-extra");
const os = require("os");
const path = require("path");

const AUTHOR = "𝐒𝐈𝐘𝐀𝐌 𝐇𝐀𝐒𝐀𝐍";
const WIDTH = 1000;
const HEIGHT = 620;
const FRAMES = 36;

const loveMessages = [
  "তুমি কি আমার হবে! 🌹\nএকান্তই আমার! 😌",
  "তোমাদের দুজনকে একসাথে দেখে মনে হচ্ছে প্রেমের সিনেমা শুরু হয়ে গেছে! 🎬😂",
  "তোমাকে দেখলে হার্টবিট ফোরজি স্পিডে দৌড়ায়! 🙈",
  "বিনা নোটিশে একে অপরের হৃদয়ে ক্রাশ খাওয়ার জন্য ধন্যবাদ! 🤭",
  "তোমরা দুজন একসাথে থাকলে কিউপিডও লজ্জা পাবে! 🏹😂",
  "তোমাদের জুটি দেখে সিঙ্গেলদের WiFi পর্যন্ত বন্ধ হয়ে যাচ্ছে! 📶🤣",
  "চাঁদ আর তারার মতো তোমাদের জুটিটাও বেশ মানিয়েছে! 🌙💖",
  "এমন জুটি সচরাচর দেখা যায় না, নজর লাগা থেকে সাবধান! 🧿",
  "একজন আরেকজনকে দেখে হাসে, আর আমরা বসে বসে প্রেমের হিসাব করি! 😂",
  "তোমাদের দুজনকে দেখে মনে হচ্ছে ভাগ্য নিজেই ম্যাচমেকিং করেছে! 💍",
  "তোমাদের কেমিস্ট্রি দেখে বিজ্ঞানীরাও গবেষণা শুরু করবে! 🧪💕",
  "দুজনের হাসি একসাথে হলে পৃথিবীটাও সুন্দর লাগে! 🌸"
];

async function getAvatar(bot, userId) {
  try {
    const photos = await bot.getUserProfilePhotos(userId, { limit: 1 });
    if (!photos?.total_count || !photos.photos?.[0]?.length) return null;
    const file = photos.photos[0][photos.photos[0].length - 1];
    const url = await bot.getFileLink(file.file_id);
    const response = await axios.get(url, { responseType: "arraybuffer", timeout: 15000, maxContentLength: 8 * 1024 * 1024 });
    return await loadImage(Buffer.from(response.data));
  } catch {
    return null;
  }
}

function roundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawAvatar(ctx, avatar, cx, cy, radius, frame, reverse) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(frame * 0.13 * (reverse ? -1 : 1));
  ["#ffd700", "#ffffff", "#ff758f", "#ffd700"].forEach((color, i) => {
    ctx.beginPath();
    ctx.arc(0, 0, radius + 8, i * Math.PI / 2, i * Math.PI / 2 + Math.PI * 0.7);
    ctx.strokeStyle = color;
    ctx.lineWidth = 5;
    ctx.stroke();
  });
  ctx.restore();

  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.clip();
  if (avatar) {
    const scale = Math.max((radius * 2) / avatar.width, (radius * 2) / avatar.height);
    const w = avatar.width * scale;
    const h = avatar.height * scale;
    ctx.drawImage(avatar, cx - w / 2, cy - h / 2, w, h);
  } else {
    ctx.fillStyle = "#b83b70";
    ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
    ctx.fillStyle = "#fff";
    ctx.font = "bold 70px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("❤", cx, cy);
  }
  ctx.restore();
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.strokeStyle = "#fff";
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();
}

function drawFrame(ctx, frame, avatar1, avatar2, senderName, targetName, score) {
  const bg = ctx.createLinearGradient(frame * 3, 0, WIDTH - frame * 2, HEIGHT);
  bg.addColorStop(0, "#1a051d");
  bg.addColorStop(0.35, "#4a0e36");
  bg.addColorStop(0.7, "#7b113a");
  bg.addColorStop(1, "#240726");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  [[260, 290], [740, 290]].forEach(([x, y], i) => {
    const glow = ctx.createRadialGradient(x, y, 0, x, y, 260);
    glow.addColorStop(0, i ? "rgba(255,117,143,0.28)" : "rgba(255,77,148,0.28)");
    glow.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(x - 260, y - 260, 520, 520);
  });

  roundedRect(ctx, 36, 36, WIDTH - 72, HEIGHT - 72, 32);
  ctx.fillStyle = "rgba(255,255,255,0.05)";
  ctx.fill();
  ctx.strokeStyle = "#ffd700";
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.fillStyle = "#ffe5ec";
  ctx.font = "bold 34px sans-serif";
  ctx.fillText("✨ SPECIAL LOVE GIFT CARD ✨", WIDTH / 2, 108);
  ctx.fillStyle = "#ffd166";
  ctx.font = "italic 19px sans-serif";
  ctx.fillText("A Token of Pure Affection & Endless Memories", WIDTH / 2, 140);

  drawAvatar(ctx, avatar1, 255, 290, 95, frame, false);
  drawAvatar(ctx, avatar2, 745, 290, 95, frame, true);

  const pulse = 1 + Math.sin(frame * 0.35) * 0.13;
  ctx.save();
  ctx.translate(500, 295);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = "#ff0a54";
  ctx.strokeStyle = "#ffd700";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 28);
  ctx.bezierCurveTo(-75, -40, -38, -95, 0, -45);
  ctx.bezierCurveTo(38, -95, 75, -40, 0, 28);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = "#fff";
  ctx.font = "bold 24px sans-serif";
  ctx.fillText(score + "%", 500, 292);
  ctx.font = "bold 12px sans-serif";
  ctx.fillStyle = "#ffe5ec";
  ctx.fillText("SOULMATES", 500, 310);

  for (const [name, x, label] of [[senderName, 255, "💝 FROM"], [targetName, 745, "💖 TO MY SPECIAL ONE"]]) {
    roundedRect(ctx, x - 145, 408, 290, 44, 22);
    ctx.fillStyle = "rgba(255,20,80,0.4)";
    ctx.fill();
    ctx.strokeStyle = "#ffd166";
    ctx.stroke();
    ctx.fillStyle = "#fff";
    ctx.font = "bold 21px sans-serif";
    ctx.fillText(Array.from(String(name)).slice(0, 18).join(""), x, 436);
    ctx.fillStyle = "#ffb3c6";
    ctx.font = "bold 13px sans-serif";
    ctx.fillText(label, x, 475);
  }

  ctx.fillStyle = "#fff0f3";
  ctx.font = "italic 19px sans-serif";
  ctx.fillText("Every moment with you feels like the sweetest gift of my life.", 500, 530);
  ctx.fillStyle = "#ffd700";
  ctx.font = "bold 14px sans-serif";
  ctx.fillText("🎁 OFFICIAL LOVE GIFT • CREATED BY 𝐒𝐈𝐘𝐀𝐌 𝐇𝐀𝐒𝐀𝐍", 500, 565);
}

async function createAnimatedGif({ bot, sender, target, senderName, targetName, score }) {
  const [avatar1, avatar2] = await Promise.all([
    getAvatar(bot, sender.id),
    getAvatar(bot, target.id)
  ]);
  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "tg-love4-"));
  const outputPath = path.join(tempDir, "love4.gif");
  try {
    const canvas = createCanvas(WIDTH, HEIGHT);
    const ctx = canvas.getContext("2d");
    const encoder = new GIFEncoder(WIDTH, HEIGHT);
    const output = fs.createWriteStream(outputPath);
    const finished = new Promise((resolve, reject) => {
      output.on("finish", resolve);
      output.on("error", reject);
      encoder.on("error", reject);
    });
    encoder.createReadStream().pipe(output);
    encoder.start();
    encoder.setRepeat(0);
    encoder.setDelay(90);
    encoder.setQuality(10);
    for (let frame = 0; frame < FRAMES; frame++) {
      drawFrame(ctx, frame, avatar1, avatar2, senderName, targetName, score);
      encoder.addFrame(ctx);
    }
    encoder.finish();
    await finished;
    return await fs.readFile(outputPath);
  } finally {
    await fs.remove(tempDir).catch(() => {});
  }
}

function getTarget(msg, args, bot) {
  if (msg.reply_to_message?.from) return Promise.resolve(msg.reply_to_message.from);
  const entities = msg.entities || msg.caption_entities || [];
  const text = msg.text || msg.caption || "";
  const mentionEntity = entities.find(entity => entity.type === "text_mention" && entity.user);
  if (mentionEntity?.user) return Promise.resolve(mentionEntity.user);
  const username = text.match(/@([a-zA-Z0-9_]{5,})/)?.[1] || args.find(arg => /^@[a-zA-Z0-9_]{5,}$/.test(arg))?.slice(1);
  if (username) return bot.getChat("@" + username);
  return Promise.resolve(null);
}

module.exports = {
  config: {
    name: "love4",
    aliases: ["lo3"],
    version: "2.0.0",
    author: AUTHOR,
    countDown: 5,
    role: 0,
    shortDescription: {
      en: "Create an animated romantic Love Gift Card",
      bn: "রোমান্টিক অ্যানিমেটেড লাভ গিফট কার্ড"
    },
    longDescription: {
      en: "Creates an animated GIF gift card with profile pictures, names and random messages.",
      bn: "প্রোফাইল ছবি, নাম এবং রেনডম বাংলা মেসেজসহ অ্যানিমেটেড লাভ কার্ড তৈরি করে।"
    },
    category: "love",
    guide: {
      en: "{pn} [@mention | reply]",
      bn: "{pn} [@মেনশন অথবা রিপ্লাই]"
    }
  },

  onStart: async function ({ bot, msg, args = [] }) {
    const chatId = msg.chat.id;
    const messageId = msg.message_id;
    let waitMessage;
    try {
      const target = await getTarget(msg, args, bot);
      if (!target?.id) {
        return bot.sendMessage(chatId, "🙆 তাকে লাভ গিফট পাঠাতে চাইলে কাউকে @মেনশন করো অথবা তার মেসেজে রিপ্লাই দাও 💖", { reply_to_message_id: messageId });
      }
      if (Number(target.id) === Number(msg.from.id)) {
        return bot.sendMessage(chatId, "🙄 নিজেকে নিজে লাভ গিফট দেওয়া যায় না! 💋", { reply_to_message_id: messageId });
      }

      waitMessage = await bot.sendMessage(chatId, "💖 তোমাদের জন্য Animated Love Gift Card তৈরি হচ্ছে...", { reply_to_message_id: messageId });
      const senderName = String(msg.from.first_name || "Sweetheart").slice(0, 30);
      const targetName = String(target.first_name || target.title || target.username || "My Love").slice(0, 30);
      const score = Math.floor(Math.random() * 16) + 85;
      const randomMessage = loveMessages[Math.floor(Math.random() * loveMessages.length)];
      const animation = await createAnimatedGif({ bot, sender: msg.from, target, senderName, targetName, score });
      await bot.sendAnimation(chatId, animation, {
        caption: `╭ 𝐋𝐎𝐕𝐄 𝐆𝐈𝐅𝐓 𝐂𝐀𝐑𝐃 ╮\n┃ 💖 𝐅𝐫𝐨𝐦: ${senderName}\n┃ 💝 𝐓𝐨: ${targetName}\n┃ 💞 𝐋𝐨𝐯𝐞 𝐌𝐚𝐭𝐜𝐡: ${score}%\n╰───────────────╯\n${randomMessage}\n\n👑 OWNER: SIYAM HASAN`,
        reply_to_message_id: messageId
      });
      if (waitMessage?.message_id) {
        await bot.deleteMessage(chatId, waitMessage.message_id).catch(() => {});
      }
    } catch (error) {
      console.error("[LOVE4] Telegram command error:", error);
      if (waitMessage?.message_id) {
        await bot.deleteMessage(chatId, waitMessage.message_id).catch(() => {});
      }
      return bot.sendMessage(chatId, "❌ Animated Love Gift Card তৈরি করতে সমস্যা হয়েছে। প্রোফাইল ছবি বা GIF encoder পরীক্ষা করে আবার চেষ্টা করো।", { reply_to_message_id: messageId });
    }
  }
};
