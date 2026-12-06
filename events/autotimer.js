const moment = require("moment-timezone");
const axios = require("axios");
const fs = require("fs-extra");
const path = require("path");

const AUTHOR_LOCK = "𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍";
const DATA_DIR = path.join(__dirname, "..", "data");
const CACHE_DIR = path.join(__dirname, "..", "cache", "autotimer");
const GROUPS_FILE = path.join(DATA_DIR, "autotimer-groups.json");
const STATE_FILE = path.join(DATA_DIR, "autotimer-state.json");
const TIMEZONE = "Asia/Dhaka";
const DELETE_AFTER_MS = 30 * 60 * 1000;

const timerData = {
  "12:00 AM": { text: "🌌 রাত ১২টা বাজে ✦ নতুন দিনের জন্য এখনো জেগে আছো?🤨", url: "https://files.catbox.moe/rhamfo.mp4" },
  "01:00 AM": { text: "🌙 রাত ১টা বাজে ❖ গভীর রাত, এবার ঘুমিয়ে পড়ো সবাই 🤫", url: "https://files.catbox.moe/fo60go.mp4" },
  "02:00 AM": { text: "🖤 রাত ২টা বাজে ✧ কার কথা ভেবে জেগে আছো?🥺🥀", url: "https://files.catbox.moe/wpxoiz.mp4" },
  "03:00 AM": { text: "💤 রাত ৩টা বাজে ✪ এখনো জেগে আছো? হবু বউয়ের স্বপ্ন দেখছো নাকি 😂", url: "https://files.catbox.moe/lzdjnc.mp4" },
  "04:00 AM": { text: "🕌 ভোর ৪টা বাজে ✫ তাহাজ্জুদ কিংবা ফজরের প্রস্তুতি নাও 🤲", url: "https://files.catbox.moe/h11vzu.mp4" },
  "05:00 AM": { text: "🌅 ভোর ৫টা বাজে ✬ শুভ সকাল! নতুন দিনের শুভেচ্ছা, সারাদিন ভালো কাটুক☕", url: "https://files.catbox.moe/zuvn1n.mp4" },
  "06:00 AM": { text: "🌞 সকাল ৬টা বাজে ✭ ঘুম থেকে ওঠো, দেখো কত সকাল! 🌸", url: "https://tmpfiles.org/dl/weAaaCc17ZbR/catbox_1795555842743.mp4" },
  "07:00 AM": { text: "🍞 সকাল ৭টা বাজে ✮ জলদি ব্রেকফাস্ট করে নাও 🍳", url: "https://files.catbox.moe/660b76.mp4" },
  "08:00 AM": { text: "✨ সকাল ৮টা বাজে ✯ অলসতা ছেড়ে কাজে লেগে পড়ো 💪", url: "https://files.catbox.moe/n7ky6n.mp4" },
  "09:00 AM": { text: "🕘 সকাল ৯টা বাজে ✰ স্কুলে যাওয়ার সময় হয়ে গেছে 🫰🤨", url: "https://files.catbox.moe/tbmhwu.mp4" },
  "10:00 AM": { text: "☀️ সকাল ১০টা বাজে ❂ কেমন কাটছে সবার সকাল? পানি খেয়েছো? 💧", url: "https://tmpfiles.org/dl/wNA6arcS0ZuP/catbox_1795555809688.mp4" },
  "11:00 AM": { text: "😌 সকাল ১১টা বাজে ❃ কাজের ফাঁকে একটু জিরিয়ে নাও ✨", url: "https://tmpfiles.org/dl/wCAlaLcI0Jv5/catbox_1795555803285.mp4" },
  "12:00 PM": { text: "❤️ দুপুর ১২টা বাজে ❋ কার ক্রাশের মেসেজ আসার কথা এই সময়ে? 🥰", url: "https://files.catbox.moe/xmrihd.mp4" },
  "01:00 PM": { text: "🤲 দুপুর ১টা বাজে ✺ জোহরের নামাজ পড়ে নাও 🕌", url: "https://files.catbox.moe/f16gyx.mp4" },
  "02:00 PM": { text: "🍛 দুপুর ২টা বাজে ✹ পেটপুরে খাবার খেয়ে কার কার ঘুম পাচ্ছে? 😴", url: "https://files.catbox.moe/z5m6e5.mp4" },
  "03:00 PM": { text: "☀️ বিকেল ৩টা বাজে ✸ এক কাপ চা খেয়ে আবার কাজে ফোকাস করো ☕", url: "https://files.catbox.moe/kf5lwd.mp4" },
  "04:00 PM": { text: "🥀 বিকেল ৪টা বাজে ✷ আসরের নামাজ আদায় করে নাও 🤲", url: "https://files.catbox.moe/3zoeba.mp4" },
  "05:00 PM": { text: "🌆 বিকেল ৫টা বাজে ✶ বিকেলের মিষ্টি হাওয়া উপভোগ করো 🎶", url: "https://tmpfiles.org/dl/wLAdawcfoZS7/catbox_1795555680458.mp4" },
  "06:00 PM": { text: "🌇 সন্ধ্যা ৬টা বাজে ❁ ব্যস্ততা শেষে একটু আড্ডা দাও সবার সাথে 😄", url: "https://files.catbox.moe/1v6bt6.mp4" },
  "07:00 PM": { text: "🌃 সন্ধ্যা ৭টা বাজে ❀ মাগরিব শেষ, এবার পড়াশোনা বা কাজ করো ❤️", url: "https://files.catbox.moe/54a6z6.mp4" },
  "08:00 PM": { text: "🧖 রাত ৮টা বাজে ✿ আজকের বাকি কাজগুলো শেষ করে ফেলো 🎯", url: "https://files.catbox.moe/2pyaps.mp4" },
  "09:00 PM": { text: "🌙 রাত ৯টা বাজে ✾ রাতের খাবার খেয়ে নাও জলদি 😋", url: "https://files.catbox.moe/sz7tfg.mp4" },
  "10:00 PM": { text: "💤 রাত ১০টা বাজে ➤ এবার বিশ্রাম নিতে যাও 🌟", url: "https://files.catbox.moe/dhu2nu.mp4" },
  "11:00 PM": { text: "🌌 রাত ১১টা বাজে ◈ আজকের মতো দিন শেষ, শুভ রাত্রি! 🥰", url: "https://files.catbox.moe/or88xd.mp4" }
};

