const axios = require("axios");
const fs = require("fs-extra");
const path = require("path");
const { createCanvas, loadImage } = require("canvas");

const AUTHOR = "𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍";
const TEMPLATE_URL = "https://i.imgur.com/pkoB67f.jpeg";
const CACHE_DIR = path.join(__dirname, "cache", "goru2");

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
    console.warn("[goru2] Could not load Telegram avatar:", error.message);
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
    console.warn("[goru2] Template unavailable:", error.message);
    return null;
  }
}

function drawCircleAvatar(ctx, avatar, user, x, y, diameter) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x + diameter / 2, y + diameter / 2, diameter / 2, 0, Math.PI * 2);
  ctx.closePath();
  ctx.clip();

  if (avatar) {
    const scale = Math.max(diameter / avatar.width, diameter / avatar.height);
    const w = avatar.width * scale;
    const h = avatar.height * scale;
    ctx.drawImage(avatar, x + (diameter - w) / 2, y + (diameter - h) / 2, w, h);
  } else {
    ctx.fillStyle = "#d8b4e2";
    ctx.fillRect(x, y, diameter, diameter);
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 42px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const initial = String(user.first_name || user.username || "?").charAt(0).toUpperCase();
    ctx.fillText(initial, x + diameter / 2, y + diameter / 2);
  }
  ctx.restore();
}

async function createGoruImage(bot, sender, target) {
  const template = await getTemplate();
  const width = template ? template.width : 512;
  const height = template ? template.height : 512;
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext("2d");

  if (template) {
    ctx.drawImage(template, 0, 0, width, height);
  } else {
    const gradient = ctx.createLinearGradient(0, 0, width, height);
    gradient.addColorStop(0, "#d8f3dc");
    gradient.addColorStop(1, "#fff0c2");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = "#31572c";
    ctx.font = "bold 48px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("COW EDIT 🐄", width / 2, height - 35);
  }

  const [senderAvatar, targetAvatar] = await Promise.all([
    getAvatar(bot, sender.id),
    getAvatar(bot, target.id)
  ]);

  const scale = Math.min(width / 512, height / 512);
  drawCircleAvatar(ctx, senderAvatar, sender, 168 * scale, 153 * scale, 104 * scale);
  drawCircleAvatar(ctx, targetAvatar, target, 58 * scale, 288 * scale, 104 * scale);

  await fs.ensureDir(CACHE_DIR);
  const filePath = path.join(CACHE_DIR, `goru2_${Date.now()}_${process.pid}.png`);
  await fs.writeFile(filePath, canvas.toBuffer("image/png"));
  return filePath;
}

module.exports = {
  name: "goru2",
  version: "2.6.1",
  author: AUTHOR,
  countDown: 5,
  role: 0,
  category: "fun",
  shortDescription: "Funny cow photo edit with two Telegram profile pictures.",
  guide: "/goru2 — কারও মেসেজে Reply দিন অথবা Telegram User Mention করুন।",

  execute: async (bot, msg) => {
    if (!msg || !msg.chat || !msg.from) return;

    const target = await getTarget(msg);
    if (!target) {
      return bot.sendMessage(msg.chat.id,
        `» 👑 ${AUTHOR} 👑
───────────────
» 🐄 কার সঙ্গে মজার Cow Edit করবেন?
» 📌 তার মেসেজে Reply দিয়ে /goru2 লিখুন।
» অথবা Telegram User Mention ব্যবহার করুন।
───────────────
» 🧚‍♀️ ‿𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`,
        { reply_to_message_id: msg.message_id }
      );
    }

    let filePath;
    try {
      await bot.sendMessage(msg.chat.id,
        `» 👑 ${AUTHOR} 👑
───────────────
» ⏳ একটু অপেক্ষা করুন...
» 🐄 মজার Cow Edit তৈরি হচ্ছে!
───────────────
» 🧚‍♀️ ‿𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`,
        { reply_to_message_id: msg.message_id }
      );

      filePath = await createGoruImage(bot, msg.from, target);
      const targetName = [target.first_name, target.last_name].filter(Boolean).join(" ") ||
        (target.username ? "@" + target.username : "বন্ধু");
      const caption = `» 👑 ${AUTHOR} 👑
───────────────
» 🐄 এই নাও মজার Cow Edit!
» 👤 ${targetName}
» 😄 হাসি-ঠাট্টা চলুক, সবাই ভালো থেকো!
───────────────
» 🧚‍♀️ ‿𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`;

      return await bot.sendPhoto(msg.chat.id, fs.createReadStream(filePath), {
        caption,
        reply_to_message_id: msg.message_id
      });
    } catch (error) {
      console.error("[goru2] Failed:", error.message);
      return bot.sendMessage(msg.chat.id,
        `» 👑 ${AUTHOR} 👑
───────────────
» ❌ ছবিটি তৈরি করা যায়নি।
» 🔄 একটু পরে আবার চেষ্টা করুন।
───────────────
» 🧚‍♀️ ‿𝗡𝗜𝗝𝗇𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`,
        { reply_to_message_id: msg.message_id }
      );
    } finally {
      if (filePath) await fs.remove(filePath).catch(() => {});
    }
  }
};
