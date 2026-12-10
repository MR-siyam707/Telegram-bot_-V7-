const axios = require("axios");
const VIDEO_URLS = [
  "https://files.catbox.moe/xl0h4m.mp4","https://files.catbox.moe/vx11tu.mp4","https://files.catbox.moe/es5aqy.mp4","https://files.catbox.moe/ala5ta.mp4",
  "https://files.catbox.moe/5e84mz.mp4","https://files.catbox.moe/ivqzxp.mp4","https://files.catbox.moe/n5dczx.mp4","https://files.catbox.moe/276dbr.mp4",
  "https://files.catbox.moe/v9yrv3.mp4","https://files.catbox.moe/iwt921.mp4","https://files.catbox.moe/pijiz9.mp4","https://files.catbox.moe/1796y9.mp4",
  "https://files.catbox.moe/z4kamg.mp4","https://files.catbox.moe/7hveso.mp4","https://files.catbox.moe/dxnd4z.mp4","https://files.catbox.moe/3uv5wj.mp4"
];
const CAPTIONS = ["🌙 কিছু মানুষ গল্পের মতো—বারবার পড়লেও পুরোনো লাগে না। ❤️","✨ তোমার হাসিটুকুই হোক কারও দিনের সবচেয়ে সুন্দর মুহূর্ত। 💗","🌸 ভালোবাসা মানে ছোট ছোট যত্নে অনুভূতি লুকিয়ে রাখা।","💞 দূরত্ব যতই হোক, সুন্দর অনুভূতিগুলো মনেই থেকে যায়।","🦋 কিছু মুহূর্ত ক্যামেরায় নয়, হৃদয়ে জমা থাকে।","🌷 প্রিয় মানুষটির সাথে সাধারণ সময়ও অসাধারণ হয়ে ওঠে।"];
module.exports = {
  config: { name: "tiksiyam", aliases: ["tiksit","sitam"], version: "1.0.0", author: "𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍", role: 0, category: "fun", shortDescription: "Random romantic video", countDown: 3 },
  onStart: async ({ bot, msg }) => {
    const chatId = msg.chat.id;
    const url = VIDEO_URLS[Math.floor(Math.random() * VIDEO_URLS.length)];
    try {
      const r = await axios.get(url, { responseType: "arraybuffer", timeout: 60000, maxContentLength: 64 * 1024 * 1024 });
      const video = Buffer.from(r.data);
      if (!video.length || video.length > 64 * 1024 * 1024) throw new Error("Video size limit exceeded");
      const caption = CAPTIONS[Math.floor(Math.random() * CAPTIONS.length)] + "\n\n━━━━━━━━━━━━━━━━━━\n🎀 𝗧𝗜𝗞𝗦𝗜𝗬𝗔𝗠 𝗩𝗜𝗗𝗘𝗢\n🔢 ১৬টি ভিডিওর সংগ্রহ থেকে একটি র‍্যান্ডম ভিডিও\n━━━━━━━━━━━━━━━━━━";
      return await bot.sendVideo(chatId, video, { caption, filename: "tiksiyam.mp4", contentType: "video/mp4", reply_to_message_id: msg.message_id });
    } catch (e) {
      return bot.sendMessage(chatId, "❌ ভিডিওটি এখন পাঠানো যাচ্ছে না। একটু পরে আবার চেষ্টা করো।", { reply_to_message_id: msg.message_id });
    }
  }
};
