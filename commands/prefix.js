const fs = require("fs-extra");
const path = require("path");
const axios = require("axios");
const moment = require("moment-timezone");
const config = require("../config");

const DATA_DIR = path.join(__dirname, "..", "data");
const GROUP_PREFIX_FILE = path.join(DATA_DIR, "group-prefixes.json");
const GLOBAL_PREFIX_FILE = path.join(DATA_DIR, "global-prefix.json");

const mediaList = [
  "https://tmpfiles.org/dl/wdwFibqdw8im/catbox_1785488054781.gif",
  "https://tmpfiles.org/dl/wCwXisPFpvOc/catbox_1785488006710.gif"
];

function readJson(file, fallback) {
  try {
    fs.ensureDirSync(DATA_DIR);
    if (!fs.existsSync(file)) return fallback;
    return fs.readJsonSync(file);
  } catch (_) {
    return fallback;
  }
}

function writeJson(file, value) {
  fs.ensureDirSync(DATA_DIR);
  fs.writeJsonSync(file, value, { spaces: 2 });
}

function getSystemPrefix() {
  const saved = readJson(GLOBAL_PREFIX_FILE, {});
  return saved.prefix !== undefined ? saved.prefix : (config.prefix || "/");
}

function getGroupPrefix(chatId) {
  const groups = readJson(GROUP_PREFIX_FILE, {});
  return groups[String(chatId)] || getSystemPrefix();
}

function bold(text) {
  const map = {
    A:"𝐀",B:"𝐁",C:"𝐂",D:"𝐃",E:"𝐄",F:"𝐅",G:"𝐆",H:"𝐇",I:"𝐈",J:"𝐉",K:"𝐊",L:"𝐋",M:"𝐌",N:"𝐍",O:"𝐎",P:"𝐏",Q:"𝐐",R:"𝐑",S:"𝐒",T:"𝐓",U:"𝐔",V:"𝐕",W:"𝐖",X:"𝐗",Y:"𝐘",Z:"𝐙",
    a:"𝐚",b:"𝐛",c:"𝐜",d:"𝐝",e:"𝐞",f:"𝐟",g:"𝐠",h:"𝐡",i:"𝐢",j:"𝐣",k:"𝐤",l:"𝐥",m:"𝐦",n:"𝐧",o:"𝐨",p:"𝐩",q:"𝐪",r:"𝐫",s:"𝐬",t:"𝐭",u:"𝐮",v:"𝐯",w:"𝐰",x:"𝐱",y:"𝐲",z:"𝐳",
    0:"𝟎",1:"𝟏",2:"𝟐",3:"𝟑",4:"𝟒",5:"𝟓",6:"𝟔",7:"𝟕",8:"𝟖",9:"𝟗"
  };
  return String(text ?? "").split("").map(ch => map[ch] || ch).join("");
}

