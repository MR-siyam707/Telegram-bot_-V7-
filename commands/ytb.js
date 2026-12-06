const axios = require("axios");
const fs = require("fs-extra");
const path = require("path");

const BASE_URL = "https://honeysee-api.vqx.workers.dev";
const sessions = new Map();

async function searchVideos(query) {
  const searchRes = await axios.get(
    "https://www.youtube.com/results?search_query=" + encodeURIComponent(query),
    {
      headers: { "User-Agent": "Mozilla/5.0" },
      timeout: 30000
    }
  );

  const html = searchRes.data;
  const idMatches = [...html.matchAll(/"videoId":"([a-zA-Z0-9_-]{11})"/g)];
  const titleMatches = [...html.matchAll(/"title":\{"runs":\[\{"text":"([^"]+)"\}\]\}/g)];
  const results = [];
  const seen = new Set();

  for (let i = 0; i < idMatches.length && results.length < 6; i++) {
    const id = idMatches[i][1];
    if (seen.has(id)) continue;
    seen.add(id);
    results.push({
      id,
      title: titleMatches[results.length] ? titleMatches[results.length][1] : "YouTube Video " + (results.length + 1),
      thumbnail: "https://i.ytimg.com/vi/" + id + "/hqdefault.jpg"
    });
  }

  return results;
}

async function downloadToFile(url, filePath) {
  const response = await axios({
    url,
    method: "GET",
    responseType: "stream",
    timeout: 60000
  });

  await new Promise((resolve, reject) => {
    const writer = fs.createWriteStream(filePath);
    response.data.pipe(writer);
    writer.on("finish", resolve);
    writer.on("error", reject);
    response.data.on("error", reject);
  });
}

module.exports = {
  config: {
    name: "ytb",
    aliases: ["youtube", "yt", "ytb2"],
    version: "3.0",
    author: "Siyam Hasan",
    countDown: 5,
    role: 0,
    description: {
      bn: "ইউটিউব গান ও ভিডিও সার্চ এবং ডাউনলোড করার সিস্টেম (XZ MUSIC & VIDEO API)",
      en: "YouTube music and video search & download system"
    },
    category: "media"
  },

  onStart: async function ({ bot, msg, args }) {
    const chatId = msg.chat.id;
    const messageId = msg.message_id;
    const senderId = String(msg.from && msg.from.id || "");
    const input = args.join(" ").trim();
    const firstWord = (msg.text || "").trim().split(/\s+/)[0].replace(/^\/+/, "").split("@")[0].toLowerCase();
    const isAudio = firstWord === "ytb2";

    if (!input) {
      return bot.sendMessage(
        chatId,
        "👉 ব্যবহারবিধি:\n\n1️⃣ ভিডিও সার্চ করতে: ytb [গানের নাম]\n2️⃣ সরাসরি অডিও ডাউনলোড করতে: ytb2 [গানের নাম]",
        { reply_to_message_id: messageId }
      );
    }

    let statusId = null;
    let filePath = null;

    try {
      await bot.sendChatAction(chatId, isAudio ? "upload_audio" : "typing");

      if (isAudio) {
        const searchRes = await axios.get(
          "https://www.youtube.com/results?search_query=" + encodeURIComponent(input),
          { headers: { "User-Agent": "Mozilla/5.0" }, timeout: 30000 }
        );
        const matches = [...searchRes.data.matchAll(/"videoId":"([a-zA-Z0-9_-]{11})"/g)];
        const videoIDs = [...new Set(matches.map(m => m[1]))];

        if (!videoIDs.length) {
          return bot.sendMessage(chatId, "⭕ দুঃখিত, এই নামে কোনো ভিডিও পাওয়া যায়নি!", {
            reply_to_message_id: messageId
          });
        }

        const videoID = videoIDs[0];
        const downMsg = await bot.sendMessage(chatId, "⬇️ অডিও ডাউনলোড হচ্ছে...", {
          reply_to_message_id: messageId
        });
        statusId = downMsg.message_id;

        const cacheDir = path.join(__dirname, "cache");
        await fs.ensureDir(cacheDir);
        filePath = path.join(cacheDir, "audio_" + Date.now() + ".m4a");
        await downloadToFile(BASE_URL + "/down?url=" + videoID + "&format=m4a", filePath);

        await bot.sendAudio(chatId, fs.createReadStream(filePath), {
          caption: "👑𝗢𝗪𝗡𝗘𝗥 🪄 𝆠፝𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑\n🎵 অডিও সফলভাবে ডাউনলোড হয়েছে!",
          reply_to_message_id: messageId
        });

        if (statusId) await bot.deleteMessage(chatId, statusId).catch(() => {});
        statusId = null;
        return;
      }

      const results = await searchVideos(input);
      if (!results.length) {
        return bot.sendMessage(chatId, "⭕ কোনো ফলাফল পাওয়া যায়নি!", {
          reply_to_message_id: messageId
        });
      }

      const cacheDir = path.join(__dirname, "cache");
      await fs.ensureDir(cacheDir);

      const media = [];
      for (let i = 0; i < results.length; i++) {
        try {
          const thumbPath = path.join(cacheDir, "ytb_thumb_" + Date.now() + "_" + i + ".jpg");
          const res = await axios.get(results[i].thumbnail, {
            responseType: "arraybuffer",
            timeout: 10000
          });
          await fs.writeFile(thumbPath, Buffer.from(res.data));
          media.push({
            type: "photo",
            media: fs.createReadStream(thumbPath),
            caption: (i + 1) + ". " + results[i].title
          });
        } catch (e) {}
      }

      if (media.length) {
        await bot.sendMediaGroup(chatId, media, { reply_to_message_id: messageId }).catch(() => {});
      }

      const sessionId = Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
      sessions.set(sessionId, { chatId, senderId, results });
      const keyboard = results.map((r, i) => ([{
        text: (i + 1) + "️⃣ " + r.title.slice(0, 45),
        callback_data: "ytb:" + sessionId + ":" + i
      }]));

      await bot.sendMessage(
        chatId,
        "📌 নাম্বার দিয়ে ভিডিও সিলেক্ট করো:\n\n" +
          results.map((r, i) => (i + 1) + ". " + r.title).join("\n\n"),
        {
          reply_to_message_id: messageId,
          reply_markup: { inline_keyboard: keyboard }
        }
      );
    } catch (e) {
      if (statusId) await bot.deleteMessage(chatId, statusId).catch(() => {});
      await bot.sendMessage(chatId, "❌ API সমস্যা: " + (e.message || "Unknown error"), {
        reply_to_message_id: messageId
      }).catch(() => {});
    } finally {
      if (filePath) await fs.unlink(filePath).catch(() => {});
    }
  },

  onCallbackQuery: async function (bot, query) {
    const data = query && query.data || "";
    if (!data.startsWith("ytb:")) return;

    const parts = data.split(":");
    const sessionId = parts[1];
    const index = Number(parts[2]);
    const session = sessions.get(sessionId);

    if (!session || !Number.isInteger(index) || !session.results[index]) {
      await bot.answerCallbackQuery(query.id, { text: "এই সিলেকশনটি আর পাওয়া যাচ্ছে না।" }).catch(() => {});
      return;
    }

    if (String(query.from.id) !== session.senderId) {
      await bot.answerCallbackQuery(query.id, { text: "এই মেনুটি অন্য ইউজারের জন্য।", show_alert: true }).catch(() => {});
      return;
    }

    await bot.answerCallbackQuery(query.id, { text: "ভিডিও ডাউনলোড হচ্ছে..." }).catch(() => {});
    const selectedVideo = session.results[index];
    const chatId = session.chatId;
    let statusId = null;
    let filePath = null;

    try {
      const downMsg = await bot.sendMessage(chatId, "⬇️ ভিডিও ডাউনলোড হচ্ছে, অনুগ্রহ করে অপেক্ষা করুন...");
      statusId = downMsg.message_id;

      const cacheDir = path.join(__dirname, "cache");
      await fs.ensureDir(cacheDir);
      filePath = path.join(cacheDir, "video_" + Date.now() + ".mp4");

      await downloadToFile(
        BASE_URL + "/down?url=" + selectedVideo.id + "&format=mp4",
        filePath
      );

      await bot.sendVideo(chatId, fs.createReadStream(filePath), {
        caption: "👑𝗢𝗪𝗡𝗘𝗥\n🪄 𝆠፝𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑\n🎬 " + selectedVideo.title,
        supports_streaming: true
      });

      if (statusId) await bot.deleteMessage(chatId, statusId).catch(() => {});
      statusId = null;
      sessions.delete(sessionId);
    } catch (e) {
      if (statusId) await bot.deleteMessage(chatId, statusId).catch(() => {});
      await bot.sendMessage(chatId, "❌ সমস্যা: " + (e.message || "ভিডিও ডাউনলোড ব্যর্থ হয়েছে!")).catch(() => {});
    } finally {
      if (filePath) await fs.unlink(filePath).catch(() => {});
    }
  }
};
