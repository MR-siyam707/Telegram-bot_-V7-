const axios = require("axios");
const fs = require("fs-extra");
const path = require("path");

const BASE_URL = "https://honeysee-api.vqx.workers.dev";

function safeRun(fn) {
  try {
    return fn();
  } catch (e) {
    return null;
  }
}

module.exports = {
  config: {
    name: "song",
    aliases: ["sing"],
    version: "9.3.0",
    author: "𝆠፝𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍",
    role: 0,
    description: "Stable YouTube music downloader",
    category: "media",
    usages: "song <name/link>",
    cooldowns: 5
  },

  onStart: async function ({ bot, msg, args }) {
    const chatId = msg.chat.id;
    const messageId = msg.message_id;
    const query = args.join(" ").trim();

    if (!query) {
      return bot.sendMessage(chatId, "⚠️ গান নাম বা YouTube link দিন", {
        reply_to_message_id: messageId
      });
    }

    let videoID = "";
    let filePath = null;
    let loadingId = null;

    try {
      if (query.includes("youtu")) {
        const match = query.match(/(?:v=|youtu\.be\/|\/shorts\/|\/embed\/)([a-zA-Z0-9_-]{11})/);
        if (match && match[1]) videoID = match[1];
      }

      if (!videoID) {
        const searchRes = await axios.get(
          "https://www.youtube.com/results?search_query=" + encodeURIComponent(query),
          { headers: { "User-Agent": "Mozilla/5.0" }, timeout: 30000 }
        );
        const matches = [...searchRes.data.matchAll(/"videoId":"([a-zA-Z0-9_-]{11})"/g)];
        const videoIDs = [...new Set(matches.map(m => m[1]))];

        if (!videoIDs.length) {
          return bot.sendMessage(chatId, "❌ গান পাওয়া যায়নি", {
            reply_to_message_id: messageId
          });
        }
        videoID = videoIDs[0];
      }

      const loading = await bot.sendMessage(chatId, "🎧 Downloading...", {
        reply_to_message_id: messageId
      });
      loadingId = loading.message_id;

      const cacheDir = path.join(__dirname, "cache");
      await fs.ensureDir(cacheDir);
      filePath = path.join(cacheDir, "song_" + Date.now() + ".m4a");

      const downloadUrl = BASE_URL + "/down?url=" + videoID + "&format=m4a";
      const response = await axios({
        url: downloadUrl,
        method: "GET",
        responseType: "stream",
        timeout: 45000
      });

      await new Promise((resolve, reject) => {
        const writer = fs.createWriteStream(filePath);
        response.data.pipe(writer);
        writer.on("finish", resolve);
        writer.on("error", reject);
        response.data.on("error", reject);
      });

      if (loadingId) {
        await bot.deleteMessage(chatId, loadingId).catch(() => {});
        loadingId = null;
      }

      const ytLink = "https://www.youtube.com/watch?v=" + videoID;
      const title = query;
      const caption = "🎵 SONG DOWNLOADED\n\n📌 Title: " + title +
        "\n🔗 Link: " + ytLink +
        "\n👑 𝗢𝗪𝗡𝗘𝗥 𝆠፝𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑";

      await bot.sendAudio(chatId, fs.createReadStream(filePath), {
        caption,
        title,
        performer: "𝆠፝𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍",
        reply_to_message_id: messageId
      });

      safeRun(() => {
        if (filePath && fs.existsSync(filePath)) fs.unlinkSync(filePath);
      });
      filePath = null;
    } catch (err) {
      console.log("Song Error:", err);
      if (loadingId) await bot.deleteMessage(chatId, loadingId).catch(() => {});
      await bot.sendMessage(
        chatId,
        "❌সমস্যা হয়েছে 🚨বস সিয়াম এর ইনবক্সে নক দাও🌚\nt.me/ri_siyam",
        { reply_to_message_id: messageId }
      ).catch(() => {});
    } finally {
      if (filePath) safeRun(() => {
        if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
      });
    }
  }
};
