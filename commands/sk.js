module.exports = {
  config: {
    name: "sk",
    aliases: ["ইসকেন", "scan", "vondo"],
    version: "1.0.5",
    author: "𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍",
    countDown: 5,
    role: 0,
    shortDescription: { bn: "গ্রুপ মেম্বারদের মজার চরিত্র বিশ্লেষণ" },
    category: "fun",
    guide: { bn: "{pn} — নিজের; কাউকে স্ক্যান করতে তার মেসেজে Reply দিয়ে /sk লিখুন" }
  },

  onStart: async function ({ bot, msg }) {
    try {
      let target = msg.from;

      // Reply অথবা Telegram-এর text_mention entity থেকে টার্গেট শনাক্ত।
      if (msg.reply_to_message && msg.reply_to_message.from) {
        target = msg.reply_to_message.from;
      } else {
        const entities = [
          ...(msg.entities || []),
          ...(msg.caption_entities || [])
        ];
        const textMention = entities.find(entity =>
          entity.type === "text_mention" && entity.user
        );
        if (textMention) target = textMention.user;
      }

      const targetName = [target.first_name, target.last_name]
        .filter(Boolean)
        .join(" ") || target.username || "Unknown";

      const characters = [
        "এই মানুষটা বাইরে খুব সাহসী, কিন্তু হঠাৎ লাইট বন্ধ হলে একটু সতর্ক হয়ে যায়! 👻🤣",
        "চরিত্র বিশ্লেষণ: ১০০% মজার মানুষ, ০% সিরিয়াসনেস! 🤡😂",
        "ইনবক্সে কথা শুরু করে 'হাই' দিয়ে, তারপর গল্পের শেষ খুঁজে পাওয়া যায় না! 💬🤣",
        "অন্যের খাবার দেখলে তার ক্ষুধা অটোমেটিক বেড়ে যায়! 🍛🤤😂",
        "নিজেকে সিনেমার হিরো ভাবে, আর বন্ধুরা তাকে কমেডি স্টার বলে! 🎬🤣",
        "গ্রুপের সবচেয়ে বড় পরিকল্পনাবিদ—কাজ শুরু করার সময় হলেই বিরতি নেয়! 📝😴",
        "দেখতে শান্ত, কিন্তু মাথার ভেতর সারাক্ষণ দুষ্টু আইডিয়া ঘোরে! 😈✨",
        "পড়ার সময় ছাড়া প্রায় সব সময় অনলাইনে পাওয়া যায়! 📚😂",
        "নিজেকে খুব চালাক ভাবে, কিন্তু বন্ধুরা তার সব প্ল্যান ধরে ফেলে! 🕵️🤣",
        "তার প্রধান প্রতিভা: পাঁচ মিনিটের গল্পকে পঞ্চাশ মিনিটে নিয়ে যাওয়া! 🗣️😂",
        "ফ্রি বিরিয়ানি শুনলে সবার আগে হাজির! 🍖🏃🤣",
        "হাসির পরিবেশ তৈরি করতে এই মানুষটার জুড়ি নেই! 😄🎉",
        "গ্রুপে ঢুকেই এমন রিঅ্যাক্ট দেয়, যেন পুরো গ্রুপের দায়িত্ব তার! 😂🔥",
        "তার মুড আবহাওয়ার মতো—কখন রোদ, কখন বৃষ্টি কেউ জানে না! 🌦️🤣",
        "কাজের কথা বললে ব্যস্ত, আড্ডার কথা বললে ফুল অ্যাক্টিভ! ☕😂",
        "নিজের জোকসে নিজেই সবচেয়ে বেশি হাসে! 🤣",
        "সবাই যখন চুপ, তখনই তার মাথায় নতুন গল্প আসে! 🎭😂",
        "চরিত্রের রিপোর্ট: বন্ধুবান্ধবের আড্ডার নির্ভরযোগ্য বিনোদন! 🌟",
        "তার বিশেষ ক্ষমতা হলো একসঙ্গে অনেক কিছু ভাবা, কিন্তু কোনোটাই শেষ না করা! 🌀🤣",
        "গ্রুপে এলে নীরবতা থাকে না—কিছু না কিছু মজার ঘটনা ঘটেই! 🎉😹"
      ];

      const randomChar = characters[Math.floor(Math.random() * characters.length)];

      if (typeof bot.setMessageReaction === "function") {
        try {
          await bot.setMessageReaction(msg.chat.id, msg.message_id, [
            { type: "emoji", emoji: "🔍" }
          ]);
        } catch (_) {}
      }

      return bot.sendMessage(
        msg.chat.id,
        `🔍 স্ক্যান রিপোর্ট 🔍\n\n👤 নাম: ${targetName}\n🆔 ID: ${target.id}\n📝 রিপোর্ট: ${randomChar}\n\n😂👏`,
        { reply_to_message_id: msg.message_id }
      );
    } catch (err) {
      console.error("[sk command]", err);
      return bot.sendMessage(
        msg.chat.id,
        "স্ক্যানার মেশিন একটু জ্যাম হয়ে গেছে ভাই! আবার ট্রাই কর। 🛠️🤣",
        { reply_to_message_id: msg.message_id }
      );
    }
  }
};
