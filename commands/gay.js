const axios = require("axios");
const { createCanvas, loadImage } = require("canvas");
const fs = require("fs-extra");
const path = require("path");
const userStore = require("../utils/userStore");

const AUTHOR = "𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍";
const CACHE_DIR = path.join(__dirname, "cache", "gay");

function cachedUserByName(username) {
  const wanted = String(username || "").replace(/^@/, "").toLowerCase();
  if (!wanted) return null;
  const user = userStore.getAll().find(item =>
    String(item.username || "").replace(/^@/, "").toLowerCase() === wanted
  );
  return user ? {
    id: Number(user.userID),
    first_name: user.name || user.username,
    username: user.username
  } : null;
}

function cachedUserById(id) {
  if (!/^\d{5,}$/.test(String(id || ""))) return null;
  const user = userStore.get(String(id));
  return {
    id: Number(id),
    first_name: user?.name || "Telegram User",
    username: user?.username || undefined
  };
}

function resolveTarget(msg, args = []) {
  const replyUser = msg.reply_to_message?.from;
  if (replyUser && !replyUser.is_bot) return replyUser;

  const entities = [...(msg.entities || []), ...(msg.caption_entities || [])];
  const directMention = entities.find(e => e.type === "text_mention" && e.user);
  if (directMention?.user && !directMention.user.is_bot) return directMention.user;

  const forwarded = msg.forward_origin?.sender_user || msg.forward_from;
  if (forwarded && !forwarded.is_bot) return forwarded;

  const text = [args.join(" "), msg.text || "", msg.caption || ""].join(" ");
  const idMatch = text.match(/(?:^|\s)(\d{5,})(?=\s|$)/);
  if (idMatch) {
    const byId = cachedUserById(idMatch[1]);
    if (byId) return byId;
  }

  const mention = entities.find(e => e.type === "mention");
  let username = null;
  if (mention) {
    const source = msg.text || msg.caption || "";
    username = source.slice(mention.offset, mention.offset + mention.length);
  }
  if (!username) username = text.match(/(^|\s)(@[A-Za-z0-9_]{5,32})(?=\s|$)/)?.[2];
  if (username) {
    const byName = cachedUserByName(username);
    if (byName) return byName;
  }

  return msg.from;
}

async function getAvatar(bot, userId) {
  const photos = await bot.getUserProfilePhotos(userId, { limit: 1 });
  const sizes = photos?.photos?.[0];
  if (!sizes?.length) throw new Error("এই ইউজারের Telegram প্রোফাইল ছবি পাওয়া যায়নি।");
  const url = await bot.getFileLink(sizes[sizes.length - 1].file_id);
  const response = await axios.get(url, {
    responseType: "arraybuffer",
    timeout: 15000,
    maxContentLength: 8 * 1024 * 1024
  });
  return loadImage(Buffer.from(response.data));
}

async function makeRainbowAvatar(bot, user) {
  const avatar = await getAvatar(bot, user.id);
  const size = 512;
  const canvas = createCanvas(size, size);
  const ctx = canvas.getContext("2d");

  const scale = Math.max(size / avatar.width, size / avatar.height);
  const width = avatar.width * scale;
  const height = avatar.height * scale;
  ctx.drawImage(avatar, (size - width) / 2, (size - height) / 2, width, height);

  // Overlay a translucent rainbow on top of the avatar, preserving its details.
  ctx.save();
  ctx.globalCompositeOperation = "source-atop";
  ctx.globalAlpha = 0.38;
  const colors = ["#ff0000", "#ff8c00", "#ffff00", "#008000", "#0000ff", "#8b00ff"];
  const stripeWidth = size / colors.length;
  colors.forEach((color, index) => {
    ctx.fillStyle = color;
    ctx.fillRect(index * stripeWidth, 0, stripeWidth + 1, size);
  });
  ctx.restore();

  await fs.ensureDir(CACHE_DIR);
  const filePath = path.join(CACHE_DIR, `rainbow_${user.id}_${Date.now()}_${process.pid}.png`);
  await fs.writeFile(filePath, canvas.toBuffer("image/png"));
  return filePath;
}

module.exports = {
  config: {
    name: "gay",
    aliases: ["gay"],
    version: "1.3",
    author: AUTHOR,
    countDown: 5,
    role: 0,
    shortDescription: "Rainbow overlay on a Telegram profile photo.",
    longDescription: "Creates a rainbow avatar edit for yourself or a selected Telegram user.",
    category: "fun",
    guide: "/gay — নিজের ছবি | /gay @username | কারও মেসেজে Reply দিয়ে /gay"
  },

  execute: async function (bot, msg, args = []) {
    if (!msg?.chat || !msg.from) return;
    const target = resolveTarget(msg, args);
    let filePath;

    try {
      const waitMessage = await bot.sendMessage(msg.chat.id,
        `» 👑 ${AUTHOR} 👑
───────────────
» 🏳️‍🌈 প্রোফাইল ছবিতে Rainbow Effect তৈরি হচ্ছে...
» ⏳ একটু অপেক্ষা করুন।
───────────────
» 🧚‍♀️ ‿𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`,
        { reply_to_message_id: msg.message_id }
      );

      filePath = await makeRainbowAvatar(bot, target);
      const targetName = [target.first_name, target.last_name].filter(Boolean).join(" ") ||
        (target.username ? "@" + target.username : "Telegram User");
      await bot.sendPhoto(msg.chat.id, fs.createReadStream(filePath), {
        caption: `» 👑 ${AUTHOR} 👑
───────────────
» 🏳️‍🌈 Rainbow Avatar Edit!
» 👤 ${targetName}
───────────────
» 🧚‍♀️ ‿𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`,
        reply_to_message_id: msg.message_id
      });
      try { await bot.deleteMessage(msg.chat.id, waitMessage.message_id); } catch (_) {}
    } catch (error) {
      console.error("[gay] Image generation failed:", error.message);
      await bot.sendMessage(msg.chat.id,
        `» 👑 ${AUTHOR} 👑
───────────────
» ❌ ছবি তৈরি করা যায়নি।
» ℹ️ প্রোফাইল ছবি না থাকলে বা Telegram অনুমতি না দিলে এটি হতে পারে।
» 🔄 আবার চেষ্টা করুন।
───────────────
» 🧚‍♀️ ‿𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`,
        { reply_to_message_id: msg.message_id }
      );
    } finally {
      if (filePath) await fs.remove(filePath).catch(() => {});
    }
  }
};
