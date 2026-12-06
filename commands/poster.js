const axios = require("axios");
const { createCanvas, loadImage } = require("canvas");

const LOCKED_AUTHOR = "𝆠፝𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍";
const CRIMES = [
  "রাত ৩টায় একা একা নুডুলস রান্না করে খাওয়া!",
  "চ্যাটগ্রুপে সারাদিন শুধু 'হুম' আর 'ওহ' মেসেজ দেওয়া!",
  "সবাইকে পাম দিয়ে কাজ করিয়ে চম্পট দেওয়া!",
  "পোস্টে লাইক না দিয়ে কমেন্টে গিয়ে ফাজলামো করা!",
  "অন্যের সিঙ্গেল লাইফে আগুন লাগিয়ে নিজে কিউট সেজে থাকা!",
  "গ্রুপের সবার গোপন ক্রাশের খবর ফাঁস করে দেওয়া!",
  "ফেসবুকে ডিএসএলআর পিক দিয়ে বাস্তবে না চেনা যাওয়া!"
];
const REWARDS = [
  "৫০,০০০,০০০ টাকা ও ১ কাপ লাল চা ☕",
  "১ বস্তা আলু ও ২টা কাঁচামরিচ 🌶️",
  "১টি ফ্রিতে বিয়ের দাওয়াত 🍗",
  "১০০ টাকা মোবাইল রিচার্জ 📱",
  "১টি অরিজিনাল রসগোল্লা 🧆"
];
const pick = (items) => items[Math.floor(Math.random() * items.length)];

async function getTarget(msg, bot, args) {
  if (msg.reply_to_message?.from) return msg.reply_to_message.from;
  const mention = (msg.entities || []).find((e) => e.type === "text_mention" && e.user);
  if (mention) return mention.user;
  const idArg = args.find((arg) => /^\d+$/.test(arg));
  if (idArg) {
    try { return await bot.getChat(idArg); }
    catch (_) { throw new Error("এই Telegram ID-এর তথ্য পাওয়া যায়নি।"); }
  }
  return msg.from;
}

async function getAvatarBuffer(bot, userId) {
  const photos = await bot.getUserProfilePhotos(userId, { limit: 1 });
  if (!photos.total_count || !photos.photos?.[0]?.length) return null;
  const photo = photos.photos[0][photos.photos[0].length - 1];
  const url = await bot.getFileLink(photo.file_id);
  const response = await axios.get(url, {
    responseType: "arraybuffer", timeout: 15000, maxContentLength: 8 * 1024 * 1024
  });
  return Buffer.from(response.data);
}

function fitText(ctx, text, maxWidth, startSize, minSize) {
  let size = startSize;
  do {
    ctx.font = "bold " + size + "px sans-serif";
    if (ctx.measureText(text).width <= maxWidth) break;
    size -= 2;
  } while (size >= minSize);
}

async function makePoster(name, userId, avatarBuffer) {
  const width = 900, height = 1200;
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext("2d");
  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, "#f1dfb5");
  bg.addColorStop(0.5, "#d6bd8c");
  bg.addColorStop(1, "#b99b68");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  for (let i = 0; i < 4200; i++) {
    ctx.fillStyle = "rgba(75, 48, 20, " + (Math.random() * 0.055) + ")";
    ctx.fillRect(Math.random() * width, Math.random() * height, 2, 2);
  }
  ctx.strokeStyle = "#382719";
  ctx.lineWidth = 24;
  ctx.strokeRect(18, 18, width - 36, height - 36);
  ctx.strokeStyle = "#80633e";
  ctx.lineWidth = 5;
  ctx.strokeRect(43, 43, width - 86, height - 86);

  ctx.textAlign = "center";
  ctx.fillStyle = "#382719";
  ctx.font = "bold 112px sans-serif";
  ctx.fillText("WANTED", width / 2, 170);
  ctx.font = "bold 36px sans-serif";
  ctx.fillText("DEAD OR ALIVE", width / 2, 222);

  const px = 190, py = 270, pw = 520, ph = 500;
  let avatarLoaded = false;
  if (avatarBuffer) {
    try {
      const avatar = await loadImage(avatarBuffer);
      const scale = Math.max(pw / avatar.width, ph / avatar.height);
      const sw = pw / scale, sh = ph / scale;
      ctx.save();
      ctx.beginPath();
      ctx.rect(px, py, pw, ph);
      ctx.clip();
      ctx.filter = "sepia(0.75) contrast(1.15)";
      ctx.drawImage(avatar, (avatar.width - sw) / 2, (avatar.height - sh) / 2, sw, sh, px, py, pw, ph);
      ctx.restore();
      avatarLoaded = true;
    } catch (_) {}
  }
  if (!avatarLoaded) {
    ctx.fillStyle = "#8b7655";
    ctx.fillRect(px, py, pw, ph);
    ctx.fillStyle = "#f1dfb5";
    ctx.font = "bold 150px sans-serif";
    ctx.fillText((name || "?").trim().charAt(0).toUpperCase(), width / 2, 590);
  }
  ctx.strokeStyle = "#382719";
  ctx.lineWidth = 12;
  ctx.strokeRect(px, py, pw, ph);

  ctx.fillStyle = "#382719";
  const safeName = String(name || "Unknown").replace(/[\r\n]/g, " ").slice(0, 48);
  fitText(ctx, safeName, 780, 58, 30);
  ctx.fillText(safeName, width / 2, 850);
  ctx.font = "bold 30px sans-serif";
  ctx.fillText("ID: " + String(userId), width / 2, 900);
  ctx.fillText("CRIME", width / 2, 970);

  ctx.font = "26px sans-serif";
  const crime = pick(CRIMES);
  const lines = [];
  let line = "";
  for (const word of crime.split(" ")) {
    const test = line ? line + " " + word : word;
    if (ctx.measureText(test).width > 760 && line) { lines.push(line); line = word; }
    else line = test;
  }
  if (line) lines.push(line);
  lines.slice(0, 2).forEach((item, i) => ctx.fillText(item, width / 2, 1010 + i * 34));
  ctx.font = "bold 30px sans-serif";
  ctx.fillText("REWARD", width / 2, 1090);
  const reward = pick(REWARDS);
  fitText(ctx, reward, 760, 26, 20);
  ctx.fillText(reward, width / 2, 1130);
  return canvas.toBuffer("image/png");
}

