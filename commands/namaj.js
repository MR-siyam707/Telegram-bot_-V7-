const axios = require("axios");
const { createCanvas, loadImage } = require("canvas");
const moment = require("moment-timezone");

module.exports = {
  name: "namaj",
  aliases: ["namaz", "নামাজ"],
  version: "14.0.0",
  author: "𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍",
  countDown: 5,
  role: 0,
  shortDescription: "নামাজের সময়সূচী, জেলা এবং বর্তমান তারিখ",
  category: "Islamic",
  guide: "{p}namaj list অথবা {p}namaj [District Name]",

  execute: async function (bot, msg, args) {
    const chatId = msg.chat.id;
    const replyOptions = { reply_to_message_id: msg.message_id };
    const districts = [
      "Dhaka", "Chattogram", "Barisal", "Khulna",
      "Rajshahi", "Rangpur", "Sylhet", "Mymensingh"
    ];
    const input = (args || []).join(" ").trim();

    if (!input) {
      return bot.sendMessage(chatId, `» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑
───────────────
» ❌ অনুগ্রহ করে একটি জেলার নাম দিন।
» 💡 যেমন: /namaj Dhaka
» 📜 তালিকা দেখতে লিখুন: /namaj list
───────────────
» 🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`, replyOptions);
    }

    if (input.toLowerCase() === "list") {
      let message = `» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑
───────────────
» 📜 সকল জেলার তালিকা:
`;
      districts.forEach((district, index) => {
        message += `» ${index + 1}. ${district}\n`;
      });
      message += `───────────────
» 💡 ব্যবহার নিয়ম: /namaj [District Name]
───────────────
» 🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`;
      return bot.sendMessage(chatId, message, replyOptions);
    }

    const city = districts.find(
      district => district.toLowerCase() === input.toLowerCase()
    );

    if (!city) {
      return bot.sendMessage(chatId, `» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑
───────────────
» ❌ ভুল জেলার নাম দিয়েছেন
» 📜 সঠিক জেলার তালিকা দেখতে লিখুন: /namaj list
───────────────
» 🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`, replyOptions);
    }

    try {
      const response = await axios.get("https://api.aladhan.com/v1/timingsByCity", {
        params: {
          city,
          country: "Bangladesh",
          method: 1,
          school: 1
        },
        timeout: 20000
      });

      const timings = response.data?.data?.timings;
      if (!timings) {
        throw new Error("নামাজের সময়সূচি পাওয়া যায়নি");
      }

      const currentTime = moment.tz("Asia/Dhaka").format("hh:mm A");
      const currentDate = moment.tz("Asia/Dhaka").format("DD MMMM YYYY");
      const imageResponse = await axios.get("https://i.imgur.com/0sh6Esb.jpeg", {
        responseType: "arraybuffer",
        timeout: 20000
      });
      const image = await loadImage(Buffer.from(imageResponse.data));
      const canvas = createCanvas(image.width, image.height);
      const ctx = canvas.getContext("2d");

      ctx.drawImage(image, 0, 0, canvas.width, canvas.height);

      const box1Y = image.height / 5.5;
      ctx.fillStyle = "rgba(0, 0, 0, 0.6)";
      ctx.fillRect(60, box1Y, image.width - 120, 310);
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2;
      ctx.strokeRect(60, box1Y, image.width - 120, 310);

      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 22px Arial";
      let startY = box1Y + 40;

      const formatTime = time => moment(time, "HH:mm").format("hh:mm A");
      const times = [
        `✨ Fajr    : ${formatTime(timings.Fajr)}`,
        `☀️ Dhuhr   : ${formatTime(timings.Dhuhr)}`,
        `☁️ Asr     : ${formatTime(timings.Asr)}`,
        `🌅 Maghrib : ${formatTime(timings.Maghrib)}`,
        `🌙 Isha    : ${formatTime(timings.Isha)}`,
        `🍱 Sehri   : ${formatTime(timings.Imsak || timings.Fajr)}`,
        `🍱 Iftar   : ${formatTime(timings.Maghrib)}`
      ];

      times.forEach(item => {
        ctx.fillText(item, 90, startY);
        startY += 40;
      });

      const box2Y = startY + 5;
      ctx.fillStyle = "rgba(255, 255, 255, 0.2)";
      ctx.fillRect(60, box2Y, image.width - 120, 130);
      ctx.strokeStyle = "#FFD700";
      ctx.strokeRect(60, box2Y, image.width - 120, 130);

      ctx.font = "bold 18px Arial";
      ctx.fillStyle = "#FFD700";
      ctx.fillText(`📍 District: ${city.toUpperCase()}`, 85, box2Y + 25);

      ctx.font = "bold 17px Arial";
      ctx.fillStyle = "#ffffff";
      ctx.fillText(`⌚ Time Now : ${currentTime}`, 85, box2Y + 50);
      ctx.fillText(`📅 Today    : ${currentDate}`, 85, box2Y + 75);

      ctx.font = "bold 16px Arial";
      ctx.fillStyle = "#00FF00";
      ctx.fillText("👤 Owner    : 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍", 85, box2Y + 105);

      const photo = canvas.toBuffer("image/png");
      const caption = `» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑
───────────────
» 🕌 ${city.toUpperCase()} জেলার নামাজের সময়সূচী
» 📅 তারিখ: ${currentDate}
───────────────
» 🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`;

      return bot.sendPhoto(chatId, photo, {
        caption,
        reply_to_message_id: msg.message_id
      });
    } catch (error) {
      console.error("Namaj command error:", error);
      return bot.sendMessage(chatId, `» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑
───────────────
» ❌ তথ্য আনতে সমস্যা হয়েছে।
───────────────
» 🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`, replyOptions);
    }
  }
};
