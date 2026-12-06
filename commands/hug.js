const axios = require("axios");
const fs = require("fs-extra");
const path = require("path");
const { createCanvas, loadImage } = require("canvas");

const AUTHOR = "𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍";
const CACHE_DIR = path.join(__dirname, "cache", "canvas");
const BACKGROUND_FILE = path.join(CACHE_DIR, "hugv1.png");
const BACKGROUND_URL = "https://drive.google.com/uc?export=download&id=1D5g9o1ICiqw4TmjsRg2g6dBGb2Pkg1EH";

async function getBackground() {
  await fs.ensureDir(CACHE_DIR);
  if (await fs.pathExists(BACKGROUND_FILE)) {
    try {
      return await loadImage(BACKGROUND_FILE);
    } catch (_) {
      await fs.remove(BACKGROUND_FILE);
    }
  }

  try {
    const response = await axios.get(BACKGROUND_URL, {
      responseType: "arraybuffer",
      timeout: 15000,
      maxContentLength: 12 * 1024 * 1024
    });
    const buffer = Buffer.from(response.data);
    const image = await loadImage(buffer);
    await fs.writeFile(BACKGROUND_FILE, buffer);
    return image;
  } catch (error) {
    console.warn("[hug] Background download failed; using generated background:", error.message);
    return null;
  }
}

async function getTelegramAvatar(bot, user) {
  try {
    const photos = await bot.getUserProfilePhotos(user.id, { limit: 1 });
    const photoSet = photos && photos.photos && photos.photos[0];
    if (!photoSet || !photoSet.length) return null;

    const bestPhoto = photoSet[photoSet.length - 1];
    const fileUrl = await bot.getFileLink(bestPhoto.file_id);
    const response = await axios.get(fileUrl, {
      responseType: "arraybuffer",
      timeout: 15000,
      maxContentLength: 8 * 1024 * 1024
    });
    return await loadImage(Buffer.from(response.data));
  } catch (error) {
    console.warn("[hug] Could not load Telegram profile photo:", error.message);
    return null;
  }
}

function drawAvatar(ctx, image, user, x, y, size) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x + size / 2, y + size / 2, size / 2, 0, Math.PI * 2);
  ctx.closePath();
  ctx.clip();

  if (image) {
    const scale = Math.max(size / image.width, size / image.height);
    const width = image.width * scale;
    const height = image.height * scale;
    ctx.drawImage(image, x + (size - width) / 2, y + (size - height) / 2, width, height);
  } else {
    ctx.fillStyle = "#e8a6c8";
    ctx.fillRect(x, y, size, size);
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 64px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const initial = String(user.first_name || user.username || "?").trim().charAt(0).toUpperCase();
    ctx.fillText(initial, x + size / 2, y + size / 2);
  }

  ctx.restore();
  ctx.save();
  ctx.beginPath();
  ctx.arc(x + size / 2, y + size / 2, size / 2 + 3, 0, Math.PI * 2);
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 7;
  ctx.stroke();
  ctx.restore();
}

async function makeHugImage(bot, sender, target) {
  const background = await getBackground();
  const width = background ? background.width : 512;
  const height = background ? background.height : 512;
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext("2d");

  if (background) {
    ctx.drawImage(background, 0, 0, width, height);
  } else {
    const gradient = ctx.createLinearGradient(0, 0, width, height);
    gradient.addColorStop(0, "#ffd6e7");
    gradient.addColorStop(1, "#b8d9ff");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = "rgba(255,255,255,0.45)";
    ctx.font = "bold 90px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("♥", width / 2, height / 2 + 30);
  }

  const scale = Math.min(width / 512, height / 512);
  const firstAvatar = await getTelegramAvatar(bot, sender);
  const secondAvatar = await getTelegramAvatar(bot, target);

  drawAvatar(ctx, firstAvatar, sender, 320 * scale, 100 * scale, 150 * scale);
  drawAvatar(ctx, secondAvatar, target, 280 * scale, 280 * scale, 130 * scale);

  return canvas.toBuffer("image/png");
}

function getTargetUser(msg) {
  if (msg.reply_to_message && msg.reply_to_message.from && !msg.reply_to_message.from.is_bot) {
    return msg.reply_to_message.from;
  }

  const entities = [...(msg.entities || []), ...(msg.caption_entities || [])];
  const textMention = entities.find(entity => entity.type === "text_mention" && entity.user);
  if (textMention) return textMention.user;

  return null;
}

function stylishCaption(name) {
  return `» 👑 ${AUTHOR} 👑
───────────────
» 🤗 ${name} তোমাকে
» 😘 জড়িয়ে ধরে হাগ দিলাম
───────────────
» 🧚‍♀️ ‿𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`;
}

module.exports = {
  name: "hug",
  version: "3.1.2",
  author: AUTHOR,
  role: 0,
  countDown: 5,
  shortDescription: "Hug someone 🥰",
  category: "canvas",
  guide: "/hug (কাউকে Reply দিন অথবা Telegram user mention করুন)",

  execute: async (bot, msg) => {
    if (!msg || !msg.chat || !msg.from) return;

    const target = getTargetUser(msg);
    if (!target) {
      return bot.sendMessage(msg.chat.id,
        `» 👑 ${AUTHOR} 👑
───────────────
» 🥺 যাকে হাগ দিতে চান,
» তার মেসেজে Reply দিয়ে /hug লিখুন।
» অথবা Telegram-এর user mention ব্যবহার করুন।
───────────────
» 🧚‍♀️ ‿𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`,
        { reply_to_message_id: msg.message_id }
      );
    }

    if (String(target.id) === String(msg.from.id)) {
      return bot.sendMessage(msg.chat.id, "নিজেকে হাগ দেওয়ার বদলে অন্য কাউকে Reply দিয়ে /hug দিন 🤗", {
        reply_to_message_id: msg.message_id
      });
    }

    try {
      const image = await makeHugImage(bot, msg.from, target);
      const displayName = [target.first_name, target.last_name].filter(Boolean).join(" ") || (target.username ? "@" + target.username : "বন্ধু");
      return await bot.sendPhoto(msg.chat.id, image, {
        caption: stylishCaption(displayName),
        reply_to_message_id: msg.message_id
      }, {
        filename: "hug.png",
        contentType: "image/png"
      });
    } catch (error) {
      console.error("[hug] Image generation failed:", error.message);
      return bot.sendMessage(msg.chat.id,
        `» 👑 ${AUTHOR} 👑
───────────────
» ❌ হাগ ছবিটি তৈরি করতে সমস্যা হয়েছে।
» 🤧 আবার চেষ্টা করুন।
───────────────
» 🧚‍♀️ ‿𝗡𝗜𝗝𝗛𝗨𝗌𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`,
        { reply_to_message_id: msg.message_id }
      );
    }
  }
};