async function sendPrefixInfo(bot, msg) {
  const chatId = msg.chat.id;
  const systemPrefix = getSystemPrefix();
  const groupPrefix = getGroupPrefix(chatId);
  const time = moment().tz("Asia/Dhaka").format("hh:mm A");
  const date = moment().tz("Asia/Dhaka").format("DD MMM YYYY");
  const owner = "𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍";
  const totalCommands = bot.commands ? bot.commands.size : 0;
  const groupName = msg.chat.title || "Private Chat";

  const design1 = `» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑
───────────────
⚙️ 𝐏𝐑𝐄𝐅𝐈𝐗
╰─➤ ${bold(systemPrefix)}
💬 𝐆𝐑𝐎𝐔𝐏
╰─➤ ${bold(groupPrefix)}
» 🏷️ 𝐍𝐀𝐌𝐄 › ${groupName}
» 🕐 𝐓𝐈𝐌𝐄  › ${bold(time)}
» 📆 𝐃𝐀𝐓𝐄  › ${bold(date)}
» 👑 𝐎𝐖𝐍𝐄𝐑 ›
» ⚛️ ${owner}
» ⚡ 𝐂𝐌𝐃𝐒  › ${bold(totalCommands)}
» ⚛️ 𝐕𝐄𝐑   › 𝐕𝟐 • 𝐕𝟑 • 𝐕𝟓
» ✅ 𝐒𝐓𝐀𝐓𝐔𝐒 › 𝐀𝐂𝐓𝐈𝐕𝐄
───────────────
╭─ 🔗 𝐆𝐈𝐓𝐇𝐔𝐁 ─╮
╰➤ [ https://github.com/MR-siyam707/Telegram-bot_-V7- ]
───────────────
🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`;

  const design2 = `❖ ─ [ 𝐒𝐘𝐒𝐓𝐄𝐌 𝐈𝐍𝐅𝐎 ] ─ ❖

⚡ 𝐏𝐑𝐄𝐅𝐈𝐗 : ➜ [ ${bold(systemPrefix)} ]
💬 𝐆𝐑𝐎𝐔𝐏 : ── ❖ ${bold(groupPrefix)} ❖──
🏷️ 𝐍𝐀𝐌𝐄 : ${groupName}
⏰ 𝐓𝐈𝐌𝐄 : ${bold(time)}
📅 𝐃𝐀𝐓𝐄 : ${bold(date)}
👑 𝐎𝐖𝐍𝐄𝐑 :
⚛️ ${owner}
📊 𝐓𝐎𝐓𝐀𝐋 𝐂𝐎𝐌𝐌𝐀𝐍𝐃𝐒 : ${bold(totalCommands)}
⚛️ 𝐕𝐄𝐑𝐒𝐈𝐎𝐍 : 𝐕𝟐 • 𝐕𝟑 • 𝐕𝟓
✅ 𝐒𝐓𝐀𝐓𝐔𝐒 : 𝐀𝐂𝐓𝐈𝐕𝐄
───────────────
╭─ 🔗 𝐆𝐈𝐓𝐇𝐔𝐁 ─╮
╰➤ [ https://github.com/MR-siyam707/Telegram-bot_-V7- ]
───────────────
⚛️ 𝐍𝐈𝐉𝐇𝐔𝐌 𝐂𝐇𝗔𝗧𝗕𝗢𝗧`;

  const designs = [design1, design2];
  const text = designs[Math.floor(Math.random() * designs.length)];
  const mediaPath = path.join(__dirname, "..", "cache", `prefix_${chatId}_${Date.now()}.gif`);

  try {
    fs.ensureDirSync(path.dirname(mediaPath));
    let lastMediaError = null;

    // Try both original GIFs in sequence. If one host/link fails, the other is still attempted.
    for (const mediaUrl of mediaList) {
      try {
        if (fs.existsSync(mediaPath)) fs.unlinkSync(mediaPath);
        const response = await axios.get(mediaUrl, {
          responseType: "arraybuffer",
          timeout: 20000,
          maxRedirects: 5,
          headers: { "User-Agent": "Mozilla/5.0", "Accept": "image/gif,*/*" }
        });
        const gifBuffer = Buffer.from(response.data);
        const signature = gifBuffer.subarray(0, 6).toString("ascii");
        if (signature !== "GIF87a" && signature !== "GIF89a") {
          throw new Error("The media host did not return a GIF file.");
        }
        await fs.writeFile(mediaPath, gifBuffer);
        return await bot.sendAnimation(chatId, mediaPath, {
          caption: text,
          reply_to_message_id: msg.message_id,
          disable_web_page_preview: true
        });
      } catch (error) {
        lastMediaError = error;
        try { if (fs.existsSync(mediaPath)) fs.unlinkSync(mediaPath); } catch (_) {}
      }
    }

    console.error("[PREFIX GIF ERROR]:", lastMediaError && lastMediaError.message);
    return bot.sendMessage(chatId, text, {
      reply_to_message_id: msg.message_id,
      disable_web_page_preview: true
    });
  } finally {
    if (fs.existsSync(mediaPath)) {
      try { fs.unlinkSync(mediaPath); } catch (_) {}
    }
  }
}

async function isGroupAdmin(bot, chatId, userId) {
  try {
    const member = await bot.getChatMember(chatId, userId);
    return member.status === "creator" || member.status === "administrator";
  } catch (_) {
    return false;
  }
}

const pendingChanges = new Map();

