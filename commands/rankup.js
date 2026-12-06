const fs = require("fs");
const path = require("path");
const { createCanvas, loadImage } = require("canvas");
const userStore = require("../utils/userStore");
const config = require("../config");

const LOCKED_AUTHOR = "𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍";
const DELTA_NEXT = 5;
const cacheDir = path.join(__dirname, "cache");
const settingsPath = path.join(cacheDir, "rankup-settings.json");

function expToLevel(exp) {
  return Math.floor((1 + Math.sqrt(1 + (8 * Math.max(0, exp)) / DELTA_NEXT)) / 2);
}

function readSettings() {
  try {
    if (!fs.existsSync(settingsPath)) return {};
    const data = JSON.parse(fs.readFileSync(settingsPath, "utf8"));
    return data && typeof data === "object" ? data : {};
  } catch (error) {
    console.error("Rankup settings read error:", error.message);
    return {};
  }
}

function writeSettings(data) {
  fs.mkdirSync(cacheDir, { recursive: true });
  const tempPath = settingsPath + ".tmp";
  fs.writeFileSync(tempPath, JSON.stringify(data, null, 2), "utf8");
  fs.renameSync(tempPath, settingsPath);
}

function drawSteelCard(ctx, x, y, width, height, radius, strokeColor, fillColor, glowColor, lineWidth = 4) {
  ctx.save();
  if (glowColor) {
    ctx.shadowColor = glowColor;
    ctx.shadowBlur = 20;
  }
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + width - radius, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
  ctx.lineTo(x + width, y + height - radius);
  ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  ctx.lineTo(x + radius, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
  if (fillColor) {
    ctx.fillStyle = fillColor;
    ctx.fill();
  }
  if (strokeColor) {
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = lineWidth;
    ctx.stroke();
  }
  ctx.restore();
}

function getTargetUser(msg) {
  const entities = [
    ...(Array.isArray(msg.entities) ? msg.entities : []),
    ...(Array.isArray(msg.caption_entities) ? msg.caption_entities : [])
  ];
  const mention = entities.find(item => item.type === "text_mention" && item.user);
  if (mention) return mention.user;
  if (msg.reply_to_message && msg.reply_to_message.from) return msg.reply_to_message.from;
  return msg.from;
}

async function generateRankCard(bot, target, userData, currentLevel, exp) {
  fs.mkdirSync(cacheDir, { recursive: true });
  const width = 1280;
  const height = 720;
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext("2d");

  const bgGrad = ctx.createLinearGradient(0, 0, width, height);
  bgGrad.addColorStop(0, "#050b14");
  bgGrad.addColorStop(0.5, "#0a1628");
  bgGrad.addColorStop(1, "#030712");
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  const glowLight = ctx.createRadialGradient(1000, 150, 20, 1000, 150, 600);
  glowLight.addColorStop(0, "rgba(0, 242, 254, 0.2)");
  glowLight.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = glowLight;
  ctx.fillRect(0, 0, width, height);

  drawSteelCard(ctx, 30, 30, 1220, 660, 30, "#00f2fe", "rgba(10, 22, 40, 0.75)", "#00f2fe", 6);
  ctx.fillStyle = "#ff007f";
  ctx.font = "bold 44px sans-serif";
  ctx.fillText("CYBER VIP PROFILE DASHBOARD", 70, 95);
  ctx.fillStyle = "#00f2fe";
  ctx.font = "bold 20px sans-serif";
  ctx.fillText("SYSTEM USER IDENTITY ★ AUTHENTICATED ACCESS", 70, 130);

  const avatarX = 70, avatarY = 170, avatarSize = 230;
  ctx.save();
  ctx.shadowColor = "#00ff87";
  ctx.shadowBlur = 25;
  ctx.beginPath();
  ctx.arc(avatarX + avatarSize / 2, avatarY + avatarSize / 2, avatarSize / 2 + 10, 0, Math.PI * 2);
  ctx.strokeStyle = "#00ff87";
  ctx.lineWidth = 8;
  ctx.stroke();
  ctx.restore();

  let avatar = null;
  try {
    const photos = await bot.getUserProfilePhotos(Number(target.id), { limit: 1 });
    const sizes = photos && photos.photos && photos.photos[0];
    if (sizes && sizes.length) {
      const fileUrl = await bot.getFileLink(sizes[sizes.length - 1].file_id);
      avatar = await loadImage(fileUrl);
    }
  } catch (error) {
    console.log("Rankup avatar unavailable:", error.message);
  }

  ctx.save();
  ctx.beginPath();
  ctx.arc(avatarX + avatarSize / 2, avatarY + avatarSize / 2, avatarSize / 2, 0, Math.PI * 2);
  ctx.closePath();
  ctx.clip();
  if (avatar) {
    ctx.drawImage(avatar, avatarX, avatarY, avatarSize, avatarSize);
  } else {
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(avatarX, avatarY, avatarSize, avatarSize);
    ctx.fillStyle = "#00f2fe";
    ctx.font = "bold 80px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText((target.first_name || "U").charAt(0).toUpperCase(), avatarX + avatarSize / 2, avatarY + avatarSize / 2 + 28);
  }
  ctx.restore();

  drawSteelCard(ctx, 350, 170, 410, 130, 20, "#ff007f", "rgba(15, 23, 42, 0.9)", "#ff007f", 4);
  ctx.fillStyle = "#ff77bc";
  ctx.font = "bold 22px sans-serif";
  ctx.fillText("CURRENT LEVEL", 380, 210);
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 52px sans-serif";
  ctx.fillText(`LEVEL ${currentLevel}`, 380, 275);

  drawSteelCard(ctx, 790, 170, 420, 130, 20, "#00f2fe", "rgba(15, 23, 42, 0.9)", "#00f2fe", 4);
  ctx.fillStyle = "#70e4ff";
  ctx.font = "bold 22px sans-serif";
  ctx.fillText("TOTAL EXPERIENCE (XP)", 820, 210);
  ctx.fillStyle = "#00f2fe";
  ctx.font = "bold 52px sans-serif";
  ctx.fillText(`${exp.toLocaleString()} XP`, 820, 275);

  const name = [target.first_name, target.last_name].filter(Boolean).join(" ") || target.username || userData.name || "Unknown";
  drawSteelCard(ctx, 70, 440, 520, 190, 22, "#00ff87", "rgba(15, 23, 42, 0.9)", "#00ff87", 4);
  ctx.fillStyle = "#00ff87";
  ctx.font = "bold 26px sans-serif";
  ctx.fillText("USER BIOMETRICS", 100, 480);
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 22px sans-serif";
  ctx.fillText(`Name: ${name.slice(0, 28)}`, 100, 525);
  ctx.fillStyle = "#ffe600";
  ctx.font = "bold 20px sans-serif";
  ctx.fillText(`Account ID: ${String(target.id).slice(0, 18)}`, 100, 565);
  ctx.fillStyle = "#00f2fe";
  ctx.fillText("Global Role: VIP PREMIUM MEMBER", 100, 600);

  drawSteelCard(ctx, 620, 440, 590, 190, 22, "#ffe600", "rgba(15, 23, 42, 0.9)", "#ffe600", 4);
  const nextLevelExp = Math.ceil(((currentLevel + 1) * (currentLevel + 1) * DELTA_NEXT) / 8);
  const currentLevelExp = Math.ceil((currentLevel * currentLevel * DELTA_NEXT) / 8);
  const progressPercent = Math.min(Math.max((exp - currentLevelExp) / Math.max(1, nextLevelExp - currentLevelExp), 0.05), 1);
  ctx.fillStyle = "#ffe600";
  ctx.font = "bold 24px sans-serif";
  ctx.fillText("LEVEL PROGRESSION", 650, 480);
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 22px sans-serif";
  ctx.fillText(`${Math.floor(progressPercent * 100)}% TO LEVEL ${currentLevel + 1}`, 970, 480);
  drawSteelCard(ctx, 650, 510, 530, 42, 14, "#334155", "#0f172a", null, 2);
  const barWidth = Math.max(530 * progressPercent, 25);
  const barGrad = ctx.createLinearGradient(650, 0, 1180, 0);
  barGrad.addColorStop(0, "#ff007f");
  barGrad.addColorStop(0.5, "#ffe600");
  barGrad.addColorStop(1, "#00ff87");
  drawSteelCard(ctx, 650, 510, barWidth, 42, 14, null, barGrad, "#00ff87", 0);
  ctx.fillStyle = "#cbd5e1";
  ctx.font = "bold 18px sans-serif";
  ctx.fillText(`Next Level Required: ${nextLevelExp.toLocaleString()} XP`, 650, 590);
  ctx.fillStyle = "#94a3b8";
  ctx.font = "bold 16px sans-serif";
  ctx.fillText("SIYAM-HASAN CHATBOT ★ CYBER VIP CARD SYSTEM EDITION", 390, 675);

  return canvas.toBuffer("image/png");
}

module.exports = {
  config: {
    name: "rankup",
    aliases: ["ranku"],
    version: "4.0.0",
    author: LOCKED_AUTHOR,
    countDown: 3,
    role: 0,
    description: {
      en: "Rankup system with Heavy Steel Glow Rank Card"
    },
    category: "rank"
  },

  onStart: async function ({ bot, msg, args }) {
    const action = (args[0] || "").toLowerCase();

    if (action === "on" || action === "off") {
      const settings = readSettings();
      settings[String(msg.chat.id)] = action === "on";
      writeSettings(settings);
      const text = action === "on"
        ? "» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑\n───────────────\n» ✅ Level up notification turned ON!\n───────────────\n» 🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧"
        : "» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑\n───────────────\n» ✅ Level up notification turned OFF!\n───────────────\n» 🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧";
      return bot.sendMessage(msg.chat.id, text, { reply_to_message_id: msg.message_id });
    }

    const target = getTargetUser(msg);
    if (!target || !target.id) {
      return bot.sendMessage(msg.chat.id, "❌ ইউজারকে Reply বা Telegram mention করুন।", {
        reply_to_message_id: msg.message_id
      });
    }

    const userData = userStore.get(target.id) || {};
    const exp = Math.max(0, Number(userData.exp) || 0);
    const currentLevel = expToLevel(exp);

    try {
      const image = await generateRankCard(bot, target, userData, currentLevel, exp);
      return await bot.sendPhoto(msg.chat.id, image, {
        caption: `👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑\n───────────────\n👤 𝑼𝒔𝒆𝒓: ${[target.first_name, target.last_name].filter(Boolean).join(" ") || target.username || "Unknown"}\n📊 𝑪𝒖𝒓𝒓𝒆𝒏𝒕 𝑳𝒆𝒗𝒆𝒍: ${currentLevel}\n✨ 𝑬𝑿𝑷: ${exp.toLocaleString()}\n───────────────\n🧚‍♀️ 𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`,
        reply_to_message_id: msg.message_id
      });
    } catch (error) {
      console.error("Rankup card error:", error);
      return bot.sendMessage(msg.chat.id, "❌ Rank Card তৈরি করতে ব্যর্থ হয়েছে!", {
        reply_to_message_id: msg.message_id
      });
    }
  },

  onChat: async function ({ bot, msg }) {
    try {
      if (!msg || !msg.from || msg.from.is_bot || !msg.chat) return;
      const userId = String(msg.from.id);
      const userData = userStore.get(userId);
      if (!userData) return;

      const previousExp = Math.max(0, Number(userData.exp) || 0);
      const currentExp = previousExp + 1;
      const previousLevel = expToLevel(previousExp);
      const currentLevel = expToLevel(currentExp);

      userStore.set(userId, {
        exp: currentExp,
        msgCount: (Number(userData.msgCount) || 0) + 1
      });

      if (currentLevel > previousLevel && readSettings()[String(msg.chat.id)] === true) {
        const updatedUser = userStore.get(userId) || userData;
        const image = await generateRankCard(bot, msg.from, updatedUser, currentLevel, currentExp);
        await bot.sendPhoto(msg.chat.id, image, {
          caption: `👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑\n───────────────\n🎉 Congratulations ${[msg.from.first_name, msg.from.last_name].filter(Boolean).join(" ") || "User"}!\n🆙 You have leveled up to Level ✨ ${currentLevel}!\n───────────────\n🧚‍♀️ 𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`
        });
      }
    } catch (error) {
      console.error("Rankup onChat error:", error);
    }
  }
};
