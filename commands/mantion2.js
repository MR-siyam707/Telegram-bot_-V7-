const axios = require("axios");
const fs = require("fs-extra");
const path = require("path");
const config = require("../config");

const CACHE_DIR = path.join(__dirname, "cache");
fs.ensureDirSync(CACHE_DIR);

const videoList = [
  { url: "https://files.catbox.moe/06qwxz.mp4", file: "video1.mp4" },
  { url: "https://files.catbox.moe/ltdeun.mp4", file: "video2.mp4" },
  { url: "https://files.catbox.moe/9k1ku9.mp4", file: "video3.mp4" },
  { url: "https://files.catbox.moe/qeojk3.mp4", file: "video4.mp4" },
  { url: "https://files.catbox.moe/gmnzfc.mp4", file: "video5.mp4" }
];

const USER_COOLDOWN = 3 * 60 * 1000;
const lastReplyUser = new Map();
const ADMIN_IDS = new Set([
  String(config.ownerID || ""),
  ...((config.adminIDs || []).map(String))
].filter(Boolean));
const ADMIN_USERNAME = String(config.ownerUsername || "ri_siyam").replace(/^@/, "").toLowerCase();

const TRIGGERS = [
  "ri_siyam",
  "@ri_siyam",
  "siyam",
  "সিয়া ম",
  "সিয়াম ভাই",
  "boss siyam",
  "siyam",
  "হৃদয়",
  "হৃদয় ভাই",
  "সিয়াম",
  "রিদয় ভাই",
  "বট ওনার কে"
].map(value => value.toLowerCase().trim());

const captions = [
  "মেনশন দিলেই বস সিয়ামের খবর নিতে চলে আসি! 👑✨",
  "আমার বস সিয়াম এখন ব্যস্ত আছেন, মেসেজ দিয়ে রাখুন। 🫡",
  "👉 বস সিয়াম এখন ব্যস্ত। ইনবক্সে মেসেজ দিয়ে রাখুন, সময় হলে উত্তর দেবেন। 🔰",
  "বস সিয়ামকে ডাকছেন? আপনার বার্তা পৌঁছে দেওয়া হলো! 📩",
  "বস সিয়ামকে মেনশন করার আগে একটা সালাম দিয়ে যান! 😄",
  "সিয়াম বস এখন ব্যস্ত, কী দরকার আমাকে বলতে পারেন! 😼",
  "বস সিয়ামকে এত মেনশন না দিয়ে সুন্দর করে মেসেজ দিন। 😊",
  "বস সিয়ামের সঙ্গে কথা বলতে চাইলে ইনবক্সে যোগাযোগ করুন। 💬",
  "বস সিয়ামকে মেনশন করেছেন—নোটিফিকেশন পাঠিয়ে দিলাম! 🔔",
  "একটু ধৈর্য ধরুন, বস সিয়াম ফ্রি হলে উত্তর দেবেন। 🌿",
  "বস সিয়ামের পক্ষ থেকে রইল শুভেচ্ছা! 🍫"
];

async function downloadVideo(video) {
  const filePath = path.join(CACHE_DIR, video.file);
  if (await fs.pathExists(filePath)) return filePath;

  const tempPath = filePath + ".part";
  const response = await axios.get(video.url, {
    responseType: "stream",
    timeout: 30000
  });

  try {
    await new Promise((resolve, reject) => {
      const writer = fs.createWriteStream(tempPath);
      response.data.pipe(writer);
      writer.on("finish", resolve);
      writer.on("error", reject);
      response.data.on("error", reject);
    });
    await fs.move(tempPath, filePath, { overwrite: true });
    console.log("[MANTION2] Downloaded:", video.file);
    return filePath;
  } catch (error) {
    await fs.remove(tempPath).catch(() => {});
    throw error;
  }
}

function isAdminMentioned(msg) {
  const text = String(msg.text || msg.caption || "").toLowerCase().trim();
  const entities = [
    ...(Array.isArray(msg.entities) ? msg.entities : []),
    ...(Array.isArray(msg.caption_entities) ? msg.caption_entities : [])
  ];

  const usernameMention = entities.some(entity =>
    entity.type === "mention" &&
    text.slice(entity.offset, entity.offset + entity.length).replace(/^@/, "").toLowerCase() === ADMIN_USERNAME
  );

  const textMention = entities.some(entity =>
    entity.type === "text_mention" &&
    entity.user &&
    ADMIN_IDS.has(String(entity.user.id))
  );

  const exactTrigger = TRIGGERS.includes(text);
  return usernameMention || textMention || exactTrigger;
}

module.exports = {
  name: "mantion2",
  version: "14.0",
  author: "SIYAM-HASAN",
  countDown: 0,
  role: 0,
  shortDescription: "Admin mention auto reply with user cooldown",
  category: "system",
  guide: "Admin-কে মেনশন করলে স্বয়ংক্রিয় রিপ্লাই ও ভিডিও পাঠাবে।",

  execute: async (bot, msg) => bot.sendMessage(
    msg.chat.id,
    "✨ Mantion2 স্বয়ংক্রিয় রিপ্লাই চালু আছে।",
    { reply_to_message_id: msg.message_id }
  ),

  onChat: async ({ bot, msg }) => {
    try {
      if (!msg || !msg.chat || !msg.from || msg.from.is_bot || !msg.message_id) return;

      const senderID = String(msg.from.id);
      if (ADMIN_IDS.has(senderID)) return;
      if (!isAdminMentioned(msg)) return;

      const now = Date.now();
      const lastReply = lastReplyUser.get(senderID) || 0;
      if (now - lastReply < USER_COOLDOWN) return;
      lastReplyUser.set(senderID, now);

      const rawCaption = captions[Math.floor(Math.random() * captions.length)];
      const styledCaption = `\n❖═══•༻🌺༺•═══❖\n『 ${rawCaption} 』\n❖═══•༻🌺༺•═══❖`;
      const selectedVideo = videoList[Math.floor(Math.random() * videoList.length)];

      try {
        const videoPath = await downloadVideo(selectedVideo);
        await bot.sendVideo(msg.chat.id, fs.createReadStream(videoPath), {
          caption: styledCaption,
          reply_to_message_id: msg.message_id,
          supports_streaming: true
        });
      } catch (videoError) {
        console.warn("[MANTION2] Video send failed:", videoError.message);
        await bot.sendMessage(msg.chat.id, styledCaption, {
          reply_to_message_id: msg.message_id
        });
      }
    } catch (error) {
      console.error("[MANTION2] Auto reply error:", error.message || error);
    }
  }
};
