const messages = [
  "👑𝆠፝𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍👑 @everyone 🤬 সবাই গ্রুপে আসো 🌸",
  "👑𝆠፝𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍👑 @everyone 💋 চিপা থেকে বাহির হও 😹",
  "👑𝆠፝𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍👑 @everyone 😑 সবার চিপায় ঠান্ডা পড়ুক 🥶",
  "👑𝆠፝𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍👑 @everyone 😴 কে কে অনলাইনে আছো 👀",
  "👑𝆠፝𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍👑 @everyone 😩 সবাই একটু রেসপন্স দাও 💌",
  "👑𝆠፝𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍👑 @everyone 🥵 এত শান্ত কেন গ্রুপটা 😴",
  "👑𝆠፝𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍👑 @everyone 🎭 সবাই কোথায় গেলা 😹",
  "👑𝆠፝𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍👑 @everyone 🌸 গ্রুপটা জমাও সবাই ✨",
  "👑𝆠፝𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍👑 @everyone 💥 সবাই একবার হাজিরা দাও 😼",
  "👑𝆠፝𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍👑 @everyone 🌀 ভূতের মতো সিন মেরে থাকো না 👻",
  "👑𝆠፝𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍👑 @everyone ☄️ সবাই দ্রুত চলে আসো 🚀",
  "👑𝆠፝𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍👑 @everyone 🥀 গ্রুপে একটু আওয়াজ দাও 🔊",
  "👑𝆠፝𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍👑 @everyone 🎀 সবাই চ্যাটে নেমে পড়ো 😽",
  "👑𝆠፝𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍👑 @everyone 🌟 লুকিয়ে থেকো না বের হও 😹",
  "👑𝆠፝𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍👑 @everyone 🍁 সবাইকে ডাক দিচ্ছি চলে আসো 💫",
  "👑𝆠፝𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍👑 @everyone 💎 এত ভাব কিসের রে 😒",
  "👑𝆠፝𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍👑 @everyone 🕊️ সবাই অ্যাক্টিভ হও 🌸",
  "👑𝆠፝𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍👑 @everyone 🔥 আজকে গ্রুপে আগুন লাগাও 😈",
  "👑𝆠፝𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍👑 @everyone 🌺 সবাই রিপ্লাই দাও না হলে জরিমানা 😹",
  "👑𝆠፝𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍👑 @everyone ⚔️ ঘুম ভেঙে থাকলে সাড়া দাও 😴"
];

module.exports = {
  config: {
    name: "tag",
    version: "1.0",
    author: "𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍",
    role: 0,
    category: "GROUP",
    shortDescription: "Random message",
    longDescription: "Type tag and get random message"
  },

  onStart: async function () {},

  onChat: async function ({ bot, msg }) {
    const body = String(msg.text || "").toLowerCase().trim();
    if (body !== "tag") return;

    const randomMsg = messages[Math.floor(Math.random() * messages.length)];

    try {
      await bot.sendMessage(msg.chat.id, randomMsg, {
        reply_to_message_id: msg.message_id
      });
    } catch (error) {
      console.error("[tag] Send failed:", error.message);
    }
  }
};
