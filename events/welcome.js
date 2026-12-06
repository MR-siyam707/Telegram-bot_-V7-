const fs = require("fs-extra");
const path = require("path");
const axios = require("axios");
const Canvas = require("canvas");
let GIFEncoder = null;
try { GIFEncoder = require("gifencoder"); } catch (error) {
  console.error("[WELCOME] gifencoder is not installed. Run npm install.");
}

const CACHE_DIR = path.join(__dirname, "..", "cache");
const CYCLE_FILE = path.join(__dirname, "..", "data", "welcome-cycle.json");
const WIDTH = 1280;

function nextWelcomeCycle(chatId) {
  let state = {};
  try {
    fs.ensureDirSync(path.dirname(CYCLE_FILE));
    state = JSON.parse(fs.readFileSync(CYCLE_FILE, "utf8"));
    if (!state || typeof state !== "object" || Array.isArray(state)) state = {};
  } catch (_) {
    state = {};
  }
  const key = String(chatId);
  const index = Number.isInteger(state[key]) && state[key] >= 0 ? state[key] : 0;
  state[key] = index + 1;
  try {
    const temp = CYCLE_FILE + ".tmp";
    fs.writeFileSync(temp, JSON.stringify(state, null, 2));
    fs.renameSync(temp, CYCLE_FILE);
  } catch (error) {
    console.error("[WELCOME CYCLE SAVE ERROR]:", error.message);
  }
  return {
    index,
    mediaType: index % 2 === 0 ? "gif" : "image",
    paletteIndex: index % palettes.length,
    designIndex: index % 4
  };
}
const HEIGHT = 720;

const palettes = [
  { a: "#00eaff", b: "#8b5cff", c: "#ff39c8", bg: "#080d22" },
  { a: "#ffb52e", b: "#ff3d7f", c: "#7c4dff", bg: "#160b1b" },
  { a: "#35ff9a", b: "#00b8ff", c: "#b5f7ff", bg: "#06191d" },
  { a: "#ff4d4d", b: "#ffb347", c: "#ff4fd8", bg: "#1c0913" },
  { a: "#d9f2ff", b: "#6d7cff", c: "#c45cff", bg: "#090d20" }
];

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
    const response = await axios.get(url, {
      responseType: "arraybuffer",
      timeout: 15000,
      maxContentLength: 15 * 1024 * 1024
    });
    return await Canvas.loadImage(Buffer.from(response.data));
  } catch (error) {
    console.error("[WELCOME PHOTO ERROR]:", error.message);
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

function drawAvatar(ctx, image, x, y, radius, palette, phase, seed, fallbackText) {
  ctx.save();
  const pulse = Math.sin(phase * 0.48 + seed) * 9;
  const ringRadius = radius + 15 + pulse;
  const gradient = ctx.createLinearGradient(x - ringRadius, y - ringRadius, x + ringRadius, y + ringRadius);
  gradient.addColorStop(0, palette.a);
  gradient.addColorStop(0.5, palette.b);
  gradient.addColorStop(1, palette.c);
  ctx.shadowColor = palette.a;
  ctx.shadowBlur = 30 + Math.abs(pulse) * 2;
  ctx.strokeStyle = gradient;
  ctx.lineWidth = 12;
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
    ctx.font = "bold 76px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText((fallbackText || "?").trim().charAt(0).toUpperCase(), x, y);
  }
  ctx.restore();

  ctx.strokeStyle = "rgba(255,255,255,.98)";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(x, y, radius + 1, 0, Math.PI * 2);
  ctx.stroke();

  // Stronger animated soundwave bars for a clearly moving neon ring.
  for (let i = 0; i < 64; i++) {
    const angle = (Math.PI * 2 * i) / 64 + phase * 0.075;
    const wave = 8 + Math.abs(Math.sin(i * 1.7 + phase * 0.52 + seed)) * 30;
    const inner = radius + 27 + pulse;
    const outer = inner + wave;
    ctx.strokeStyle = i % 2 === 0 ? palette.a : palette.c;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(angle) * inner, y + Math.sin(angle) * inner);
    ctx.lineTo(x + Math.cos(angle) * outer, y + Math.sin(angle) * outer);
    ctx.stroke();
  }
  ctx.restore();
}

function fitText(ctx, text, maxWidth, startSize, minSize = 20) {
  let size = startSize;
  while (size > minSize) {
    ctx.font = "bold " + size + "px sans-serif";
    if (ctx.measureText(text).width <= maxWidth) break;
    size -= 1;
  }
  return size;
}

