const axios = require("axios");
const fs = require("fs-extra");
const path = require("path");
const { createCanvas, loadImage } = require("canvas");
const userStore = require("../utils/userStore");

const AUTHOR_LOCK = "𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍";
const CACHE_DIR = path.join(__dirname, "cache", "fuck2");

function cachedUserByName(username) {
  const wanted = String(username || "").replace(/^@/, "").toLowerCase();
  if (!wanted) return null;
  const user = userStore.getAll().find(item =>
    String(item.username || "").replace(/^@/, "").toLowerCase() === wanted
  );
  return user ? { id: Number(user.userID), first_name: user.name || user.username, username: user.username } : null;
}

function resolveTarget(msg, args = []) {
  const replyUser = msg.reply_to_message?.from;
  if (replyUser && !replyUser.is_bot) return replyUser;

  const entities = [...(msg.entities || []), ...(msg.caption_entities || [])];
  const textMention = entities.find(e => e.type === "text_mention" && e.user);
  if (textMention?.user && !textMention.user.is_bot) return textMention.user;

  const forwarded = msg.forward_origin?.sender_user || msg.forward_from;
  if (forwarded && !forwarded.is_bot) return forwarded;

  const text = [args.join(" "), msg.text || "", msg.caption || ""].join(" ");
  const idMatch = text.match(/(?:^|\\s)(\\d{5,})(?=\\s|$)/);
  if (idMatch) {
    const stored = userStore.get(String(idMatch[1]));
    if (stored) return { id: Number(idMatch[1]), first_name: stored.name || "Telegram User", username: stored.username };
  }

  const mention = entities.find(e => e.type === "mention");
  let username = null;
  if (mention) {
    const source = msg.text || msg.caption || "";
    username = source.slice(mention.offset, mention.offset + mention.length);
  }
  if (!username) username = text.match(/(^|\\s)(@[A-Za-z0-9_]{5,32})(?=\\s|$)/)?.[2];
  return username ? cachedUserByName(username) : null;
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

function drawCircularAvatar(ctx, avatar, x, y, size) {
  const scale = Math.max(size / avatar.width, size / avatar.height);
  const width = avatar.width * scale;
  const height = avatar.height * scale;
  ctx.save();
  ctx.beginPath();
  ctx.arc(x + size / 2, y + size / 2, size / 2, 0, Math.PI * 2);
  ctx.closePath();
  ctx.clip();
  ctx.drawImage(avatar, x + (size - width) / 2, y + (size - height) / 2, width, height);
  ctx.restore();
}

async function createResult(bot, sender, target) {
  const [av1, av2] = await Promise.all([getAvatar(bot, sender.id), getAvatar(bot, target.id)]);
  const canvas = createCanvas(640, 420);
  const ctx = canvas.getContext("2d");

  // Neutral meme background; avatar positions follow the supplied template layout.
  const gradient = ctx.createLinearGradient(0, 0, 640, 420);
  gradient.addColorStop(0, "#26324a");
  gradient.addColorStop(1, "#bd6686");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 640, 420);

  ctx.fillStyle = "rgba(255,255,255,0.12)";
  ctx.fillRect(0, 0, 640, 420);
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 7;

  drawCircularAvatar(ctx, av1, 20, 300, 100);
  ctx.beginPath();
  ctx.arc(70, 350, 50, 0, Math.PI * 2);
  ctx.stroke();

  drawCircularAvatar(ctx, av2, 100, 20, 150);
  ctx.beginPath();
  ctx.arc(175, 95, 75, 0, Math.PI * 2);
  ctx.stroke();

  await fs.ensureDir(CACHE_DIR);
  const outPath = path.join(CACHE_DIR, `fuck2_result_${Date.now()}_${process.pid}.png`);
  await fs.writeFile(outPath, canvas.toBuffer("image/png"));
  return outPath;
}

module.exports = {
  config: {
    name: "fuck2",
    aliases: ["fck2"],
    version: "3.3",
    author: AUTHOR_LOCK,
    countDown: 5,
    role: 0,
    shortDescription: "Overlay two users avatars on template",
    longDescription: "Overlay two users avatars on another image template",
    category: "funny",
    guide: "/fuck2 @mention অথবা কারও মেসেজে reply দিয়ে /fuck2"
  },

  execute: async function (bot, msg, args = []) {
    if (!msg?.chat || !msg.from) return;

    const target = resolveTarget(msg, args);
    if (!target?.id) {
      return bot.sendMessage(msg.chat.id,
        `» 👑 ${AUTHOR_LOCK} 👑
───────────────
» ⚠️ 𝐏𝐥𝐞𝐚𝐬𝐞 𝐦𝐞𝐧𝐭𝐢𝐨𝐧 𝟏 𝐩𝐞𝐫𝐬𝐨𝐧
» 📌 𝐨𝐫 𝐫𝐞𝐩𝐥𝐲 𝐭𝐨 𝐚 𝐦𝐞𝐬𝐬𝐚𝐠𝐞
───────────────
» 🧚‍♀️ ‿𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`,
        { reply_to_message_id: msg.message_id }
      );
    }

    let outPath;
    try {
      outPath = await createResult(bot, msg.from, target);
      const successMsg =
`» 👑 ${AUTHOR_LOCK} 👑
───────────────
» 😹 দুইজনকে নিয়ে মজার Meme তৈরি হয়েছে!
» ✏️ নিজের পছন্দমতো ক্যাপশন পরে বদলে নিতে পারো।
───────────────
» 🧚‍♀️ ‿𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`;

      await bot.sendPhoto(msg.chat.id, fs.createReadStream(outPath), {
        caption: successMsg,
        reply_to_message_id: msg.message_id
      });
    } catch (err) {
      console.error("[fuck2] Telegram image generation failed:", err);
      await bot.sendMessage(msg.chat.id,
        `» 👑 ${AUTHOR_LOCK} 👑
───────────────
» ❌ 𝐄𝐫𝐫𝐨𝐫: ${String(err.message || err).slice(0, 250)}
───────────────
» 🧚‍♀️ ‿𝗡𝗜𝗉𝗇𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`,
        { reply_to_message_id: msg.message_id }
      );
    } finally {
      if (outPath) await fs.remove(outPath).catch(() => {});
    }
  }
};