function readJson(file, fallback) {
  try {
    const value = fs.readJsonSync(file);
    return value && typeof value === "object" && !Array.isArray(value) ? value : fallback;
  } catch (_) {
    return fallback;
  }
}

function saveJson(file, value) {
  const temp = file + ".tmp";
  fs.writeJsonSync(temp, value, { spaces: 2 });
  fs.moveSync(temp, file, { overwrite: true });
}

function isGroup(chat) {
  return chat && (chat.type === "group" || chat.type === "supergroup");
}

function rememberGroup(chat, groups) {
  if (!isGroup(chat)) return false;
  const id = String(chat.id);
  const previous = groups[id] || {};
  const title = chat.title || previous.title || "Telegram Group";
  if (previous.id === chat.id && previous.title === title && previous.type === chat.type) {
    return false;
  }
  groups[id] = {
    id: chat.id,
    title,
    type: chat.type,
    updatedAt: Date.now()
  };
  return true;
}

function hourLabel(time) {
  return time.format("hh:00 A");
}

function hourKey(time) {
  return time.format("YYYY-MM-DD-HH");
}

function makeCaption(time, item) {
  return [
    "╭───────────────⭓",
    "│ ⏰ 𝗔𝗨𝗧𝗢 𝗧𝗜𝗠𝗘 𝗡𝗢𝗧𝗘",
    "├───────────────⭓",
    "│ 🕒 𝗧𝗜𝗠𝗘 : " + time.format("hh:00 A"),
    "│ 📅 𝗗𝗔𝗧𝗘 : " + time.format("DD-MM-YYYY"),
    "├───────────────⭓",
    "│ " + item.text,
    "├───────────────⭓",
    "│ 👑 𝆠" + AUTHOR_LOCK + " 👑",
    "╰───────────────⭓"
  ].join("\n");
}

