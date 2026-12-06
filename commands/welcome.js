const fs = require("fs-extra");
const path = require("path");
const axios = require("axios");
const Canvas = require("canvas");
const GIFEncoder = require("gifencoder");
const config = require("../config");

const DATA_DIR = path.join(__dirname, "..", "data");
const SETTINGS_FILE = path.join(DATA_DIR, "welcome-settings.json");
const CACHE_DIR = path.join(__dirname, "..", "cache");
const WIDTH = 960;
const HEIGHT = 540;

const palettes = [
  { a: "#00eaff", b: "#8b5cff", c: "#ff39c8", bg: "#080d22" },
  { a: "#ffb52e", b: "#ff3d7f", c: "#7c4dff", bg: "#160b1b" },
  { a: "#35ff9a", b: "#00b8ff", c: "#b5f7ff", bg: "#06191d" },
  { a: "#ff4d4d", b: "#ffb347", c: "#ff4fd8", bg: "#1c0913" },
  { a: "#d9f2ff", b: "#6d7cff", c: "#c45cff", bg: "#090d20" }
];

function readSettings() {
  try {
    fs.ensureDirSync(DATA_DIR);
    return fs.existsSync(SETTINGS_FILE) ? fs.readJsonSync(SETTINGS_FILE) : {};
  } catch (_) {
    return {};
  }
}

function saveSettings(data) {
  fs.ensureDirSync(DATA_DIR);
  fs.writeJsonSync(SETTINGS_FILE, data, { spaces: 2 });
}

function displayName(user) {
  if (!user) return "Unknown";
  return [user.first_name, user.last_name].filter(Boolean).join(" ") || user.username || String(user.id || "Unknown");
}

async function getPhoto(bot, userId, isChat = false) {
  try {
    let fileId;
    if (isChat) {
      const chat = await bot.getChat(userId);
      fileId = chat.photo && (chat.photo.big_file_id || chat.photo.small_file_id);
    } else {
      const photos = await bot.getUserProfilePhotos(userId, { limit: 1 });
      const photo = photos.photos && photos.photos[0];
      if (photo && photo.length) fileId = photo[photo.length - 1].file_id;
    }
    if (!fileId) return null;
    const url = await bot.getFileLink(fileId);
    const response = await axios.get(url, { responseType: "arraybuffer", timeout: 12000 });
    return await Canvas.loadImage(Buffer.from(response.data));
  } catch (_) {
    return null;
  }
}

function roundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawAvatar(ctx, image, x, y, radius, palette, phase, seed) {
  ctx.save();
  const pulse = Math.sin(phase * 0.35 + seed) * 5;
  const ringRadius = radius + 12 + pulse;
  const gradient = ctx.createLinearGradient(x - ringRadius, y - ringRadius, x + ringRadius, y + ringRadius);
  gradient.addColorStop(0, palette.a);
  gradient.addColorStop(0.5, palette.b);
  gradient.addColorStop(1, palette.c);
  ctx.shadowColor = palette.a;
  ctx.shadowBlur = 22 + Math.abs(pulse) * 2;
  ctx.strokeStyle = gradient;
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.arc(x, y, ringRadius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.shadowBlur = 0;

  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.clip();
  if (image) {
    const scale = Math.max((radius * 2) / image.width, (radius * 2) / image.height);
    const w = image.width * scale;
    const h = image.height * scale;
    ctx.drawImage(image, x - w / 2, y - h / 2, w, h);
  } else {
    ctx.fillStyle = "#17223d";
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 64px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("?", x, y);
  }
  ctx.restore();

  ctx.strokeStyle = "rgba(255,255,255,.95)";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x, y, radius + 1, 0, Math.PI * 2);
  ctx.stroke();

  // Animated soundwave bars around each profile ring.
  ctx.strokeStyle = palette.c;
  ctx.lineWidth = 3;
  for (let i = 0; i < 48; i++) {
    const angle = (Math.PI * 2 * i) / 48 + phase * 0.035;
    const wave = 7 + Math.abs(Math.sin(i * 1.7 + phase * 0.22 + seed)) * 15;
    const inner = radius + 22 + pulse;
    const outer = inner + wave;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(angle) * inner, y + Math.sin(angle) * inner);
    ctx.lineTo(x + Math.cos(angle) * outer, y + Math.sin(angle) * outer);
    ctx.stroke();
  }
  ctx.restore();
}

function fitText(ctx, text, maxWidth, startSize, fontFace = "sans-serif") {
  let size = startSize;
  do {
    ctx.font = `bold ${size}px ${fontFace}`;
    if (ctx.measureText(text).width <= maxWidth) break;
    size -= 2;
  } while (size > 18);
  return size;
}

