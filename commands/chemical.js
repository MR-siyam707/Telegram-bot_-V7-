const { createCanvas, loadImage } = require("canvas");
const axios = require("axios");
const fs = require("fs-extra");
const path = require("path");
const userStore = require("../utils/userStore");

const AUTHOR = "𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒َان";
const CACHE_DIR = path.join(__dirname, "cache", "chemical");

function findCachedUser(username) {
  const key = String(username || "").replace(/^@/, "").toLowerCase();
  const found = userStore.getAll().find(item =>
    String(item.username || "").replace(/^@/, "").toLowerCase() === key
  );
  return found ? {
    id: Number(found.userID),
    first_name: found.name || found.username,
    username: found.username
  } : null;
}

function resolveTarget(msg, args = []) {
  const replyUser = msg.reply_to_message?.from;
  if (replyUser && !replyUser.is_bot) return replyUser;

  const entities = [...(msg.entities || []), ...(msg.caption_entities || [])];
  const textMention = entities.find(item => item.type === "text_mention" && item.user);
  if (textMention?.user && !textMention.user.is_bot) return textMention.user;

  const forwarded = msg.forward_origin?.sender_user || msg.forward_from;
  if (forwarded && !forwarded.is_bot) return forwarded;

  const text = [args.join(" "), msg.text || "", msg.caption || ""].join(" ");
  const idMatch = text.match(/(?:^|\s)(\d{5,})(?=\s|$)/);
  if (idMatch) {
    const saved = userStore.get(idMatch[1]);
    if (saved) return {
      id: Number(idMatch[1]),
      first_name: saved.name || "Telegram User",
      username: saved.username
    };
  }

  const mention = entities.find(item => item.type === "mention");
  let username = null;
  if (mention) {
    const source = msg.text || msg.caption || "";
    username = source.slice(mention.offset, mention.offset + mention.length);
  }
  username ||= text.match(/(^|\s)(@[A-Za-z0-9_]{5,32})(?=\s|$)/)?.[2];
  if (username) {
    const cached = findCachedUser(username);
    if (cached) return cached;
  }
  return msg.from;
}

async function getAvatar(bot, user) {
  const photos = await bot.getUserProfilePhotos(user.id, { limit: 1 });
  const sizes = photos?.photos?.[0];
  if (!sizes?.length) throw new Error("এই Telegram ব্যবহারকারীর প্রোফাইল ছবি পাওয়া যায়নি।");
  const url = await bot.getFileLink(sizes[sizes.length - 1].file_id);
  const response = await axios.get(url, {
    responseType: "arraybuffer",
    timeout: 15000,
    maxContentLength: 8 * 1024 * 1024
  });
  return loadImage(Buffer.from(response.data));
}

function drawCentered(ctx, text, x, y, maxWidth) {
  let value = String(text || "");
  while (value.length > 3 && ctx.measureText(value).width > maxWidth) {
    value = value.slice(0, -2) + "…";
  }
  ctx.fillText(value, x, y);
}

