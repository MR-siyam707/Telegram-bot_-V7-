const fs = require("fs-extra");
const path = require("path");
const os = require("os");
const axios = require("axios");
const { createCanvas, loadImage } = require("canvas");
const GIFEncoder = require("gifencoder");

const WIDTH = 128;
const HEIGHT = 128;
const FRAME_COUNT = 6;

function getTargetUser(msg) {
  const entities = [...(msg.entities || []), ...(msg.caption_entities || [])];
  const textMention = entities.find(entity => entity.type === "text_mention" && entity.user);
  if (textMention) return textMention.user;
  if (msg.reply_to_message && msg.reply_to_message.from) return msg.reply_to_message.from;
  return null;
}

function drawHand(ctx, progress) {
  ctx.save();
  ctx.translate(0, 2 + progress * 9);
  ctx.fillStyle = "#F2B889";
  ctx.strokeStyle = "#C98761";
  ctx.lineWidth = 2;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(38, 0);
  ctx.lineTo(38, 25);
  ctx.quadraticCurveTo(38, 31, 44, 31);
  ctx.lineTo(48, 18);
  ctx.quadraticCurveTo(50, 13, 54, 16);
  ctx.lineTo(59, 31);
  ctx.quadraticCurveTo(64, 37, 69, 31);
  ctx.lineTo(74, 17);
  ctx.quadraticCurveTo(77, 12, 81, 16);
  ctx.lineTo(84, 33);
  ctx.quadraticCurveTo(91, 41, 97, 32);
  ctx.lineTo(101, 21);
  ctx.quadraticCurveTo(105, 16, 109, 21);
  ctx.lineTo(111, 50);
  ctx.quadraticCurveTo(112, 69, 96, 79);
  ctx.lineTo(46, 79);
  ctx.quadraticCurveTo(32, 70, 34, 55);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

async function createPetGif(avatarBuffer, outputPath) {
  const avatar = await loadImage(avatarBuffer);
  const encoder = new GIFEncoder(WIDTH, HEIGHT);
  const canvas = createCanvas(WIDTH, HEIGHT);
  const ctx = canvas.getContext("2d");
  const output = fs.createWriteStream(outputPath);
  encoder.createReadStream().pipe(output);
  const finished = new Promise((resolve, reject) => {
    output.once("finish", resolve);
    output.once("error", reject);
    encoder.on("error", reject);
  });
  encoder.start();
  encoder.setRepeat(0);
  encoder.setDelay(90);
  encoder.setQuality(10);
  for (let frame = 0; frame < FRAME_COUNT; frame++) {
    const progress = frame <= 2 ? frame / 2 : (5 - frame) / 3;
    const squeeze = Math.max(0, progress) * 8;
    ctx.fillStyle = "#FFFFFF";
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    ctx.save();
    ctx.beginPath();
    ctx.arc(64, 76 + squeeze * 0.35, 38, 0, Math.PI * 2);
    ctx.closePath();
    ctx.clip();
    ctx.drawImage(avatar, 26, 38 + squeeze * 0.65, 76, 76 - squeeze);
    ctx.restore();
    ctx.strokeStyle = "#E6E6E6";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(64, 76 + squeeze * 0.35, 38, 0, Math.PI * 2);
    ctx.stroke();
    drawHand(ctx, progress);
    encoder.addFrame(ctx);
  }
  encoder.finish();
  await finished;
}

module.exports = {
  name: "pet",
  version: "1.1",
  author: "𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍",
  role: 0,
  category: "fun",
  shortDescription: "Pet a user",
  longDescription: "Generates a pet GIF using the Telegram profile photo of a mentioned or replied-to user.",
  guide: "pet (reply to a user or select a Telegram user mention)",
  execute: async (bot, msg) => {
    const target = getTargetUser(msg);
    if (!target) {
      return bot.sendMessage(msg.chat.id, "» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑\n───────────────\n» ⚠️ 𝗨𝗦𝗔𝗚𝗘\n» 📌 যাকে পেট করতে চান তাকে মেনশন করুন (Telegram suggestion থেকে user select করুন), অথবা তার মেসেজে রিপ্লাই দিয়ে /pet লিখুন!\n───────────────\n» 🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧", { reply_to_message_id: msg.message_id });
    }
    const displayName = [target.first_name, target.last_name].filter(Boolean).join(" ") || target.username || "এই ব্যবহারকারী";
    let tempDir;
    try {
      const photos = await bot.getUserProfilePhotos(target.id, { limit: 1 });
      const photoSizes = photos && photos.photos && photos.photos[0];
      if (!photoSizes || !photoSizes.length) {
        return bot.sendMessage(msg.chat.id, `» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑\n───────────────\n» ⚠️ 𝗡𝗢 𝗣𝗥𝗢𝗙𝗜𝗟𝗘 𝗣𝗛𝗢𝗧𝗢\n» ❌ ${displayName}-এর Telegram প্রোফাইল ছবি পাওয়া যায়নি!`, { reply_to_message_id: msg.message_id });
      }
      const largestPhoto = photoSizes[photoSizes.length - 1];
      const fileUrl = await bot.getFileLink(largestPhoto.file_id);
      const response = await axios.get(fileUrl, { responseType: "arraybuffer", timeout: 15000, maxContentLength: 8 * 1024 * 1024 });
      tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "telegram-pet-"));
      const filePath = path.join(tempDir, `pet_${target.id}_${Date.now()}.gif`);
      await createPetGif(Buffer.from(response.data), filePath);
      await bot.sendAnimation(msg.chat.id, filePath, {
        caption: `» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑\n───────────────\n» 🐾 𝗣𝗘𝗧 𝗣𝗘𝗧\n» 🐱 ${displayName}-কে কিউট একটা আদর দেওয়া হলো!\n───────────────\n» 🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`,
        reply_to_message_id: msg.message_id
      });
    } catch (error) {
      console.error("❌ Pet command error:", error);
      return bot.sendMessage(msg.chat.id, "» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑\n───────────────\n» ⚠️ 𝗘𝗥𝗥𝗢𝗥\n» ❌ পেট GIF তৈরি করতে সমস্যা হয়েছে! ব্যবহারকারীর প্রোফাইল ছবি ও বটের permission পরীক্ষা করুন।\n───────────────\n» 🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧", { reply_to_message_id: msg.message_id });
    } finally {
      if (tempDir) await fs.remove(tempDir).catch(() => {});
    }
  }
};