function drawFrame(ctx, frame, palette, addedBy, newcomer, groupName, memberNo, photos) {
  const t = frame;
  const bg = ctx.createLinearGradient(0, 0, WIDTH, HEIGHT);
  bg.addColorStop(0, palette.bg);
  bg.addColorStop(0.55, "#10152f");
  bg.addColorStop(1, "#070914");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // Moving neon ambience.
  for (let i = 0; i < 9; i++) {
    const x = (i * 137 + t * 9) % WIDTH;
    const y = 35 + (i % 3) * 190;
    const glow = ctx.createRadialGradient(x, y, 2, x, y, 115);
    glow.addColorStop(0, palette.b + "55");
    glow.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(x - 115, y - 115, 230, 230);
  }

  ctx.save();
  ctx.shadowColor = palette.a;
  ctx.shadowBlur = 25;
  const border = ctx.createLinearGradient(20, 20, WIDTH - 20, HEIGHT - 20);
  border.addColorStop(0, palette.a);
  border.addColorStop(0.5, "#f8fbff");
  border.addColorStop(1, palette.c);
  ctx.strokeStyle = border;
  ctx.lineWidth = 13;
  roundedRect(ctx, 15, 15, WIDTH - 30, HEIGHT - 30, 32);
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = "rgba(255,255,255,.72)";
  ctx.lineWidth = 2;
  roundedRect(ctx, 31, 31, WIDTH - 62, HEIGHT - 62, 24);
  ctx.stroke();
  ctx.restore();

  drawAvatar(ctx, photos.addedBy, 190, 175, 68, palette, t, 0.2);
  drawAvatar(ctx, photos.group, 480, 175, 68, palette, t, 1.8);
  drawAvatar(ctx, photos.newcomer, 770, 175, 68, palette, t, 3.4);

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#ffffff";
  ctx.shadowColor = palette.b;
  ctx.shadowBlur = 18;
  ctx.font = "bold 23px sans-serif";
  ctx.fillText("＋", 335, 175);
  ctx.fillText("＋", 625, 175);
  ctx.shadowBlur = 0;

  const titleSize = fitText(ctx, "WELCOME", 700, 92, "sans-serif");
  ctx.font = `900 ${titleSize}px sans-serif`;
  ctx.shadowColor = palette.a;
  ctx.shadowBlur = 25;
  ctx.lineWidth = 3;
  ctx.strokeStyle = "#ffffff";
  ctx.strokeText("WELCOME", WIDTH / 2, 325);
  const titleGradient = ctx.createLinearGradient(180, 280, 780, 365);
  titleGradient.addColorStop(0, "#ffffff");
  titleGradient.addColorStop(0.45, palette.a);
  titleGradient.addColorStop(1, palette.c);
  ctx.fillStyle = titleGradient;
  ctx.fillText("WELCOME", WIDTH / 2, 325);
  ctx.shadowBlur = 0;

  ctx.font = "bold 23px sans-serif";
  ctx.fillStyle = "#ffffff";
  ctx.fillText(addedBy, 190, 270);
  ctx.fillText("GROUP", 480, 270);
  ctx.fillText(newcomer, 770, 270);

  ctx.fillStyle = "rgba(3,8,22,.88)";
  ctx.strokeStyle = palette.b;
  ctx.lineWidth = 3;
  roundedRect(ctx, 105, 390, 750, 105, 22);
  ctx.fill();
  ctx.stroke();

  ctx.font = "bold 21px sans-serif";
  ctx.fillStyle = palette.a;
  ctx.fillText(`GROUP  •  ${groupName}`, WIDTH / 2, 420);
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 24px sans-serif";
  ctx.fillText(`ADDED BY  •  ${addedBy}`, WIDTH / 2, 452);
  ctx.fillStyle = palette.c;
  ctx.fillText(`NEW MEMBER  •  ${newcomer}   |   MEMBER #${memberNo}`, WIDTH / 2, 482);
}

async function createWelcomeGif(data) {
  fs.ensureDirSync(CACHE_DIR);
  const filePath = path.join(CACHE_DIR, `welcome_${data.chatId}_${Date.now()}.gif`);
  const canvas = Canvas.createCanvas(WIDTH, HEIGHT);
  const ctx = canvas.getContext("2d");
  const encoder = new GIFEncoder(WIDTH, HEIGHT);
  const output = fs.createWriteStream(filePath);
  encoder.createReadStream().pipe(output);
  encoder.start();
  encoder.setRepeat(0);
  encoder.setDelay(90);
  encoder.setQuality(10);

  for (let frame = 0; frame < 32; frame++) {
    drawFrame(ctx, frame, data.palette, data.addedBy, data.newcomer, data.groupName, data.memberNo, data.photos);
    encoder.addFrame(ctx);
  }
  encoder.finish();

  await new Promise((resolve, reject) => {
    output.on("finish", resolve);
    output.on("error", reject);
  });
  return filePath;
}

