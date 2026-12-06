const axios = require("axios");
const fs = require("fs-extra");
const path = require("path");
const { createCanvas, loadImage } = require("canvas");
const userStore = require("../utils/userStore");

const AUTHOR = "𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍";
const BACKGROUND_URL = "https://i.ibb.co/Ld1J2cx6/598832374d5c.png";
const CACHE_DIR = path.join(__dirname, "cache", "gay2");

function findCachedUsername(username) {
  const wanted = String(username || "").replace(/^@/, "").toLowerCase();
  if (!wanted) return null;
  const match = userStore.getAll().find(user =>
    String(user.username || "").replace(/^@/, "").toLowerCase() === wanted
  );
  return match ? { id: Number(match.userID), first_name: match.name || match.username, username: match.username } : null;
}

function fromStoredId(id) {
  if (!/^\d{5,}$/.test(String(id || ""))) return null;
  const stored = userStore.get(String(id));
  return { id: Number(id), first_name: stored?.name || "বন্ধু", username: stored?.username || undefined };
}

function resolveTarget(msg, args = []) {
  const replyUser = msg.reply_to_message?.from;
  if (replyUser && !replyUser.is_bot) return replyUser;

  const entities = [...(msg.entities || []), ...(msg.caption_entities || [])];
  const textMention = entities.find(entity => entity.type === "text_mention" && entity.user);
  if (textMention?.user && !textMention.user.is_bot) return textMention.user;

  const forwardUser = msg.forward_origin?.sender_user || msg.forward_from;
  if (forwardUser && !forwardUser.is_bot) return forwardUser;

  if (msg.contact?.user_id) {
    const contactUser = fromStoredId(msg.contact.user_id);
    if (contactUser) return contactUser;
  }

  const text = [args.join(" "), msg.text || "", msg.caption || ""].join(" ");
  const idMatch = text.match(/(?:^|\s)(\d{5,})(?=\s|$)/);
  if (idMatch) {
    const byId = fromStoredId(idMatch[1]);
    if (byId) return byId;
  }

  const mentionEntity = entities.find(entity => entity.type === "mention");
  let username = null;
  if (mentionEntity) {
    const source = msg.text || msg.caption || "";
    username = source.slice(mentionEntity.offset, mentionEntity.offset + mentionEntity.length);
  }
  if (!username) {
    const usernameMatch = text.match(/(^|\s)(@[A-Za-z0-9_]{5,32})(?=\s|$)/);
    if (usernameMatch) username = usernameMatch[2];
  }
  if (username) return findCachedUsername(username);

  return null;
}

async function getAvatar(bot, userId) {
  try {
    const photos = await bot.getUserProfilePhotos(userId, { limit: 1 });
    const sizes = photos?.photos?.[0];
    if (!sizes?.length) return null;
    const url = await bot.getFileLink(sizes[sizes.length - 1].file_id);
    const response = await axios.get(url, {
      responseType: "arraybuffer",
      timeout: 15000,
      maxContentLength: 8 * 1024 * 1024
    });
    return await loadImage(Buffer.from(response.data));
  } catch (error) {
    console.warn("[gay2] Avatar unavailable:", error.message);
    return null;
  }
}

function drawAvatar(ctx, avatar, user, x, y, size) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(x + size / 2, y + size / 2, size / 2, 0, Math.PI * 2);
  ctx.clip();
  if (avatar) {
    const scale = Math.max(size / avatar.width, size / avatar.height);
    const w = avatar.width * scale;
    const h = avatar.height * scale;
    ctx.drawImage(avatar, x + (size - w) / 2, y + (size - h) / 2, w, h);
  } else {
    ctx.fillStyle = "#d8b4e2";
    ctx.fillRect(x, y, size, size);
    ctx.fillStyle = "#fff";
    ctx.font = "bold 38px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(user.first_name || "?").charAt(0).toUpperCase(), x + size / 2, y + size / 2);
  }
  ctx.restore();
}

async function makeImage(bot, sender, target) {
  let background = null;
  try {
    const response = await axios.get(BACKGROUND_URL, {
      responseType: "arraybuffer",
      timeout: 15000,
      maxContentLength: 12 * 1024 * 1024
    });
    background = await loadImage(Buffer.from(response.data));
  } catch (error) {
    console.warn("[gay2] Background unavailable:", error.message);
  }

  const width = background?.width || 512;
  const height = background?.height || 512;
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext("2d");
  if (background) {
    ctx.drawImage(background, 0, 0, width, height);
  } else {
    const gradient = ctx.createLinearGradient(0, 0, width, height);
    gradient.addColorStop(0, "#f7d6e0");
    gradient.addColorStop(1, "#d8f3dc");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = "#333";
    ctx.font = "bold 34px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("FUN EDIT", width / 2, height - 30);
  }

  const [senderAvatar, targetAvatar] = await Promise.all([
    getAvatar(bot, sender.id),
    getAvatar(bot, target.id)
  ]);
  const scale = Math.min(width / 512, height / 512);
  drawAvatar(ctx, senderAvatar, sender, 400 * scale, 170 * scale, 60 * scale);
  drawAvatar(ctx, targetAvatar, target, 210 * scale, 180 * scale, 60 * scale);

  await fs.ensureDir(CACHE_DIR);
  const filePath = path.join(CACHE_DIR, `edit_${Date.now()}_${process.pid}.png`);
  await fs.writeFile(filePath, canvas.toBuffer("image/png"));
  return filePath;
}

module.exports = {
  name: "gay2",
  version: "3.2",
  author: AUTHOR,
  countDown: 5,
  role: 0,
  category: "fun",
  shortDescription: "Two-user Telegram profile photo fun edit.",
  guide: "/gay2 @username | /gay2 (reply) | /gay2 USER_ID",

  execute: async (bot, msg, args = []) => {
    if (!msg?.chat || !msg.from) return;
    const target = resolveTarget(msg, args);

    if (!target?.id) {
      return bot.sendMessage(msg.chat.id,
        `» 👑 ${AUTHOR} 👑
───────────────
» ❌ ইউজার শনাক্ত করা যায়নি।
» 📩 তার মেসেজে Reply দিয়ে /gay2 লিখুন,
» অথবা আগে বটের দেখা @username / সংরক্ষিত ID দিন।
» ℹ️ Telegram অচেনা @username থেকে সরাসরি ID দেয় না।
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
» ⏳ ছবি তৈরি হচ্ছে, একটু অপেক্ষা করুন...
───────────────
» 🧚‍♀️ ‿𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`,
        { reply_to_message_id: msg.message_id }
      );

      filePath = await makeImage(bot, msg.from, target);
      const targetName = [target.first_name, target.last_name].filter(Boolean).join(" ") ||
        (target.username ? "@" + target.username : "বন্ধু");
      const caption = `» 👑 ${AUTHOR} 👑
───────────────
» 😄 তোমাদের জন্য মজার Photo Edit!
» 👤 Name: ${targetName}
» ✨ হাসি-ঠাট্টা চলুক, সম্মান বজায় থাকুক।
───────────────
» 🧚‍♀️ ‿𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`;
      return await bot.sendPhoto(msg.chat.id, fs.createReadStream(filePath), {
        caption,
        reply_to_message_id: msg.message_id
      });
    } catch (error) {
      console.error("[gay2] Failed:", error.message);
      return bot.sendMessage(msg.chat.id,
        "❌ ছবিটি তৈরি করা যায়নি। একটু পরে আবার চেষ্টা করুন।",
        { reply_to_message_id: msg.message_id }
      );
    } finally {
      if (filePath) await fs.remove(filePath).catch(() => {});
    }
  }
};
