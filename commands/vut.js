const scaryMessages = [
  "👻 হিহিহি... তুমি কি একটু আগে পেছনে কারও ছায়া দেখলে? ভয় পেয়ো না, ওটা শুধু তোমার কল্পনা হতে পারে! 😜",
  "🌙 রাত যত গভীর হচ্ছে, রহস্য তত বাড়ছে... জানালার বাইরে তাকানোর সাহস আছে? 👀",
  "🕯️ এই যে! আলোটা একবার ঝিলমিল করল না? নাকি তোমার চোখের ভুল? 👻",
  "😈 আমি কিন্তু সব জানি... তুমি এখন এই মেসেজটাই পড়ছ! হাহাহা! 😂",
  "👣 টুপ... টাপ... টুপ... মনে হচ্ছে কেউ আসছে! আরে না না, মজা করলাম! 🤣",
  "🦇 সাবধান! আজ রাতে তোমার স্বপ্নে এক ভদ্র ভূত দেখা করতে আসতে পারে! শুভরাত্রি! 👻",
  "🔮 রহস্যময় সংকেত পাওয়া গেছে... তোমার ভাগ্যে আজ এক কাপ চা আর অনেক হাসি আছে! ☕😂",
  "👻 বু-উ-উ! ভয় পেয়েছ? চিন্তা নেই, আমি ভদ্র ভূত—শুধু একটু দুষ্টুমি করি! 😁",
  "🌫️ কুয়াশার ভেতর কে যেন তোমার নাম ধরে ডাকল... আরে, সেটা হয়তো পাশের বাসার মানুষ! 😅",
  "🕸️ আজকের ভূতুড়ে ভবিষ্যদ্বাণী: তুমি এই মেসেজ দেখে হাসবে, তারপর আমাকে দোষ দেবে! 😂",
  "🪦 পুরোনো বাড়ির রহস্যময় দরজাটা নিজে থেকেই ক্যাঁচ করে খুলল... ভেতরে শুধু বিস্কুটের বয়াম! 🍪👻",
  "🧛‍♂️ মধ্যরাতের গোপন খবর: তোমার ফ্রিজে খাবার আছে, কিন্তু কেউ একজন শেষ পিজ্জার টুকরোটার দিকে তাকিয়ে আছে! 🍕"
];

const cooldowns = new Map();

module.exports = {
  config: {
    name: "vut",
    aliases: ["ghost", "spook", "scare"],
    version: "5.0",
    author: "𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍",
    role: 0,
    category: "fun",
    description: "কাউকে মজার ভূতুড়ে অটো-রিপ্লাই দিয়ে চমকে দাও।",
    guide: "/vut (কাউকে রিপ্লাই দিয়ে বা mention list থেকে নির্বাচন করে)"
  },

  onStart: async function ({ bot, msg }) {
    if (!global.ghostTargets) global.ghostTargets = new Set();

    let target = msg.reply_to_message?.from || null;

    if (!target && Array.isArray(msg.entities)) {
      const mention = msg.entities.find(entity => entity.type === "text_mention" && entity.user);
      if (mention) target = mention.user;
    }

    if (!target && Array.isArray(msg.caption_entities)) {
      const mention = msg.caption_entities.find(entity => entity.type === "text_mention" && entity.user);
      if (mention) target = mention.user;
    }

    if (!target) {
      return bot.sendMessage(msg.chat.id,
        "👻 যাকে ভূতুড়ে মজা দিতে চাও, তার মেসেজে রিপ্লাই দিয়ে /vut লিখো অথবা mention list থেকে তাকে নির্বাচন করো।",
        { reply_to_message_id: msg.message_id }
      );
    }

    if (target.is_bot) {
      return bot.sendMessage(msg.chat.id, "🤖 বটকে ভয় দেখিয়ে লাভ নেই, ও নিজেই ভূত! 👻", {
        reply_to_message_id: msg.message_id
      });
    }

    const targetId = target.id;
    const targetName = [target.first_name, target.last_name].filter(Boolean).join(" ") || "বন্ধু";

    if (global.ghostTargets.has(targetId)) {
      global.ghostTargets.delete(targetId);
      cooldowns.delete(targetId);
      return bot.sendMessage(msg.chat.id, `😇 ${targetName}-এর ভূতুড়ে মোড বন্ধ করা হয়েছে।`, {
        reply_to_message_id: msg.message_id
      });
    }

    global.ghostTargets.add(targetId);
    cooldowns.delete(targetId);

    return bot.sendMessage(msg.chat.id,
      `👻 ${targetName}-এর জন্য ভূতুড়ে মোড চালু হয়েছে! তার মেসেজে মাঝে মাঝে মজার ভূতের রিপ্লাই যাবে। বন্ধ করতে আবার /vut লিখো। 😈`,
      { reply_to_message_id: msg.message_id }
    );
  },

  onChat: async function ({ bot, msg }) {
    if (!global.ghostTargets || !msg.from || !global.ghostTargets.has(msg.from.id)) return;
    if (msg.from.is_bot || !msg.text && !msg.caption) return;

    const now = Date.now();
    const lastSent = cooldowns.get(msg.from.id) || 0;
    if (now - lastSent < 60000) return;

    const message = scaryMessages[Math.floor(Math.random() * scaryMessages.length)];
    cooldowns.set(msg.from.id, now);

    try {
      await bot.sendMessage(msg.chat.id, message, {
        reply_to_message_id: msg.message_id,
        allow_sending_without_reply: true
      });
    } catch (error) {
      // Ignore messages that Telegram no longer allows the bot to reply to.
    }
  }
};
