const axios = require("axios");
const fs = require("fs-extra");
const path = require("path");

const MAX_FILE_SIZE = 20 * 1024 * 1024;
const CACHE_DIR = path.join(__dirname, "cache", "catbox2");
const CATBOX_API = "https://catbox.moe/user/api.php";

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
    return {
      fileId: replied.photo[replied.photo.length - 1].file_id,
      filename: "telegram-photo.jpg",
      mimeType: "image/jpeg"
    };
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
    const mimeType = doc.mime_type || "application/octet-stream";
    if (!mimeType.startsWith("image/") && !mimeType.startsWith("video/")) return null;
    return {
      fileId: doc.file_id,
      filename: doc.file_name || (mimeType.startsWith("image/") ? "image-upload" : "video-upload"),
      mimeType
    };
  }

  return null;
}

module.exports = {
  config: {
    name: "catbox2",
    aliases: ["cb"],
    version: "1.7",
    author: "MahMUD",
    countDown: 10,
    role: 0,
    description: "যেকোনো মিডিয়া ফাইলকে লিঙ্কে রূপান্তর করুন",
    category: "tools",
    guide: "/catbox2 — যেকোনো ছবি/ভিডিওতে রিপ্লাই দিয়ে ব্যবহার করুন"
  },

  execute: async function (bot, msg) {
    if (!msg?.chat || !msg.from) return;

    const media = getRepliedMedia(msg);
    if (!media) {
      return bot.sendMessage(msg.chat.id,
        "× একটি ছবি বা ভিডিওতে রিপ্লাই দিয়ে /catbox2 ব্যবহার করুন!",
        { reply_to_message_id: msg.message_id }
      );
    }

    let loading;
    let tempPath;
    await setReaction(bot, msg.chat.id, msg.message_id, "⌛");

    try {
      loading = await bot.sendMessage(msg.chat.id,
        "» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑
───────────────
» 🚀 মিডিয়া Catbox-এ আপলোড হচ্ছে...
» ⏳ অনুগ্রহ করে অপেক্ষা করুন।
───────────────
» 🧚‍♀️ ‿𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧",
        { reply_to_message_id: msg.message_id }
      );

      // Never send Telegram's token-bearing file URL to a third-party proxy.
      // Download the file through Telegram, then upload its bytes directly to Catbox.
      const telegramFileUrl = await bot.getFileLink(media.fileId);
      const response = await axios.get(telegramFileUrl, {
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
      const safeName = path.basename(media.filename).replace(/[^a-zA-Z0-9._-]/g, "_") || "media.bin";
      tempPath = path.join(CACHE_DIR, `${Date.now()}_${process.pid}_${safeName}`);
      await fs.writeFile(tempPath, buffer);

      const form = new FormData();
      form.append("reqtype", "fileupload");
      form.append("fileToUpload", new Blob([buffer], { type: media.mimeType }), safeName);

      const uploadResponse = await fetch(CATBOX_API, {
        method: "POST",
        body: form,
        signal: AbortSignal.timeout(60000)
      });
      const link = (await uploadResponse.text()).trim();
      if (!uploadResponse.ok || !/^https?:\/\//i.test(link)) {
        throw new Error("Catbox থেকে বৈধ লিংক পাওয়া যায়নি।");
      }

      await setReaction(bot, msg.chat.id, msg.message_id, "✅");
      await bot.sendMessage(msg.chat.id, link, {
        reply_to_message_id: msg.message_id,
        disable_web_page_preview: true
      });
    } catch (err) {
      console.error("[catbox2] Upload error:", err);
      await setReaction(bot, msg.chat.id, msg.message_id, "🐧");
      await bot.sendMessage(msg.chat.id,
        `× সমস্যা হয়েছে: ${String(err.response?.data?.error || err.message || err).slice(0, 220)}`,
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