async function createPoster(bot, user, crime, bounty) {
  const avatar = await getAvatar(bot, user);
  const width = 800;
  const height = 1000;
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#0a0a0f";
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = "rgba(255, 0, 85, 0.15)";
  ctx.lineWidth = 1;
  for (let y = 0; y < height; y += 20) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }

  ctx.shadowColor = "#ff0055";
  ctx.shadowBlur = 25;
  ctx.strokeStyle = "#ff0055";
  ctx.lineWidth = 8;
  ctx.strokeRect(25, 25, width - 50, height - 50);
  ctx.shadowBlur = 0;
  ctx.strokeStyle = "#ffe600";
  ctx.lineWidth = 2;
  ctx.strokeRect(38, 38, width - 76, height - 76);

  ctx.textAlign = "center";
  ctx.shadowColor = "#ff0055";
  ctx.shadowBlur = 18;
  ctx.fillStyle = "#ff0055";
  ctx.font = "bold 88px sans-serif";
  ctx.fillText("WANTED", width / 2, 130);
  ctx.shadowBlur = 0;
  ctx.fillStyle = "#ffe600";
  ctx.font = "bold 21px sans-serif";
  ctx.fillText("JUST FOR FUN • FRIENDLY FUN ALERT", width / 2, 170);

  ctx.strokeStyle = "#ff0055";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(70, 195);
  ctx.lineTo(width - 70, 195);
  ctx.stroke();

  ctx.fillStyle = "#151520";
  ctx.fillRect(220, 220, 360, 360);
  ctx.strokeStyle = "#00f0ff";
  ctx.lineWidth = 5;
  ctx.strokeRect(220, 220, 360, 360);

  const scale = Math.max(340 / avatar.width, 340 / avatar.height);
  const dw = avatar.width * scale;
  const dh = avatar.height * scale;
  ctx.save();
  ctx.beginPath();
  ctx.rect(230, 230, 340, 340);
  ctx.clip();
  ctx.drawImage(avatar, 400 - dw / 2, 400 - dh / 2, dw, dh);
  ctx.restore();

  ctx.save();
  ctx.translate(400, 400);
  ctx.rotate(-0.18);
  ctx.fillStyle = "rgba(255, 0, 0, 0.82)";
  ctx.fillRect(-160, -34, 320, 68);
  ctx.strokeStyle = "#fff";
  ctx.lineWidth = 3;
  ctx.strokeRect(-160, -34, 320, 68);
  ctx.fillStyle = "#fff";
  ctx.font = "bold 38px sans-serif";
  ctx.fillText("FUN ALERT", 0, 13);
  ctx.restore();

  const name = [user.first_name, user.last_name].filter(Boolean).join(" ") ||
    (user.username ? "@" + user.username : "Telegram User");
  ctx.shadowColor = "#fff";
  ctx.shadowBlur = 8;
  ctx.fillStyle = "#fff";
  ctx.font = "bold 34px sans-serif";
  drawCentered(ctx, name, 400, 635, 660);

  ctx.shadowBlur = 0;
  ctx.fillStyle = "#ff0055";
  ctx.font = "bold 24px sans-serif";
  ctx.fillText("FRIENDLY CHARGE / মজার অভিযোগ", 400, 690);
  ctx.fillStyle = "#00f0ff";
  ctx.font = "22px sans-serif";
  drawCentered(ctx, crime, 400, 735, 660);

  ctx.fillStyle = "#121520";
  ctx.fillRect(80, 775, 640, 110);
  ctx.strokeStyle = "#ffe600";
  ctx.lineWidth = 3;
  ctx.strokeRect(80, 775, 640, 110);
  ctx.fillStyle = "#ffe600";
  ctx.font = "bold 23px sans-serif";
  ctx.fillText("✨ FUN REWARD ✨", 400, 815);
  ctx.fillStyle = "#fff";
  ctx.font = "bold 43px sans-serif";
  ctx.fillText(bounty, 400, 860);

  ctx.fillStyle = "#ff0055";
  ctx.font = "bold 18px sans-serif";
  ctx.fillText("OWNER: SIYAM-HASAN | NIJHUM CHATBOT", 400, 940);

  await fs.ensureDir(CACHE_DIR);
  const filePath = path.join(CACHE_DIR, `wanted_${user.id}_${Date.now()}_${process.pid}.png`);
  await fs.writeFile(filePath, canvas.toBuffer("image/png"));
  return { filePath, name };
}

const crimes = [
  "রাত ২টায় বিরিয়ানির ছবি দিয়ে বন্ধুদের লোভ দেখানো!",
  "মেসেজ দেখে পরে রিপ্লাই দেওয়ার কথা ভুলে যাওয়া!",
  "গ্রুপে একের পর এক স্টিকার পাঠানো!",
  "পরীক্ষার আগে ‘কিছুই পড়িনি’ বলে সবাইকে ভয় দেখানো!",
  "চায়ের কাপ হাতে নিয়ে আড্ডা শেষ না করা!"
];

module.exports = {
  config: {
    name: "chemical",
    aliases: ["bounty", "কেমিনাল", "ধরো"],
    version: "3.1",
    author: AUTHOR,
    countDown: 5,
    role: 0,
    shortDescription: "Create a playful wanted-style poster.",
    longDescription: "Makes a fictional fun-alert poster using a Telegram profile photo.",
    category: "fun",
    guide: "/chemical | /chemical @username | কারও মেসেজে Reply দিয়ে /chemical"
  },

  execute: async function (bot, msg, args = []) {
    if (!msg?.chat || !msg.from) return;
    if (module.exports.config.author !== AUTHOR) {
      return bot.sendMessage(msg.chat.id, "⛔ This file is locked! Author change detected.", {
        reply_to_message_id: msg.message_id
      });
    }

    const target = resolveTarget(msg, args);
    const crime = crimes[Math.floor(Math.random() * crimes.length)];
    const bounty = (Math.floor(Math.random() * 45) + 5) * 1000000;
    const formattedBounty = bounty.toLocaleString("en-US") + " fun points";
    let filePath;

    try {
      const poster = await createPoster(bot, target, crime, formattedBounty);
      filePath = poster.filePath;
      const caption = `» 👑 𝗢𝗪𝗡𝗘𝗥 : 𝆠፝𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍
───────────────
🚨 𝗙𝗨𝗡 𝗔𝗟𝗘𝗥𝗧 🚨
───────────────
👤 নাম: ${poster.name}
📌 মজার অভিযোগ: ${crime}
✨ রিওয়ার্ড: ${formattedBounty}

⚠️ এটি সম্পূর্ণ কাল্পনিক মজার পোস্টার।
───────────────
» 🧚‍♀️ 𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`;
      await bot.sendPhoto(msg.chat.id, fs.createReadStream(filePath), {
        caption,
        reply_to_message_id: msg.message_id
      });
    } catch (error) {
      console.error("[chemical] Poster generation failed:", error.message);
      await bot.sendMessage(msg.chat.id,
        "❌ পোস্টার তৈরি করা যায়নি। Telegram প্রোফাইল ছবি না থাকলে বা অনুমতি না দিলে আবার চেষ্টা করুন।",
        { reply_to_message_id: msg.message_id }
      );
    } finally {
      if (filePath) await fs.remove(filePath).catch(() => {});
    }
  }
};
