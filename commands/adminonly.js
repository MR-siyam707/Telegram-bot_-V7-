const fs = require("fs");
const path = require("path");

const AUTHOR = "𝆠፝𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍";
const SETTINGS_FILE = path.join(__dirname, "..", "data", "admin-only.json");

function readSettings() {
  try {
    const saved = JSON.parse(fs.readFileSync(SETTINGS_FILE, "utf8"));
    return {
      enabled: saved.enabled === true,
      notify: saved.notify !== false
    };
  } catch {
    return { enabled: false, notify: true };
  }
}

function writeSettings(settings) {
  fs.mkdirSync(path.dirname(SETTINGS_FILE), { recursive: true });
  const tempFile = SETTINGS_FILE + ".tmp";
  fs.writeFileSync(tempFile, JSON.stringify(settings, null, 2), "utf8");
  fs.renameSync(tempFile, SETTINGS_FILE);
}

module.exports = {
  config: {
    name: "adminonly",
    aliases: ["adonly", "onlyad", "onlyadmin", "vip"],
    version: "3.3",
    author: AUTHOR,
    role: 2,
    countDown: 5,
    description: { en: "Toggle admin-only mode and blocked-user notifications" },
    category: "owner",
    guide: {
      en: "{pn} on | off | status\n{pn} noti on | off"
    }
  },

  execute: async function (bot, msg, args = []) {
    if (module.exports.config.author !== AUTHOR) {
      return bot.sendMessage(msg.chat.id, "⛔ FILE LOCKED: Author change detected.", {
        reply_to_message_id: msg.message_id
      });
    }

    const settings = readSettings();
    const action = String(args[0] || "").toLowerCase();
    const option = String(args[1] || "").toLowerCase();

    if (action === "noti") {
      if (option === "on") settings.notify = true;
      else if (option === "off") settings.notify = false;
      else {
        return bot.sendMessage(msg.chat.id,
          "ব্যবহার: /adminonly noti on অথবা /adminonly noti off",
          { reply_to_message_id: msg.message_id });
      }

      writeSettings(settings);
      return bot.sendMessage(msg.chat.id, settings.notify
        ? "🔔 Admin Only চালু থাকলে Non-Admin-রা সতর্কবার্তা দেখতে পাবে।"
        : "🔕 Admin Only চালু থাকলে Non-Admin-দের কমান্ড নীরবে ব্লক করা হবে।",
        { reply_to_message_id: msg.message_id });
    }

    if (action === "on") settings.enabled = true;
    else if (action === "off") settings.enabled = false;
    else if (action !== "status") {
      return bot.sendMessage(msg.chat.id,
        "ব্যবহার:\n/adminonly on\n/adminonly off\n/adminonly status\n/adminonly noti on\n/adminonly noti off",
        { reply_to_message_id: msg.message_id });
    }

    writeSettings(settings);
    return bot.sendMessage(msg.chat.id,
      "👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍\n" +
      "━━━━━━━━━━━━━━━\n" +
      "🔐 Admin Only: " + (settings.enabled ? "ON" : "OFF") + "\n" +
      "🔔 Warning Notification: " + (settings.notify ? "ON" : "OFF") + "\n" +
      "━━━━━━━━━━━━━━━\n" +
      (settings.enabled
        ? "এখন Owner/Admin ছাড়া অন্য কেউ বটের কমান্ড ব্যবহার করতে পারবে না।"
        : "এখন বটের সাধারণ কমান্ড সবার জন্য চালু আছে।"),
      { reply_to_message_id: msg.message_id });
  }
};
