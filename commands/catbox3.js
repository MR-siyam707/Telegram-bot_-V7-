const axios = require("axios");
const fs = require("fs-extra");
const path = require("path");

const AUTHOR_LOCK = "𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍";
const MAX_FILE_SIZE = 20 * 1024 * 1024;
const CACHE_DIR = path.join(__dirname, "cache", "catbox3");

async function getUploadApiUrl() {
  try {
    const res = await axios.get(
      "https://raw.githubusercontent.com/Ayan-alt-deep/xyc/main/baseApiurl.json",
      { timeout: 10000 }
    );
    const candidate = res.data?.catbox;
    if (typeof candidate === "string" && candidate.startsWith("https://")) {
      return candidate;
    }
  } catch (_) {}
  return "https://catbox.moe/user/api.php";
}

async function setReaction(bot, chatId, messageId, emoji) {
  try {
    if (typeof bot.setMessageReaction === "function") {
      await bot.setMessageReaction(chatId, messageId, {
        reaction: [{ type: "emoji", emoji }]
      });
    }
  } catch (_) {}
}

function getRepliedMedia(msg) {
  const replied = msg.reply_to_message;
  if (!replied) return null;

  if (Array.isArray(replied.photo) && replied.photo.length) {
    const photo = replied.photo[replied.photo.length - 1];
    return { fileId: photo.file_id, filename: "telegram-photo.jpg", mimeType: "image/jpeg" };
  }

  if (replied.video?.file_id) {
    return {
      fileId: replied.video.file_id,
      filename: replied.video.file_name || "telegram-video.mp4",
      mimeType: replied.video.mime_type || "video/mp4"
    };
  }

  if (replied.document?.file_id) {
    const doc = replied.document;
    const mime = doc.mime_type || "application/octet-stream";
    if (!mime.startsWith("image/") && !mime.startsWith("video/")) return null;
    return {
      fileId: doc.file_id,
      filename: doc.file_name || (mime.startsWith("image/") ? "telegram-image" : "telegram-video"),
      mimeType: mime
    };
  }

  return null;
}

module.exports = {
  config: {
    name: "catbox3",
    aliases: ["ct3"],
    version: "1.3",
    author: AUTHOR_LOCK,
    countDown: 5,
    role: 0,
    shortDescription: "Upload media to catbox.moe",
    longDescription: "Upload replied image or video to catbox.moe and get link",
    category: "tools",
    guide: "/catbox3 (reply to an image or video)"
  },

  execute: async function (bot, msg) {
    if (!msg?.chat || !msg.from) return;

    const media = getRepliedMedia(msg);
    if (!media) {
      return bot.sendMessage(msg.chat.id,
        `» 👑 ${AUTHOR_LOCK} 👑
───────────────
» 📁 যেকোনো ছবি অথবা
» 🎬 ভিডিওতে রিপ্লাই দিন!
───────────────
» 🧚‍♀️ ‿𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`,
        { reply_to_message_id: msg.message_id }
      );
    }

    let tempPath;
    let loading;
    await setReaction(bot, msg.chat.id, msg.message_id, "🕛");

    try {
      loading = await bot.sendMessage(msg.chat.id,
        `» 👑 ${AUTHOR_LOCK} 👑
───────────────
» 🚀 ফাইল ক্যাটবক্সে পাঠানোর কাজ
» 🌌 দ্রুত গতিতে চলছে...
───────────────
» 🧚‍♀️ ‿𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`,
        { reply_to_message_id: msg.message_id }
      );

      const fileUrl = await bot.getFileLink(media.fileId);
      const response = await axios.get(fileUrl, {
        responseType: "arraybuffer",
        timeout: 30000,
        maxContentLength: MAX_FILE_SIZE,
        maxBodyLength: MAX_FILE_SIZE
      });
      const buffer = Buffer.from(response.data);
      if (!buffer.length || buffer.length > MAX_FILE_SIZE) {
        throw new Error("ফাইলটি খালি অথবা ২০ MB-এর বেশি।");
      }

      await fs.ensureDir(CACHE_DIR);
      const safeName = path.basename(media.filename).replace(/[^a-zA-Z0-9._-]/g, "_") || "upload.bin";
      tempPath = path.join(CACHE_DIR, `${Date.now()}_${process.pid}_${safeName}`);
      await fs.writeFile(tempPath, buffer);

      const uploadApiUrl = await getUploadApiUrl();
      const form = new FormData();
      form.append("reqtype", "fileupload");
      form.append("fileToUpload", new Blob([buffer], { type: media.mimeType }), safeName);

      const uploadResponse = await fetch(uploadApiUrl, {
        method: "POST",
        body: form,
        signal: AbortSignal.timeout(60000)
      });
      const uploadText = (await uploadResponse.text()).trim();
      if (!uploadResponse.ok || !/^https?:\/\//i.test(uploadText)) {
        throw new Error("Catbox থেকে বৈধ লিংক পাওয়া যায়নি।");
      }

      await setReaction(bot, msg.chat.id, msg.message_id, "✅");
      await bot.sendMessage(msg.chat.id,
        `» 👑 ${AUTHOR_LOCK} 👑
───────────────
» 💎 মিডিয়া আপলোড সম্পন্ন!
» ✨ লিঙ্ক: ${uploadText}`,
        { reply_to_message_id: msg.message_id, disable_web_page_preview: true }
      );
    } catch (err) {
      console.error("[catbox3] Upload failed:", err);
      await setReaction(bot, msg.chat.id, msg.message_id, "❌");
      await bot.sendMessage(msg.chat.id,
        `» 👑 ${AUTHOR_LOCK} 👑
───────────────
» 🚨 আপলোড ব্যর্থ হয়েছে!
» 📡 ${String(err.message || err).slice(0, 180)}
» 🔄 পুনরায় চেষ্টা করুন।
───────────────
» 🧚‍♀️ ‿𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`,
        { reply_to_message_id: msg.message_id }
      );
    } finally {
      if (tempPath) await fs.remove(tempPath).catch(() => {});
      if (loading?.message_id) {
        try { await bot.deleteMessage(msg.chat.id, loading.message_id); } catch (_) {}
      }
    }
  }
};