module.exports = {
  name: "prefix",
  version: "3.5",
  author: "𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍",
  role: 0,
  shortDescription: "Change & show bot prefix",
  longDescription: "Change and show system or group prefix with confirmation buttons",
  category: "config",
  guide: "/prefix | /prefix <new_prefix> | /prefix reset | /prefix <new_prefix> -g",

  execute: async (bot, msg, args) => {
    const chatId = msg.chat.id;
    const userId = msg.from ? msg.from.id : 0;

    if (!args || args.length === 0) return sendPrefixInfo(bot, msg);

    const isGlobal = args[1] === "-g";
    const newPrefix = args[0];

    if (newPrefix === "reset") {
      if (isGlobal) {
        if (String(userId) !== String(config.ownerID)) {
          return bot.sendMessage(chatId, "⛔ 𝐎𝐧𝐥𝐲 𝐁𝐎𝐓 𝐎𝐖𝐍𝐄𝐑 𝐂𝐀𝐍 𝐑𝐄𝐒𝐄𝐓 𝐆𝐋𝐎𝐁𝐀𝐋 𝐏𝐑𝐄𝐅𝐈𝐗.", { reply_to_message_id: msg.message_id });
        }
        writeJson(GLOBAL_PREFIX_FILE, { prefix: "/" });
        delete config.prefix;
      } else {
        if ((msg.chat.type === "group" || msg.chat.type === "supergroup") && !await isGroupAdmin(bot, chatId, userId)) {
          return bot.sendMessage(chatId, "⛔ শুধু গ্রুপ অ্যাডমিন Prefix Reset করতে পারবেন।", { reply_to_message_id: msg.message_id });
        }
        const groups = readJson(GROUP_PREFIX_FILE, {});
        delete groups[String(chatId)];
        writeJson(GROUP_PREFIX_FILE, groups);
      }
      return bot.sendMessage(chatId, `✅ 𝐏𝐑𝐄𝐅𝐈𝐗 𝐑𝐄𝐒𝐄𝐓!\n🔰 𝐍𝐄𝐖: ${isGlobal ? "/" : getSystemPrefix()}`, { reply_to_message_id: msg.message_id });
    }

    if (!newPrefix || newPrefix.length > 8 || /\\s/.test(newPrefix) || newPrefix.startsWith("/")) {
      return bot.sendMessage(chatId, "❌ Prefix ১-৮ অক্ষরের হতে হবে, স্পেস বা / ব্যবহার করা যাবে না।", { reply_to_message_id: msg.message_id });
    }

    if (isGlobal) {
      if (String(userId) !== String(config.ownerID)) {
        return bot.sendMessage(chatId, "⛔ 𝐎𝐧𝐥𝐲 𝐁𝐎𝐓 𝐎𝐖𝐍𝐄𝐑 𝐂𝐀𝐍 𝐂𝐇𝐀𝐍𝐆𝐄 𝐆𝐋𝐎𝐁𝐀𝐋 𝐏𝐑𝐄𝐅𝐈𝐗.", { reply_to_message_id: msg.message_id });
      }
    } else if ((msg.chat.type === "group" || msg.chat.type === "supergroup") && !await isGroupAdmin(bot, chatId, userId)) {
      return bot.sendMessage(chatId, "⛔ শুধু গ্রুপ অ্যাডমিন Prefix পরিবর্তন করতে পারবেন।", { reply_to_message_id: msg.message_id });
    }

    const token = `pref_${Date.now().toString(36)}`;
    pendingChanges.set(token, { newPrefix, isGlobal, chatId, userId });
    const confirmText = isGlobal
      ? "⚠️ 𝐆𝐋𝐎𝐁𝐀𝐋 𝐏𝐑𝐄𝐅𝐈𝐗 𝐂𝐇𝐀𝐍𝐆𝐄?\n👉 𝐂𝐋𝐈𝐂𝐊 𝐓𝐎 𝐂𝐎𝐍𝐅𝐈𝐑𝐌"
      : "⚠️ 𝐆𝐑𝐎𝐔𝐏 𝐏𝐑𝐄𝐅𝐈𝐗 𝐂𝐇𝐀𝐍𝐆𝐄?\n👉 𝐂𝐋𝐈𝐂𝐊 𝐓𝐎 𝐂𝐎𝐍𝐅𝐈𝐑𝐌";

    return bot.sendMessage(chatId, confirmText, {
      reply_to_message_id: msg.message_id,
      reply_markup: {
        inline_keyboard: [[
          { text: "✅ 𝐂𝐎𝐍𝐅𝐈𝐑𝐌", callback_data: `${token}_yes` },
          { text: "❌ 𝐂𝐀𝐍𝐂𝐄𝐋", callback_data: `${token}_no` }
        ]]
      }
    });
  },

  onChat: async function ({ bot, msg }) {
    if (!msg || !msg.text || msg.text.trim().toLowerCase() !== "prefix") return;
    return sendPrefixInfo(bot, msg);
  },

  onCallbackQuery: async function (bot, query) {
    const data = query.data || "";
    const match = data.match(/^(pref_[a-z0-9]+)_(yes|no)$/);
    if (!match) return;

    const pending = pendingChanges.get(match[1]);
    if (!pending) {
      return bot.answerCallbackQuery(query.id, { text: "এই confirmation আর কার্যকর নেই।", show_alert: true });
    }
    if (!query.from || String(query.from.id) !== String(pending.userId)) {
      return bot.answerCallbackQuery(query.id, { text: "এই বাটনটি যিনি Prefix দিয়েছেন শুধু তিনিই ব্যবহার করতে পারবেন।", show_alert: true });
    }

    pendingChanges.delete(match[1]);
    const qMsg = query.message;
    if (match[2] === "no") {
      await bot.answerCallbackQuery(query.id, { text: "Cancelled!" });
      return bot.editMessageText("❌ Prefix change cancelled.", {
        chat_id: qMsg.chat.id,
        message_id: qMsg.message_id
      });
    }

    if (pending.isGlobal) {
      writeJson(GLOBAL_PREFIX_FILE, { prefix: pending.newPrefix });
      config.prefix = pending.newPrefix;
    } else {
      const groups = readJson(GROUP_PREFIX_FILE, {});
      groups[String(pending.chatId)] = pending.newPrefix;
      writeJson(GROUP_PREFIX_FILE, groups);
    }

    await bot.answerCallbackQuery(query.id, { text: "Prefix Changed!" });
    return bot.editMessageText(
      `✅ ${pending.isGlobal ? "𝐆𝐋𝐎𝐁𝐀𝐋" : "𝐆𝐑𝐎𝐔𝐏"} 𝐏𝐑𝐄𝐅𝐈𝐗 𝐂𝐇𝐀𝐍𝐆𝐄𝐃!\n🆕 ${pending.newPrefix}`,
      { chat_id: qMsg.chat.id, message_id: qMsg.message_id }
    );
  }
};
