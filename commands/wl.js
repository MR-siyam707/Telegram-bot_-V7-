const fs = require("fs");
const path = require("path");
const moment = require("moment-timezone");
const config = require("../config");
const userStore = require("../utils/userStore");

const AUTHOR = "𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍";
const SETTINGS_FILE = path.join(__dirname, "..", "data", "whitelist.json");

function protectedIds() {
  return [...new Set([
    String(config.ownerID),
    ...(config.adminIDs || []).map(String)
  ].filter(Boolean))];
}

function readSettings() {
  try {
    const saved = JSON.parse(fs.readFileSync(SETTINGS_FILE, "utf8"));
    const ids = Array.isArray(saved.whiteListIds) ? saved.whiteListIds.map(String) : [];
    return {
      enable: saved.enable === true,
      whiteListIds: [...new Set([...ids, ...protectedIds()])]
    };
  } catch {
    const initial = config.whitelistMode || {};
    return {
      enable: initial.enable === true,
      whiteListIds: [...new Set([
        ...(initial.whiteListIds || []).map(String),
        ...protectedIds()
      ])]
    };
  }
}

function writeSettings(settings) {
  fs.mkdirSync(path.dirname(SETTINGS_FILE), { recursive: true });
  const normalized = {
    enable: settings.enable === true,
    whiteListIds: [...new Set([
      ...(settings.whiteListIds || []).map(String),
      ...protectedIds()
    ])]
  };
  const temp = SETTINGS_FILE + ".tmp";
  fs.writeFileSync(temp, JSON.stringify(normalized, null, 2), "utf8");
  fs.renameSync(temp, SETTINGS_FILE);
  return normalized;
}

function resolveTargets(msg, args) {
  const ids = [];
  const replyUser = msg.reply_to_message && msg.reply_to_message.from;
  if (replyUser && !replyUser.is_bot) ids.push(String(replyUser.id));

  for (const entity of [...(msg.entities || []), ...(msg.reply_to_message?.entities || [])]) {
    if (entity.type === "text_mention" && entity.user && !entity.user.is_bot) {
      ids.push(String(entity.user.id));
    }
  }

  const cached = userStore.getAll();
  for (const arg of args) {
    const value = String(arg).trim();
    if (/^\d+$/.test(value)) {
      ids.push(value);
    } else if (value.startsWith("@")) {
      const username = value.slice(1).toLowerCase();
      const match = cached.find(user => String(user.username || "").toLowerCase() === username);
      if (match) ids.push(String(match.userID));
    }
  }
  return [...new Set(ids)];
}

function displayUser(id) {
  const user = userStore.get(id);
  const name = user?.name || user?.username || "Unknown user";
  return "• " + name + " (" + id + ")";
}

