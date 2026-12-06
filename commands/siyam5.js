const fs = require("fs");
const path = require("path");
const config = require("../config");

const cacheDir = path.join(__dirname, "../cache");
const dataPath = path.join(cacheDir, "son.json");

if (!fs.existsSync(cacheDir)) fs.mkdirSync(cacheDir, { recursive: true });
if (!fs.existsSync(dataPath)) fs.writeFileSync(dataPath, JSON.stringify({}, null, 2));

const AUTHOR = "♦ Siyam_YT ♦";

module.exports.config = {
  name: "siyam5",
  version: "3.0",
  author: "♦ Siyam_YT ♦",
  category: "automation",
  role: 0
};

function checkAuthor() {
  if (module.exports.config.author !== AUTHOR) {
    throw new Error("❌ Author changed! Command locked.");
  }
}

function readData() {
  try {
    return JSON.parse(fs.readFileSync(dataPath, "utf8"));
  } catch (error) {
    return {};
  }
}

function writeData(data) {
  fs.writeFileSync(dataPath, JSON.stringify(data, null, 2));
}

function isBoss(userId) {
  const id = String(userId);
  const admins = [
    config.ownerID,
    ...(Array.isArray(config.adminIDs) ? config.adminIDs : [])
  ].filter(value => value !== undefined && value !== null).map(String);

  return admins.includes(id);
}

function getMentionedUser(msg) {
  const entities = [
    ...(Array.isArray(msg.entities) ? msg.entities : []),
    ...(Array.isArray(msg.caption_entities) ? msg.caption_entities : [])
  ];

  const entity = entities.find(item => item.type === "text_mention" && item.user);
  if (entity) return entity.user;

  if (msg.reply_to_message && msg.reply_to_message.from) {
    return msg.reply_to_message.from;
  }

  return null;
}

// ===================== ON START =====================
module.exports.onStart = async function ({ bot, msg, args }) {
  checkAuthor();

  if (!msg.from || !isBoss(msg.from.id)) {
    return bot.sendMessage(
      msg.chat.id,
      "❌ Only my boss 👑𝆠፝𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑can use this command!",
      { reply_to_message_id: msg.message_id }
    );
  }

  const data = readData();
  const chatKey = String(msg.chat.id);
  const action = (args[0] || "").toLowerCase();

  if (action === "off") {
    delete data[chatKey];
    writeData(data);

    return bot.sendMessage(
      msg.chat.id,
      "✅ ওকে 𝆠፝𝐒𝐈𝐘𝐀𝐌-বস, ওর আদর বন্ধ করা হয়েছে!",
      { reply_to_message_id: msg.message_id }
    );
  }

  if (action === "on") {
    const target = getMentionedUser(msg);

    if (!target) {
      return bot.sendMessage(
        msg.chat.id,
        "❌ বস, একজনকে মেনশন করুন অথবা তার মেসেজে রিপ্লাই দিয়ে /siyam5 on লিখুন!",
        { reply_to_message_id: msg.message_id }
      );
    }

    const name = [target.first_name, target.last_name].filter(Boolean).join(" ") || target.username || String(target.id);

    data[chatKey] = {
      uid: String(target.id),
      name,
      index: 0
    };

    writeData(data);

    const message = `✅ ওকে সিয়াম বস 𓆩»${name}«𓆪
এই ভাই SMS করলেই আদর ফ্রী 😊`;

    return bot.sendMessage(msg.chat.id, message, {
      reply_to_message_id: msg.message_id
    });
  }

  return bot.sendMessage(
    msg.chat.id,
    "Usage:\n/siyam5 on (reply to a user or use a Telegram user mention)\n/siyam5 off",
    { reply_to_message_id: msg.message_id }
  );
};


// ===================== ON CHAT =====================
module.exports.onChat = async function ({ bot, msg }) {
  checkAuthor();

  if (!msg || !msg.chat || !msg.from) return;

  const data = readData();
  const chatKey = String(msg.chat.id);
  const target = data[chatKey];

  if (!target || String(msg.from.id) !== String(target.uid)) return;

  const text = String(msg.text || msg.caption || "").toLowerCase().trim();
  if (!text || text.startsWith("/siyam5") || text.startsWith("siyam5 ")) return;

  const messages = [
    "😊 আরে বাহ! আমাদের স্পেশাল মানুষ হাজির—একটু হাসি তো দাও!",
    "🌸 এই যে VIP মানুষ, তোমার জন্য এক বালতি শুভেচ্ছা আর এক কাপ চা!",
    "💖 মেসেজ পেয়েছি! তোমার দিনটা আনন্দে ভরে উঠুক, হাসিখুশি থেকো!"
  ];

  const index = Number.isInteger(target.index) ? target.index : 0;
  const reply = messages[index % messages.length];

  target.index = (index + 1) % messages.length;
  data[chatKey] = target;
  writeData(data);

  return bot.sendMessage(msg.chat.id, reply, {
    reply_to_message_id: msg.message_id
  });
};
