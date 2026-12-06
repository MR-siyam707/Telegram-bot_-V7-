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
    "\nখাংকির পোলা তোর মার ভোদা তে গাধার মাল ফালাবো! 😈",  
    "\nআমার সিয়াম বস তোর মা কে চুদে পল্টি মারবো! 😡",  
    "\nতোর মার গুদে ফুল ট্যাবলেট পুশ করবো! 🤡",  
    "\nতোর মার ভোদায় সিয়াম বস গাধার মতো মাল ফালিয়ে দিবে!🔥",  
    "\nসিয়াম বস তোর মাকে গাধার মতো চুদে বলবো এটা কার মাল? 😂",  
    "\nএই খানকির পোলা বেশ্যার পোলা তোর মাকে চুদে আমার বস momin সারা বেলা,🖕💯",  
    "\nবস সিয়াম বস তোর মার গুদে ইনপুট দিয়ে আউটপুট নেবো! 💀",  
    "\nআম পাতা জোড়া জোড়া তোর মাকে চূদে আমার বস সিয়াম উরাধুরা..!🖕💯",
    "\nতুই নাকি অনলাইনের কিং তোর মায়ের ভোদা মধ্যে বাজামু সাপের বিন বিনের তালে তালে চুদতে চুদতে নিয়া যামু খালে খালে নাই সাপ আমার বস সিয়াম তোর অবৈধ বাপ💦👅..",
    "\nরাম চুদলাম লখোন চুদলাম চুদলাম হনুমান তোর মায়েরে অনলাইনে চুইদা হইছি আমি বট গালিবাজ শুয়ারের বাচ্চা💦😈..",
    "\nআমি বট গালি জানি না গালি গেছি ভুইলা তোর মায়ের চুদমু ছায়া বেলাউুজ খুইলা তোর আাবল জাতের মায়ের চুদি খাংকির পোলা..",
    "\nখাংকির পোলা তোর hmm সাথে আড়ি তোর মায়েরে চুদতে চুদতে নিয়া যামু নানার বাড়ি,,সেখানে আছে ছাগল তোর মায়েরে চুদে রাস্তা রাম ছাগল,,ছাগলের আছে নাকি পশম,,তোর মায়ের ভোদার শয়তানের কসম বান্দির বাচ্ছা...",
    "\nচুইদ্দা তোর মার বোদা দিয়া বাইর করমু রক্ত রক্তের কালার যদি হয় লাল তোর মারে চুদবো মেন্টাল ক চিরকাল শুয়ারের বাচচা..",
    "\nআমি বট! 👉করলাম শুরু তোর মার পুটকিতে ডুকামু ২টা গরু গরু নাকি ডাকে হাম্বা তোর মার ভোদায় ডুকামু ২টা ইলেক্ট্রিকের খাম্বা🙏🫦!",
    "\nকিরে ফকিন্নি মাগীর পোলা 🐸। মুরগী তোর মায়ের চুদতে চুদতে নিয়া যামু তুর্কী তুর্কীকে আছে নাকি কী মামু তোর বোনের কচি🫦💋👅💦!!",
    "\nজারজ মাগির পোলা তর কচি বোনের ভুদায় উম্মম্মম্মম্মা 🫦 😋। ওয়াক থু তর বোনের ভুদায় গন্ধ কাইল্লা মাগির পুত 🤬🤬",
    "\nএই মুরগি খাংকির পোলা সিয়াম বস তর আম্মুর বাতার লাগে বাস্ট্রাডের বাচ্ছা গালি বাজ হয়ে গেসিস..!!",
    "\nখাংকির পোলা তুই সিয়াম  বস কে গালি দেস তুই তো রাস্তার পতিতার পুত ছোডো ভাই তর আম্মু রে টুস করে চুদে দিয়ে দূর দিভো 🐒🙈?",
    "\nকিরে বস্তির পোলা তর আম্মু রে তর দুলাভাই এর কান্দে ফেলে আর তর কচি বোন রে তর বাপের কান্দে রেখে চুদি উফফফ!!",
    "\n‎জং ধরা লোহা দিয়া পাকিস্তানের মানচিত্র বানাই্য়া তোদের পিছন দিয়া ঢুকামু।🤬",
    "\n‎বান্দির পোলা তর কচি বোনের ভুদা ফাক কর থুতু দিয়ে ভুদায় দন ডুকামু 🤟",
    "\n‎বাতিজা শুন তর আম্মু রে চুদলে রাগ করবি না তো আচ্ছা জা রাগ করিস না তর আম্মুর কালা ভুদায় আর চুদলাম না তো বোন এর জামা টা খুলে দে  ✋!",
    "\n‎হিজলা মাগির পোলা বালি দিয়া চুদমু তরে খাঙ্কি মাগী!তর মাকে।  ✋!"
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
