const axios = require("axios");
const path = require("path");
const fs = require("fs-extra");
const { createCanvas, loadImage } = require("canvas");

const AUTHOR = "𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍";
const CACHE_DIR = path.join(__dirname, "cache", "canvas");
const TEMPLATE_URL = "https://i.imgur.com/taT6Gb7.jpeg";

async function getTarget(msg) {
  if (msg.reply_to_message && msg.reply_to_message.from && !msg.reply_to_message.from.is_bot) {
    return msg.reply_to_message.from;
  }

  const entities = [...(msg.entities || []), ...(msg.caption_entities || [])];
  const mention = entities.find(item => item.type === "text_mention" && item.user);
  return mention ? mention.user : null;
}

async function getAvatar(bot, userId) {
  try {
    const photos = await bot.getUserProfilePhotos(userId, { limit: 1 });
    const photo = photos && photos.photos && photos.photos[0];
    if (!photo || !photo.length) return null;

    const file = photo[photo.length - 1];
    const url = await bot.getFileLink(file.file_id);
    const response = await axios.get(url, {
      responseType: "arraybuffer",
      timeout: 15000,
      maxContentLength: 8 * 1024 * 1024
    });
    return await loadImage(Buffer.from(response.data));
  } catch (error) {
    console.warn("[funnylook] Avatar unavailable:", error.message);
    return null;
  }
}

async function getTemplate() {
  try {
    const response = await axios.get(TEMPLATE_URL, {
      responseType: "arraybuffer",
      timeout: 15000,
      maxContentLength: 12 * 1024 * 1024
    });
    return await loadImage(Buffer.from(response.data));
  } catch (error) {
    console.warn("[funnylook] Template unavailable:", error.message);
    return null;
  }
}

function drawOvalAvatar(ctx, avatar, user, x, y, width, height) {
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(x + width / 2, y + height / 2, width / 2, height / 2, 0, 0, Math.PI * 2);
  ctx.closePath();
  ctx.clip();

  if (avatar) {
    const scale = Math.max(width / avatar.width, height / avatar.height);
    const drawWidth = avatar.width * scale;
    const drawHeight = avatar.height * scale;
    ctx.drawImage(avatar, x + (width - drawWidth) / 2, y + (height - drawHeight) / 2, drawWidth, drawHeight);
  } else {
    ctx.fillStyle = "#e7b4d1";
    ctx.fillRect(x, y, width, height);
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 48px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const initial = String(user.first_name || user.username || "?").charAt(0).toUpperCase();
    ctx.fillText(initial, x + width / 2, y + height / 2);
  }
  ctx.restore();
}

async function makeFunnyLook(bot, user) {
  await fs.ensureDir(CACHE_DIR);
  const template = await getTemplate();
  const width = template ? template.width : 512;
  const height = template ? template.height : 512;
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext("2d");

  if (template) {
    ctx.drawImage(template, 0, 0, width, height);
  } else {
    const gradient = ctx.createLinearGradient(0, 0, width, height);
    gradient.addColorStop(0, "#ffd8e8");
    gradient.addColorStop(1, "#c5dcff");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 72px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("FUN LOOK!", width / 2, height - 45);
  }

  const avatar = await getAvatar(bot, user.id);
  const scale = Math.min(width / 512, height / 512);
  drawOvalAvatar(ctx, avatar, user, 148 * scale, 82 * scale, 90 * scale, 110 * scale);

  return canvas.toBuffer("image/png");
}

module.exports = {
  name: "funnylook",
  version: "1.0.0",
  author: AUTHOR,
  role: 0,
  countDown: 5,
  shortDescription: "Create a funny look image from a Telegram profile photo",
  category: "fun",
  guide: "/funnylook — কারও মেসেজে Reply দিন অথবা Telegram User Mention করুন",

  execute: async (bot, msg) => {
    if (!msg || !msg.chat || !msg.from) return;

    const target = await getTarget(msg);
    if (!target) {
      return bot.sendMessage(msg.chat.id,
        `» 👑 ${AUTHOR} 👑
───────────────
» ❌ যাকে Funny Look দিতে চান,
» তার মেসেজে Reply দিয়ে /funnylook লিখুন।
» অথবা Telegram User Mention করুন।
───────────────
» 🧚‍♀️ ‿𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`,
        { reply_to_message_id: msg.message_id }
      );
    }

    try {
      const image = await makeFunnyLook(bot, target);
      const name = [target.first_name, target.last_name].filter(Boolean).join(" ") || (target.username ? "@" + target.username : "বন্ধু");
      const caption = `» 👑 ${AUTHOR} 👑
───────────────
» 😄 এই যে আমাদের নতুন
» ✨ Funny Look!
» 👤 Name: ${name}
» 🎉 সবাই মজা করো, ভালো থেকো!
───────────────
» 🧚‍♀️ ‿𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`;

      return await bot.sendPhoto(msg.chat.id, image, {
        caption,
        reply_to_message_id: msg.message_id
      }, {
        filename: "funnylook.png",
        contentType: "image/png"
      });
    } catch (error) {
      console.error("[funnylook] Failed:", error.message);
      return bot.sendMessage(msg.chat.id,
        `» 👑 ${AUTHOR} 👑
───────────────
» ❌ ছবিটি তৈরি করা যায়নি।
» 🤧 একটু পরে আবার চেষ্টা করুন।
───────────────
» 🧚‍♀️ ‿𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`,
        { reply_to_message_id: msg.message_id }
      );
    }
  }
};