function drawName(ctx, name, x, y, palette, maxWidth = 300) {
  const clean = String(name || "Unknown").replace(/\s+/g, " ").trim();
  const words = clean.split(" ");
  const lines = [];
  let line = "";

  ctx.font = "bold 31px sans-serif";
  for (const word of words) {
    const test = line ? line + " " + word : word;
    if (ctx.measureText(test).width <= maxWidth || !line) {
      line = test;
    } else {
      lines.push(line);
      line = word;
    }
  }
  if (line) lines.push(line);

  if (lines.length > 2) {
    lines.length = 2;
    let last = lines[1];
    while (last.length > 3 && ctx.measureText(last + "…").width > maxWidth) last = last.slice(0, -1);
    lines[1] = last + "…";
  }

  const startY = y - ((lines.length - 1) * 19);
  lines.forEach((part, index) => {
    const size = fitText(ctx, part, maxWidth, 31, 21);
    ctx.font = "bold " + size + "px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.shadowColor = palette.a;
    ctx.shadowBlur = 12;
    ctx.lineWidth = 2;
    ctx.strokeStyle = "rgba(0,0,0,.9)";
    ctx.strokeText(part, x, startY + index * 38, maxWidth);
    ctx.fillStyle = "#ffffff";
    ctx.fillText(part, x, startY + index * 38, maxWidth);
  });
  ctx.shadowBlur = 0;
}