module.exports = {
  name: "wl",
  aliases: ["whitelist"],
  version: "3.0",
  author: AUTHOR,
  role: 2,
  countDown: 5,
  category: "owner",
  description: "Manage Telegram whitelist and strict silent access mode",

  execute: async function (bot, msg, args = []) {
    if (module.exports.author !== AUTHOR) {
      return bot.sendMessage(msg.chat.id, "⛔ AUTHOR LOCK: command is disabled.");
    }

    const chatId = msg.chat.id;
    const action = String(args[0] || "").toLowerCase();
    const settings = readSettings();

    if (["add", "-a"].includes(action)) {
      const ids = resolveTargets(msg, args.slice(1));
      if (!ids.length) {
        return bot.sendMessage(chatId,
          "ব্যবহার: /wl add <Telegram UID> অথবা ইউজারের মেসেজে Reply দিয়ে /wl add");
      }
      const added = [];
      for (const id of ids) {
        if (!settings.whiteListIds.includes(id)) {
          settings.whiteListIds.push(id);
          added.push(id);
        }
      }
      writeSettings(settings);
      return bot.sendMessage(chatId,
        added.length
          ? "👑 𝐖𝐇𝐈𝐓𝐄𝐋𝐈𝐒𝐓 𝐀𝐃𝐃𝐄𝐃\n━━━━━━━━━━━━━━━\n" + added.map(displayUser).join("\n")
          : "এই UID-গুলো আগে থেকেই WhiteList-এ আছে।");
    }

    if (["remove", "-r", "del"].includes(action)) {
      const ids = resolveTargets(msg, args.slice(1));
      if (!ids.length) {
        return bot.sendMessage(chatId,
          "ব্যবহার: /wl remove <Telegram UID> অথবা ইউজারের মেসেজে Reply দিয়ে /wl remove");
      }
      const protectedSet = new Set(protectedIds());
      const removed = [];
      const protectedSkipped = [];
      for (const id of ids) {
        if (protectedSet.has(id)) {
          protectedSkipped.push(id);
        } else if (settings.whiteListIds.includes(id)) {
          settings.whiteListIds = settings.whiteListIds.filter(item => item !== id);
          removed.push(id);
        }
      }
      writeSettings(settings);
      let response = "👑 𝐖𝐇𝐈𝐓𝐄𝐋𝐈𝐒𝐓 𝐔𝐏𝐃𝐀𝐓𝐄\n━━━━━━━━━━━━━━━";
      if (removed.length) response += "\n✅ Removed:\n" + removed.map(displayUser).join("\n");
      if (protectedSkipped.length) response += "\n🔒 Owner/Admin UID সুরক্ষিত:\n" + protectedSkipped.map(displayUser).join("\n");
      if (!removed.length && !protectedSkipped.length) response += "\nকোনো UID WhiteList-এ পাওয়া যায়নি।";
      return bot.sendMessage(chatId, response);
    }

    if (["list", "-l"].includes(action)) {
      return bot.sendMessage(chatId,
        "👑 𝐖𝐇𝐈𝐓𝐄𝐋𝐈𝐒𝐓 𝐔𝐒𝐄𝐑𝐒\n━━━━━━━━━━━━━━━\n" +
        (settings.whiteListIds.length ? settings.whiteListIds.map(displayUser).join("\n") : "কোনো UID নেই।") +
        "\n━━━━━━━━━━━━━━━\nMode: " + (settings.enable ? "ON" : "OFF"));
    }

    if (action === "on" || action === "off") {
      settings.enable = action === "on";
      writeSettings(settings);
      const date = moment().tz("Asia/Dhaka").format("DD MMMM YYYY");
      const time = moment().tz("Asia/Dhaka").format("hh:mm A");
      return bot.sendMessage(chatId,
        "👑  𝆠፝𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍  👑\n\n" +
        (settings.enable ? "𝆠፝𝐖𝐇𝐈𝐓𝐄 𝐋𝐈𝐒𝐓 𝐌𝐎𝐃𝐄 𝐄𝐍𝐀𝐁𝐋𝐄𝐃" : "𝆠፝𝐖𝐇𝐈𝐓𝐄 𝐋𝐈𝐒𝐓 𝐌𝐎𝐃𝐄 𝐃𝐈𝐒𝐀𝐁𝐋𝐄𝐃") +
        "\n\n" + (settings.enable
          ? "🔐 শুধু WhiteList-এ থাকা UID বট ব্যবহার করতে পারবে।\nঅন্যদের কোনো Message/Auto feature/Command response দেওয়া হবে না।"
          : "🌐 এখন সবাই বট ব্যবহার করতে পারবে।") +
        "\n\n📅 𝐃𝐚𝐭𝐞 : " + date +
        "\n⏰ 𝐓𝐢𝐦𝐞 : " + time +
        "\n\n👑  𝐍𝐈𝐉𝐇𝐔𝐌 𝐂𝐇𝐀𝐓 𝐁𝐎𝐓  👑");
    }

    if (action === "status") {
      return bot.sendMessage(chatId,
        "🔐 WhiteList Mode: " + (settings.enable ? "ON" : "OFF") +
        "\n👥 Whitelisted UIDs: " + settings.whiteListIds.length);
    }

    return bot.sendMessage(chatId,
      "ব্যবহার:\n/wl add <UID>\n/wl remove <UID>\n/wl list\n/wl on\n/wl off\n/wl status");
  }
};