module.exports = function (bot) {
  fs.ensureDirSync(DATA_DIR);
  fs.ensureDirSync(CACHE_DIR);

  let groups = readJson(GROUPS_FILE, {});
  let state = readJson(STATE_FILE, { lastSent: {}, deleteQueue: [] });
  if (!state.lastSent || typeof state.lastSent !== "object") state.lastSent = {};
  if (!Array.isArray(state.deleteQueue)) state.deleteQueue = [];

  const inProgress = new Set();
  let tickRunning = false;

  function persistGroups() {
    saveJson(GROUPS_FILE, groups);
  }

  function persistState() {
    saveJson(STATE_FILE, state);
  }

  // Automatically remember groups the bot is added to.
  bot.on("my_chat_member", (update) => {
    try {
      if (!update || !isGroup(update.chat) || !update.new_chat_member) return;
      const status = update.new_chat_member.status;
      if (status === "member" || status === "administrator" ||
          (status === "restricted" && update.new_chat_member.is_member)) {
        rememberGroup(update.chat, groups);
      } else if (status === "left" || status === "kicked" ||
                 (status === "restricted" && !update.new_chat_member.is_member)) {
        delete groups[String(update.chat.id)];
      } else {
        return;
      }
      persistGroups();
    } catch (error) {
      console.error("[AutoTimer Group Status Error]:", error.message);
    }
  });

  // Also discover groups from incoming messages (including groups known before deployment).
  bot.on("message", (msg) => {
    try {
      if (msg && rememberGroup(msg.chat, groups)) persistGroups();
    } catch (error) {
      console.error("[AutoTimer Group Discovery Error]:", error.message);
    }
  });

  async function processDeleteQueue() {
    const now = Date.now();
    const remaining = [];
    for (const item of state.deleteQueue) {
      if (!item || !item.chatId || !item.messageId) continue;
      if (Number(item.deleteAt) > now) {
        remaining.push(item);
        continue;
      }
      try {
        await bot.deleteMessage(item.chatId, item.messageId);
      } catch (error) {
        // Keep no retry for messages Telegram no longer allows the bot to delete.
        console.error("[AutoTimer Delete Error]:", error.message);
      }
    }
    if (remaining.length !== state.deleteQueue.length) {
      state.deleteQueue = remaining;
      persistState();
    }
  }

  async function getVideoPath(item, key) {
    const safeKey = key.replace(/[^0-9-]/g, "_");
    const filePath = path.join(CACHE_DIR, "autotime_" + safeKey + ".mp4");
    try {
      if (fs.existsSync(filePath) && fs.statSync(filePath).size > 0) return filePath;
    } catch (_) {}

    const response = await axios.get(item.url, {
      responseType: "arraybuffer",
      timeout: 60000,
      maxContentLength: 50 * 1024 * 1024,
      maxBodyLength: 50 * 1024 * 1024,
      headers: { "User-Agent": "Mozilla/5.0 TelegramAutoTimer/1.0" }
    });
    const buffer = Buffer.from(response.data);
    if (!buffer.length) throw new Error("Downloaded video is empty");
    fs.writeFileSync(filePath, buffer);
    return filePath;
  }

  async function sendToGroup(chatId, item, time, key, videoPath) {
    if (state.lastSent[String(chatId)] === key || inProgress.has(String(chatId))) return;
    inProgress.add(String(chatId));
    try {
      const sent = await bot.sendVideo(chatId, fs.createReadStream(videoPath), {
        caption: makeCaption(time, item),
        supports_streaming: true
      });
      state.lastSent[String(chatId)] = key;
      if (sent && sent.message_id) {
        state.deleteQueue.push({
          chatId,
          messageId: sent.message_id,
          deleteAt: Date.now() + DELETE_AFTER_MS
        });
      }
      persistState();
      console.log("[AutoTimer] Sent " + key + " to " + chatId);
    } catch (error) {
      console.error("[AutoTimer Send Error] Group " + chatId + ":", error.message);
    } finally {
      inProgress.delete(String(chatId));
    }
  }

  async function tick() {
    if (tickRunning) return;
    tickRunning = true;
    try {
      await processDeleteQueue();

      const now = moment().tz(TIMEZONE);
      // Retry transient delivery/download failures during the first five minutes of the hour.
      if (Number(now.format("mm")) > 5) return;

      const label = hourLabel(now);
      const item = timerData[label];
      if (!item) return;

      const key = hourKey(now);
      const targets = Object.keys(groups);
      if (!targets.length) return;

      const pending = targets.filter(id =>
        state.lastSent[String(id)] !== key && !inProgress.has(String(id))
      );
      if (!pending.length) return;

      const videoPath = await getVideoPath(item, key);
      for (let index = 0; index < pending.length; index++) {
        await sendToGroup(pending[index], item, now, key, videoPath);
        if (index < pending.length - 1) {
          await new Promise(resolve => setTimeout(resolve, 3000));
        }
      }
    } catch (error) {
      console.error("[AutoTimer Tick Error]:", error.message);
    } finally {
      tickRunning = false;
    }
  }

  // Run immediately on startup, then check every 30 seconds.
  tick().catch(error => console.error("[AutoTimer Startup Error]:", error.message));
  const interval = setInterval(() => {
    tick().catch(error => console.error("[AutoTimer Interval Error]:", error.message));
  }, 30000);
  if (typeof interval.unref === "function") interval.unref();

  console.log("[AutoTimer] Always-on hourly Telegram timer loaded (Asia/Dhaka).");
};
