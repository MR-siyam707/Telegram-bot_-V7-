const moment = require("moment-timezone");
const fs = require("fs-extra");
const path = require("path");

// ================== 🎥/🖼️ MEDIA ROTATION SYSTEM ==================
// এখানে ভিডিও, ছবি বা GIF-এর লিংক যোগ করতে পারবেন।
const mediaLinks = [
  "https://files.catbox.moe/lyppld.mp4",
  "https://files.catbox.moe/4cct1h.jpg"
];

const cacheDir = path.join(__dirname, "cache");
const countFile = path.join(cacheDir, "owner_media_count.json");

function getNextMedia() {
  let index = 0;

  try {
    fs.ensureDirSync(cacheDir);

    if (fs.existsSync(countFile)) {
      const data = JSON.parse(fs.readFileSync(countFile, "utf8"));
      if (Number.isInteger(data.index) && data.index >= 0) {
        index = data.index % mediaLinks.length;
      }
    }
  } catch (error) {
    console.log("Owner media count read error:", error.message);
  }

  const media = mediaLinks[index];
  const nextIndex = (index + 1) % mediaLinks.length;

  try {
    fs.writeFileSync(countFile, JSON.stringify({ index: nextIndex }));
  } catch (error) {
    console.log("Owner media count write error:", error.message);
  }

  return media;
}

module.exports = {
  name: "owner",
  version: "4.6.0",
  author: "𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍",
  role: 0,
  category: "owner",
  shortDescription: "𝗢𝗪𝗡𝗘𝗥 𝗜𝗡𝗙𝗢",
  longDescription: "𝗦𝗛𝗢𝗪𝗦 𝗧𝗛𝗘 𝗢𝗪𝗡𝗘𝗥 𝗜𝗡𝗙𝗢𝗥𝗠𝗔𝗧𝗜𝗢𝗡 𝗪𝗜𝗧𝗛 𝗥𝗢𝗧𝗔𝗧𝗜𝗡𝗚 𝗠𝗘𝗗𝗜𝗔",
  guide: "owner",

  execute: async (bot, msg) => {
    const chatId = msg.chat.id;
    const messageId = msg.message_id;

    const ownerFB = "https://www.facebook.com/share/1Dp6PZSfbn/";
    const ownerWA = "https://wa.me/+8801789138157";
    const ownerTG = "https://t.me/ri_siyam";

    const time = moment().tz("Asia/Dhaka").format("hh:mm:ss A");
    const date = moment().tz("Asia/Dhaka").format("DD MMMM YYYY");

    const replyText = `───────────────
» 👑 𝗢𝗪𝗡𝗘𝗥 𝗜𝗡𝗙𝗢 👑
───────────────
» 👤 𝗢𝗪𝗡𝗘𝗥 ➜ 𝆠፝𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍
» 🏠 𝗔𝗗𝗗𝗥𝗘𝗦𝗦: 𝗞𝗜𝗦𝗛𝗢𝗥𝗘𝗚𝗔𝗡𝗝
» 🕋 𝗥𝗘𝗟𝗜𝗚𝗜𝗢𝗡: 𝗜𝗦𝗟𝗔𝗠
» 🚻 𝗚𝗘𝗡𝗗𝗘𝗥: 𝗠𝗔𝗟𝗘
» 💞 𝗥𝗘𝗟𝗔𝗧𝗜𝗢𝗡𝗦𝗛𝗜𝗣: 𝗦𝗜𝗡𝗚𝗟𝗘
» 🧑‍🎓 𝗪𝗢𝗥𝗞: 𝗦𝗧𝗨𝗗𝗘𝗡𝗧
───────────────
» 📅 𝗗𝗮𝘁𝗲: ${date}
» ⏰ 𝗧𝗶𝗺𝗲: ${time}
───────────────
👑 𝗢𝗪𝗡𝗘𝗥 ➜ 𝆠፝𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑`;

    const replyMarkup = {
      inline_keyboard: [
        [
          { text: "🔵 𝗙𝗔𝗖𝗘𝗕𝗢𝗢𝗞", url: ownerFB }
        ],
        [
          { text: "🟢 𝗪𝗛𝗔𝗧𝗦𝗔𝗣𝗣", url: ownerWA },
          { text: "✈️ 𝗧𝗘𝗟𝗘𝗚𝗥𝗔𝗠", url: ownerTG }
        ]
      ]
    };

    const mediaUrl = getNextMedia();
    const mediaOptions = {
      caption: replyText,
      reply_to_message_id: messageId,
      reply_markup: replyMarkup
    };

    try {
      if (mediaUrl && /\.mp4(?:\?|$)/i.test(mediaUrl)) {
        await bot.sendVideo(chatId, mediaUrl, mediaOptions);
      } else if (mediaUrl && /\.(?:jpg|jpeg|png|gif)(?:\?|$)/i.test(mediaUrl)) {
        if (/\.gif(?:\?|$)/i.test(mediaUrl)) {
          await bot.sendAnimation(chatId, mediaUrl, mediaOptions);
        } else {
          await bot.sendPhoto(chatId, mediaUrl, mediaOptions);
        }
      } else {
        await bot.sendMessage(chatId, replyText, {
          reply_to_message_id: messageId,
          reply_markup: replyMarkup
        });
      }
    } catch (error) {
      console.log("Owner media send failed:", error.message);

      // মিডিয়া পাঠানো না গেলে একই তথ্য ও বাটন টেক্সট হিসেবে পাঠাবে।
      await bot.sendMessage(chatId, replyText, {
        reply_to_message_id: messageId,
        reply_markup: replyMarkup
      });
    }
  }
};