function drawFrame(ctx, frame, palette, addedBy, newcomer, memberNo, photos, designIndex = 0) {
  const t = frame;
  const bg = ctx.createLinearGradient(0, 0, WIDTH, HEIGHT);
  bg.addColorStop(0, palette.bg);
  bg.addColorStop(0.55, "#10152f");
  bg.addColorStop(1, "#070914");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  for (let i = 0; i < 12; i++) {
    const x = (i * 137 + t * 13) % WIDTH;
    const y = 40 + (i % 4) * 175;
    const glow = ctx.createRadialGradient(x, y, 2, x, y, 145);
    glow.addColorStop(0, palette.b + "55");
    glow.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(x - 145, y - 145, 290, 290);
  }

  // Four distinct decorative treatments rotate on every welcome.
  ctx.save();
  ctx.globalAlpha = 0.42;
  ctx.strokeStyle = palette.a;
  ctx.fillStyle = palette.c;
  ctx.lineWidth = 4;
  if (designIndex % 4 === 0) {
    for (let i = 0; i < 9; i++) {
      const offset = (i * 170 + t * 7) % (WIDTH + 220);
      ctx.beginPath();
      ctx.moveTo(offset - 110, 55);
      ctx.lineTo(offset + 80, HEIGHT - 55);
      ctx.stroke();
    }
  } else if (designIndex % 4 === 1) {
    for (let i = 0; i < 7; i++) {
      ctx.beginPath();
      ctx.arc(WIDTH / 2, HEIGHT / 2, 120 + i * 75 + Math.sin(t / 5 + i) * 8, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else if (designIndex % 4 === 2) {
    for (let i = 0; i < 14; i++) {
      const x = (i * 103 + 45) % WIDTH;
      const y = (i * 71 + 55) % HEIGHT;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(Math.PI / 4);
      ctx.strokeRect(-18, -18, 36, 36);
      ctx.restore();
    }
  } else {
    for (let x = 75; x < WIDTH; x += 95) {
      for (let y = 75; y < HEIGHT; y += 95) {
        ctx.beginPath();
        ctx.arc(x, y, 3 + Math.abs(Math.sin(t / 5 + x)) * 4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  ctx.restore();

  ctx.save();
  ctx.shadowColor = palette.a;
  ctx.shadowBlur = 32;
  const border = ctx.createLinearGradient(20, 20, WIDTH - 20, HEIGHT - 20);
  border.addColorStop(0, palette.a);
  border.addColorStop(0.5, "#ffffff");
  border.addColorStop(1, palette.c);
  ctx.strokeStyle = border;
  ctx.lineWidth = 17;
  roundedRect(ctx, 18, 18, WIDTH - 36, HEIGHT - 36, 42);
  ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = "rgba(255,255,255,.8)";
  ctx.lineWidth = 3;
  if (designIndex % 2 === 0) {
    roundedRect(ctx, 40, 40, WIDTH - 80, HEIGHT - 80, 30);
    ctx.stroke();
  } else {
    ctx.setLineDash([26, 14]);
    roundedRect(ctx, 42, 42, WIDTH - 84, HEIGHT - 84, 52);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.restore();

  const avatarY = 190;
  const avatarRadius = 82;
  const layouts = [
    [245, 640, 1035],
    [300, 640, 980],
    [245, 640, 1035],
    [330, 640, 950]
  ];
  const positions = layouts[designIndex % layouts.length];
  const [addedX, groupX, newcomerX] = positions;
  drawAvatar(ctx, photos.addedBy, addedX, avatarY, avatarRadius, palette, t, 0.2, addedBy);
  drawAvatar(ctx, photos.group, groupX, avatarY, avatarRadius, palette, t, 1.8, "G");
  drawAvatar(ctx, photos.newcomer, newcomerX, avatarY, avatarRadius, palette, t, 3.4, newcomer);

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#ffffff";
  ctx.shadowColor = palette.b;
  ctx.shadowBlur = 18;
  ctx.font = "bold 35px sans-serif";
  ctx.fillText("＋", (addedX + groupX) / 2, avatarY);
  ctx.fillText("＋", (groupX + newcomerX) / 2, avatarY);
  ctx.shadowBlur = 0;

  // Names are placed in a dedicated area below the photo rings.
  drawName(ctx, addedBy, addedX, 355, palette, 330);
  ctx.font = "bold 30px sans-serif";
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "center";
  ctx.shadowColor = palette.b;
  ctx.shadowBlur = 12;
  ctx.fillText("GROUP", groupX, 355);
  ctx.shadowBlur = 0;
  drawName(ctx, newcomer, newcomerX, 355, palette, 330);

  const titleText = ["WELCOME", "WELCOME!", "HELLO!", "NEW MEMBER!"][designIndex % 4];
  const titleSize = fitText(ctx, titleText, 850, 112, 72);
  ctx.font = "900 " + titleSize + "px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.shadowColor = palette.a;
  ctx.shadowBlur = 30;
  ctx.lineWidth = 4;
  ctx.strokeStyle = "#ffffff";
  ctx.strokeText(titleText, WIDTH / 2, 475);
  const titleGradient = ctx.createLinearGradient(230, 415, 1050, 525);
  titleGradient.addColorStop(0, "#ffffff");
  titleGradient.addColorStop(0.45, palette.a);
  titleGradient.addColorStop(1, palette.c);
  ctx.fillStyle = titleGradient;
  ctx.fillText(titleText, WIDTH / 2, 475);
  ctx.shadowBlur = 0;

  // The card intentionally does not print the group name.
  ctx.fillStyle = "rgba(3,8,22,.92)";
  ctx.strokeStyle = palette.b;
  ctx.lineWidth = 4;
  roundedRect(ctx, 135, 555, 1010, 115, 24);
  ctx.fill();
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "bold 27px sans-serif";
  ctx.fillStyle = "#ffffff";
  ctx.fillText("ADDED BY  •  " + addedBy, WIDTH / 2, 592, 950);
  ctx.fillStyle = palette.a;
  ctx.font = "bold 25px sans-serif";
  const footerText = String(memberNo).endsWith(" JOINED")
    ? "TOTAL JOINED  •  " + memberNo
    : "NEW MEMBER  •  " + newcomer + "   |   MEMBER #" + memberNo;
  ctx.fillText(footerText, WIDTH / 2, 635, 950);
}

async function createWelcomeGif(data) {
  fs.ensureDirSync(CACHE_DIR);
  if (!GIFEncoder) throw new Error("gifencoder dependency missing; run npm install");

  const filePath = path.join(CACHE_DIR, "welcome_" + data.chatId + "_" + Date.now() + ".gif");
  const canvas = Canvas.createCanvas(WIDTH, HEIGHT);
  const ctx = canvas.getContext("2d");
  const encoder = new GIFEncoder(WIDTH, HEIGHT);
  const output = fs.createWriteStream(filePath);
  const outputFinished = new Promise((resolve, reject) => {
    output.once("finish", resolve);
    output.once("error", reject);
  });

  encoder.createReadStream().pipe(output);
  encoder.start();
  encoder.setRepeat(0);
  encoder.setDelay(75);
  encoder.setQuality(1);

  try {
    for (let frame = 0; frame < 36; frame++) {
      drawFrame(ctx, frame, data.palette, data.addedBy, data.newcomer, data.memberNo, data.photos, data.designIndex);
      encoder.addFrame(ctx);
    }
    encoder.finish();
    await outputFinished;
    const stat = await fs.stat(filePath);
    if (!stat.size) throw new Error("Generated welcome GIF is empty");
    return filePath;
  } catch (error) {
    try { encoder.finish(); } catch (_) {}
    try { if (fs.existsSync(filePath)) await fs.unlink(filePath); } catch (_) {}
    throw error;
  }
}

async function createWelcomeImage(data) {
  fs.ensureDirSync(CACHE_DIR);
  const filePath = path.join(CACHE_DIR, "welcome_" + data.chatId + "_" + Date.now() + ".png");
  const canvas = Canvas.createCanvas(WIDTH, HEIGHT);
  const ctx = canvas.getContext("2d");
  drawFrame(ctx, 0, data.palette, data.addedBy, data.newcomer, data.memberNo, data.photos, data.designIndex);
  await fs.writeFile(filePath, canvas.toBuffer("image/png"));
  return filePath;
}

async function sendWelcome(bot, msg, members) {
  const chatId = msg.chat.id;
  const actor = msg.from || null;
  const firstMember = members[0];
  let memberCount = 0;
  try { memberCount = await bot.getChatMemberCount(chatId); } catch (_) {}

  const [addedByPhoto, groupPhoto, firstMemberPhoto] = await Promise.all([
    actor ? getPhoto(bot, actor.id) : Promise.resolve(null),
    getPhoto(bot, chatId, true),
    getPhoto(bot, firstMember.id)
  ]);

  const addedBy = displayName(actor);
  const names = members.map(displayName);
  const groupName = msg.chat.title || "Our Group";
  const cycle = nextWelcomeCycle(chatId);
  const palette = palettes[cycle.paletteIndex];
  const isBatch = members.length > 1;
  const newcomerLabel = isBatch ? members.length + " MEMBERS" : names[0];
  const fileData = {
    chatId,
    addedBy,
    newcomer: newcomerLabel,
    memberNo: isBatch ? String(members.length) + " JOINED" : (memberCount || "—"),
    palette,
    designIndex: cycle.designIndex,
    mediaType: cycle.mediaType,
    photos: { addedBy: addedByPhoto, group: groupPhoto, newcomer: firstMemberPhoto }
  };

  const caption = "🎉 𝐖𝐄𝐋𝐂𝐎𝐌𝐄 𝐓𝐎 𝐎𝐔𝐑 𝐆𝐑𝐎𝐔𝐏 🎉\n\n" +
    (isBatch
      ? "🌸 একসাথে " + members.length + " জন নতুন সদস্য আমাদের পরিবারের সাথে যুক্ত হয়েছে!\n\n"
      : "🌸 নতুন একজন সদস্য আমাদের পরিবারের সাথে যুক্ত হয়েছে!\n\n") +
    "👤 𝐍𝐄𝐖 𝐌𝐄𝐌𝐁𝐄𝐑: " + names.join(", ") + "\n" +
    "➕ 𝐀𝐃𝐃𝐄𝐃 𝐁𝐘: " + addedBy + "\n" +
    "👥 𝐆𝐑𝐎𝐔𝐏: " + groupName + "\n" +
    "🔢 𝐌𝐄𝐌𝐁𝐄𝐑 𝐍𝐎: " + (memberCount || "—") + "\n\n" +
    "━━━━━━━━━━━━━━━\n" +
    "💖 তোমাদের সবাইকে আমাদের ছোট্ট পরিবারে স্বাগতম!\n" +
    "✨ সবার সাথে ভালো ব্যবহার করবে এবং গ্রুপের নিয়ম মেনে চলবে।\n" +
    "🦋 𝐄𝐍𝐉𝐎𝐘 𝐘𝐎𝐔𝐑 𝐒𝐓𝐀𝐘!\n" +
    "━━━━━━━━━━━━━━━\n" +
    "👑 𝐏𝐎𝐖𝐄𝐑𝐄𝐃 𝐁𝐘 𝐍𝐈𝐉𝐇𝐔𝐌 𝐁𝐎𝐓";

  let filePath = null;
  try {
    if (fileData.mediaType === "gif") {
      try {
        filePath = await createWelcomeGif(fileData);
        await bot.sendAnimation(chatId, filePath, {
          caption,
          reply_to_message_id: msg.message_id
        });
      } catch (gifError) {
        console.error("[WELCOME GIF ERROR]:", gifError.message);
        try { if (filePath && fs.existsSync(filePath)) await fs.unlink(filePath); } catch (_) {}
        filePath = await createWelcomeImage(fileData);
        await bot.sendPhoto(chatId, filePath, {
          caption,
          reply_to_message_id: msg.message_id
        });
      }
    } else {
      filePath = await createWelcomeImage(fileData);
      await bot.sendPhoto(chatId, filePath, {
        caption,
        reply_to_message_id: msg.message_id
      });
    }
  } finally {
    try { if (filePath && fs.existsSync(filePath)) await fs.unlink(filePath); } catch (_) {}
  }
}

module.exports = function (bot) {
  bot.on("message", async (msg) => {
    if (!msg || !msg.chat || !Array.isArray(msg.new_chat_members) || !msg.new_chat_members.length) return;

    const members = msg.new_chat_members.filter(member => member && !member.is_bot);
    if (!members.length) return;

    try {
      await sendWelcome(bot, msg, members);
    } catch (error) {
      console.error("[WELCOME ERROR]:", error.message);
      try {
        const names = members.map(displayName).join(", ");
        await bot.sendMessage(msg.chat.id, "🎉 Welcome " + names + "! গ্রুপে স্বাগতম।", {
          reply_to_message_id: msg.message_id
        });
      } catch (_) {}
    }
  });
};