async function sendWelcome(bot, msg, member) {
  const chatId = msg.chat.id;
  const actor = msg.from || null;
  const newcomer = member;
  let memberNo = 0;
  try { memberNo = await bot.getChatMemberCount(chatId); } catch (_) {}
  const [addedByPhoto, groupPhoto, newcomerPhoto] = await Promise.all([
    actor ? getPhoto(bot, actor.id) : Promise.resolve(null),
    getPhoto(bot, chatId, true),
    getPhoto(bot, newcomer.id)
  ]);

  const addedBy = displayName(actor);
  const newName = displayName(newcomer);
  const groupName = msg.chat.title || "Our Group";
  const palette = palettes[Math.floor(Math.random() * palettes.length)];
  const filePath = await createWelcomeGif({
    chatId, addedBy, newcomer: newName, groupName,
    memberNo: memberNo || "—", palette,
    photos: { addedBy: addedByPhoto, group: groupPhoto, newcomer: newcomerPhoto }
  });

  const caption = `🎉 𝐖𝐄𝐋𝐂𝐎𝐌𝐄 𝐓𝐎 𝐎𝐔𝐑 𝐆𝐑𝐎𝐔𝐏 🎉

🌸 নতুন একজন সদস্য আমাদের পরিবারের সাথে যুক্ত হয়েছে!

👤 𝐍𝐄𝐖 𝐌𝐄𝐌𝐁𝐄𝐑: ${newName}
➕ 𝐀𝐃𝐃𝐄𝐃 𝐁𝐘: ${addedBy}
👥 𝐆𝐑𝐎𝐔𝐏: ${groupName}
🔢 𝐌𝐄𝐌𝐁𝐄𝐑 𝐍𝐎: ${memberNo || "—"}

━━━━━━━━━━━━━━━
💖 তোমাকে আমাদের ছোট্ট পরিবারে স্বাগতম!
✨ সবার সাথে ভালো ব্যবহার করবে এবং গ্রুপের নিয়ম মেনে চলবে।
🦋 𝐄𝐍𝐉𝐎𝐘 𝐘𝐎𝐔𝐑 𝐒𝐓𝐀𝐘!
━━━━━━━━━━━━━━━
👑 𝐏𝐎𝐖𝐄𝐑𝐄𝐃 𝐁𝐘 𝐍𝐈𝐉𝐇𝐔𝐌 𝐁𝐎𝐓`;

  try {
    await bot.sendAnimation(chatId, filePath, {
      caption,
      reply_to_message_id: msg.message_id
    });
  } finally {
    try { if (fs.existsSync(filePath)) fs.unlinkSync(filePath); } catch (_) {}
  }
}

module.exports = {
  config: {
    name: "welcome",
    aliases: ["wel"],
    version: "1.0",
    author: "𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍",
    role: 0,
    category: "group",
    shortDescription: "Animated group welcome card",
    longDescription: "Send an animated neon welcome GIF when a member joins"
  },

  onStart: async function ({ bot, msg, args }) {
    const chatId = msg.chat.id;
    if (msg.chat.type !== "group" && msg.chat.type !== "supergroup") {
      return bot.sendMessage(chatId, "এই কমান্ডটি শুধু গ্রুপে ব্যবহার করা যাবে।", { reply_to_message_id: msg.message_id });
    }
    const member = await bot.getChatMember(chatId, msg.from.id).catch(() => null);
    if (!member || !["creator", "administrator"].includes(member.status)) {
      return bot.sendMessage(chatId, "⛔ শুধু গ্রুপ অ্যাডমিন Welcome চালু বা বন্ধ করতে পারবেন।", { reply_to_message_id: msg.message_id });
    }
    const action = (args[0] || "status").toLowerCase();
    const settings = readSettings();
    if (action === "on" || action === "off") {
      settings[String(chatId)] = action === "on";
      saveSettings(settings);
      return bot.sendMessage(chatId, action === "on" ? "✅ Welcome GIF চালু হয়েছে।" : "❌ Welcome GIF বন্ধ হয়েছে।", { reply_to_message_id: msg.message_id });
    }
    const enabled = settings[String(chatId)] !== false;
    return bot.sendMessage(chatId, `💎 Welcome GIF: ${enabled ? "ON" : "OFF"}\n/welcome on — চালু\n/welcome off — বন্ধ`, { reply_to_message_id: msg.message_id });
  },

  onChat: async function ({ bot, msg }) {
    if (!msg || !msg.new_chat_members || !msg.new_chat_members.length) return;
    const settings = readSettings();
    if (settings[String(msg.chat.id)] === false) return;
    for (const member of msg.new_chat_members) {
      if (!member.is_bot || String(member.id) !== String(bot.botInfo && bot.botInfo.id)) {
        try {
          await sendWelcome(bot, msg, member);
        } catch (error) {
          console.error("[WELCOME ERROR]:", error.message);
          try {
            await bot.sendMessage(msg.chat.id, `🎉 Welcome ${displayName(member)}! গ্রুপে স্বাগতম।`, {
              reply_to_message_id: msg.message_id
            });
          } catch (_) {}
        }
      }
    }
  }
};