module.exports = {
  config: {
    name: "poster",
    aliases: ["পোস্টার", "po", "আসামি", "wanted"],
    version: "2.5.0",
    author: LOCKED_AUTHOR,
    countDown: 5,
    role: 0,
    shortDescription: "Generate Wanted Poster for Fun",
    longDescription: "Create a funny WANTED poster using a Telegram user's profile photo",
    category: "fun",
    guide: "{p}poster [reply / user ID / leave empty]"
  },

  onStart: async function ({ bot, msg, args }) {
    if (module.exports.config.author !== LOCKED_AUTHOR) module.exports.config.author = LOCKED_AUTHOR;
    const waiting = await bot.sendMessage(msg.chat.id,
'» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑\n───────────────\n» ⏳ 𝗣𝗹𝗲𝗮𝘀𝗲 𝗪𝗮𝗶𝘁...\n» 🥵 আসামি ধরা পড়েছে!\n» 🫣 ওয়ান্টেড পোস্টার তৈরি হচ্ছে...\n───────────────\n» 🧚‍♀️ ‿𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧',
      { reply_to_message_id: msg.message_id });
    try {
      const target = await getTarget(msg, bot, args);
      if (!target?.id) throw new Error("টার্গেট ইউজার পাওয়া যায়নি।");
      const name = [target.first_name, target.last_name].filter(Boolean).join(" ") || target.username || "Unknown";
      let avatarBuffer = null;
      try { avatarBuffer = await getAvatarBuffer(bot, target.id); } catch (_) {}
      const poster = await makePoster(name, target.id, avatarBuffer);
      await bot.sendPhoto(msg.chat.id, poster, {
        caption:
'» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑\n───────────────\n🚨 𝐖𝐀𝐍𝐓𝐄𝐃 𝐂𝐑𝐈𝐌𝐈𝐍𝐀𝐋 🚨\n\n👤 𝐀𝐬𝐚𝐦𝐢 : ' + name +
'\n🆔 𝐈𝐃 : ' + target.id +
'\n💰 𝐏𝐮𝐫𝐨𝐬𝐤𝐚𝐫 : ' + pick(REWARDS) +
'\n📝 𝐎𝐩𝐨𝐫𝐚𝐝𝐡 :\n' + pick(CRIMES) +
'\n───────────────\n» 🧚‍♀️ ‿𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧',
        reply_to_message_id: msg.message_id
      });
    } catch (err) {
      await bot.sendMessage(msg.chat.id,
'» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐔𝐦𝐔𝗡 👑\n───────────────\n» ❌ 𝐒𝐘𝐒𝐓𝐄𝐌 𝐄𝐑𝐑𝐎𝐑!\n» ⚠️ পোস্টার তৈরি করতে ব্যর্থ হয়েছে।\n» কারণ: ' + String(err.message || "Unknown error").slice(0, 180) +
'\n───────────────\n» 🧚‍♀️ ‿𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧',
        { reply_to_message_id: msg.message_id });
    } finally {
      if (waiting?.message_id) {
        try { await bot.deleteMessage(msg.chat.id, waiting.message_id); } catch (_) {}
      }
    }
  }
};