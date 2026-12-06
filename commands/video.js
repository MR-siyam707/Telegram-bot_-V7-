const axios = require("axios");
const fs = require("fs-extra");
const path = require("path");

const VIDEO_API_BASE = "https://eryxenx.agi.bd/api/video";

async function searchVideo(query) {
  const searchRes = await axios.get(
    "https://www.youtube.com/results?search_query=" + encodeURIComponent(query),
    {
      headers: { "User-Agent": "Mozilla/5.0" },
      timeout: 30000
    }
  );

  const html = searchRes.data;
  const ids = [...new Set([...html.matchAll(/"videoId":"([a-zA-Z0-9_-]{11})"/g)].map(m => m[1]))];
  const titles = [...html.matchAll(/"title":\{"runs":\[\{"text":"([^"]+)"/g)].map(m => m[1]);

  if (!ids.length) return null;

  return {
    id: ids[0],
    title: titles[0] || "YouTube Video",
    url: "https://www.youtube.com/watch?v=" + ids[0]
  };
}

async function fetchVideoInfo(videoUrl) {
  const infoRes = await axios.get(VIDEO_API_BASE, {
    params: { url: videoUrl },
    timeout: 60000
  });

  const data = infoRes.data;
  if (!data || !data.success || !data.downloadUrl) {
    throw new Error((data && data.error) || "downloadUrl paoa jayni API response e");
  }
  return data;
}

async function streamDownloadToFile(dlUrl, filePath) {
  const response = await axios.get(dlUrl, {
    responseType: "stream",
    timeout: 300000,
    maxContentLength: Infinity,
    maxBodyLength: Infinity,
    headers: {
      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
    }
  });

  const contentType = response.headers["content-type"] || "";
  if (!contentType.includes("video") && !contentType.includes("octet-stream")) {
    throw new Error("Invalid video file received from download service.");
  }

  await new Promise((resolve, reject) => {
    const writer = fs.createWriteStream(filePath);
    let failed = false;
    const fail = err => {
      if (failed) return;
      failed = true;
      writer.destroy();
      fs.unlink(filePath, () => {});
      reject(err);
    };
    response.data.on("error", fail);
    writer.on("error", fail);
    writer.on("close", () => {
      if (!failed) resolve();
    });
    response.data.pipe(writer);
  });

  const stats = await fs.stat(filePath);
  if (stats.size < 1024) {
    await fs.unlink(filePath).catch(() => {});
    throw new Error("Downloaded video is incomplete.");
  }
}

function extractApiErrorMessage(err) {
  const raw = err.response && err.response.data;
  if (raw && typeof raw === "object" && !Buffer.isBuffer(raw)) {
    if (raw.error) return raw.error;
    if (raw.message) return raw.message;
  }
  return err.message || "An unexpected error occurred.";
}

module.exports = {
  config: {
    name: "video",
    aliases: ["videos", "ytvideo"],
    version: "2.2.1",
    author: "𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍",
    countDown: 5,
    role: 0,
    shortDescription: { en: "Search and download a YouTube video" },
    longDescription: { en: "Search and download the top matching YouTube video automatically." },
    category: "media",
    guide: { en: "{pn} <video name>" }
  },

  onStart: async function ({ bot, msg, args }) {
    const chatId = msg.chat.id;
    const messageId = msg.message_id;
    const query = args.join(" ").trim();

    if (!query) {
      return bot.sendMessage(chatId, "❌ Please provide a video name.\n📌 Example: video Let Me Love You", {
        reply_to_message_id: messageId
      });
    }

    let tempMsgId = null;
    let filePath = null;

    try {
      const searching = await bot.sendMessage(
        chatId,
        "🔍 𝐒𝐄𝐀𝐑 𝐂𝐇𝐢𝐍𝐆\n━━━━━━━━━━━━━━━\n📌 𝐐𝐍𝐄𝐑𝐘: " + query + "\n⏳ 𝐏𝐋𝐄𝐀𝐒𝐄 𝐖𝐀𝐢𝐓...",
        { reply_to_message_id: messageId }
      );
      tempMsgId = searching.message_id;

      const video = await searchVideo(query);
      if (!video || !video.url) throw new Error("No videos found for your query.");

      await bot.deleteMessage(chatId, tempMsgId).catch(() => {});
      tempMsgId = null;

      const downloading = await bot.sendMessage(
        chatId,
        "🎬 𝐕𝐈𝐃𝐄𝐎 𝐅𝐎𝐔𝐍𝐃\n━━━━━━━━━━━━━━━\n📖 𝐓𝐢𝐭𝐋𝐄: " + video.title + "\n⬇️ 𝐃𝐨𝐰𝐧𝐋𝐎𝐚𝐝𝐧𝐠...",
        { reply_to_message_id: messageId }
      );
      tempMsgId = downloading.message_id;

      const info = await fetchVideoInfo(video.url);
      const cacheDir = path.join(__dirname, "cache");
      await fs.ensureDir(cacheDir);
      filePath = path.join(cacheDir, "video_" + Date.now() + ".mp4");
      await streamDownloadToFile(info.downloadUrl, filePath);

      const title = info.title || video.title || "Unknown";
      const duration = video.duration || "N/A";
      const captionText =
        "━━━━━━━━━━━━━━━━━━\n" +
        "🎬 𝐕𝐈𝐃𝐄𝐎 𝐑𝐄𝐀𝐃𝐘 𝐕𝐈𝐃𝐄𝐎\n" +
        "━━━━━━━━━━━━━━━━━━\n" +
        "📖 𝐓𝐈𝐭𝐋𝐄: " + title + "\n" +
        "⏱ 𝐃𝐔𝐑𝐀𝐓𝐈𝐎𝐍: " + duration + "\n" +
        "🖌️ 𝐁𝐘: 𝐒𝐈𝐘𝐀𝐌 𝐇𝐀𝐒𝐀𝐍\n" +
        "━━━━━━━━━━━━━━━━━━";

      await bot.sendVideo(chatId, fs.createReadStream(filePath), {
        caption: captionText,
        reply_to_message_id: messageId,
        supports_streaming: true
      });

      if (tempMsgId) {
        await bot.deleteMessage(chatId, tempMsgId).catch(() => {});
        tempMsgId = null;
      }
    } catch (e) {
      if (tempMsgId) await bot.deleteMessage(chatId, tempMsgId).catch(() => {});
      console.error("[VIDEO COMMAND ERROR]:", e.response && e.response.data || e.message || e);
      await bot.sendMessage(
        chatId,
        "❌ 𝐅𝐀𝐈𝐋𝐄𝐃\n━━━━━━━━━━━━━━━\n𝐃𝐎𝐖𝐍𝐋𝐎𝐀𝐃 𝐅𝐀𝐈𝐋𝐄𝐃: " + extractApiErrorMessage(e),
        { reply_to_message_id: messageId }
      ).catch(() => {});
    } finally {
      if (filePath) await fs.unlink(filePath).catch(() => {});
    }
  }
};
