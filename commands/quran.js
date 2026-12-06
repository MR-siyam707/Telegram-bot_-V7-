const axios = require("axios");

const surahMap = {
  1: ["Fatiha", "ফাতিহা"], 2: ["Baqarah", "বাকারাহ"], 3: ["Imran", "ইমরান"], 4: ["Nisa", "নিসা"], 5: ["Maidah", "মায়েদাহ"],
  6: ["Anam", "আনআম"], 7: ["Araf", "আরাফ"], 8: ["Anfal", "আনফাল"], 9: ["Taubah", "তাওবাহ"], 10: ["Yunus", "ইউনুস"],
  11: ["Hud", "হুদ"], 12: ["Yusuf", "ইউসুফ"], 13: ["Raad", "রাদ"], 14: ["Ibrahim", "ইব্রাহিম"], 15: ["Hijr", "হিজর"],
  16: ["Nahl", "নাহল"], 17: ["Isra", "ইসরা"], 18: ["Kahf", "কাহফ"], 19: ["Maryam", "মারইয়াম"], 20: ["Taha", "ত্বা-হা"],
  21: ["Anbiya", "আম্বিয়া"], 22: ["Hajj", "হজ"], 23: ["Muminoon", "মুমিনুন"], 24: ["Nur", "নূর"], 25: ["Furqan", "ফুরকান"],
  26: ["Shuara", "শুআরা"], 27: ["Naml", "নামল"], 28: ["Qasas", "কাসাস"], 29: ["Ankubut", "আনকাবুত"], 30: ["Rum", "রূম"],
  31: ["Luqman", "লোকমান"], 32: ["Sajda", "সাজদা"], 33: ["Ahzab", "আহজাব"], 34: ["Saba", "সাবা"], 35: ["Fatir", "ফাতির"],
  36: ["Yasin", "ইয়াসিন"], 37: ["Saffat", "সাফফাত"], 38: ["Sad", "সা’দ"], 39: ["Zumar", "যুমার"], 40: ["Ghafir", "গাফির"],
  41: ["Fussilat", "ফুসসিলাত"], 42: ["Shura", "শূরা"], 43: ["Zukhruf", "যুখরুফ"], 44: ["Dukhan", "দুখান"], 45: ["Jasiyah", "জাসিয়া"],
  46: ["Ahqaf", "আহকাফ"], 47: ["Muhammad", "মুহাম্মাদ"], 48: ["Fath", "ফাতহ"], 49: ["Hujurat", "হুজুরাত"], 50: ["Qaf", "ক্বাফ"],
  51: ["Dhariyat", "যারিয়াত"], 52: ["Tur", "ত্বূর"], 53: ["Najm", "নাজম"], 54: ["Qamar", "কামার"], 55: ["Rahman", "রহমান"],
  56: ["Waqiah", "ওয়াকিয়া"], 57: ["Hadid", "হাদীদ"], 58: ["Mujadilah", "মুজাদিলা"], 59: ["Hashr", "হাশর"], 60: ["Mumtahanah", "মুমতাহিনা"],
  61: ["Saff", "সাফ"], 62: ["Jumuah", "জুমু’আ"], 63: ["Munafiqun", "মুনাফিকুন"], 64: ["Taghabun", "তাগাবুন"], 65: ["Talaq", "তালাক"],
  66: ["Tahrim", "তাহরীম"], 67: ["Mulk", "মুলক"], 68: ["Qalam", "কলম"], 69: ["Haqqah", "হাক্বক্বাহ"], 70: ["Ma'arij", "মাআরিজ"],
  71: ["Nuh", "নূহ"], 72: ["Jinn", "জ্বিন"], 73: ["Muzzammil", "মুযাম্মিল"], 74: ["Muddaththir", "মুদ্দাসসির"], 75: ["Qiyamah", "কিয়ামাহ"],
  76: ["Insan", "ইনসান"], 77: ["Mursalat", "মুরসালাত"], 78: ["Naba", "নাবা’"], 79: ["Naziyat", "নাযিয়াত"], 80: ["Abasa", "আবাসা"],
  81: ["Takwir", "তাকভির"], 82: ["Infitar", "ইনফিতার"], 83: ["Mutaffifin", "মুতাফফিফিন"], 84: ["Inshiqaq", "ইনশিক্বাক"], 85: ["Buruj", "বুরুজ"],
  86: ["Tariq", "তারিক"], 87: ["Ala", "আ'লা"], 88: ["Ghashiyah", "গাশিয়াহ"], 89: ["Fajr", "ফজর"], 90: ["Balad", "বালাদ"],
  91: ["Shams", "শামস"], 92: ["Layl", "লাইল"], 93: ["Duha", "দুহা"], 94: ["Sharh", "ইনশিরাহ"], 95: ["Tin", "তীন"],
  96: ["Alaq", "আলাক"], 97: ["Qadr", "কদর"], 98: ["Bayyinah", "বাইয়্যিনাহ"], 99: ["Zilzal", "যিলযাল"], 100: ["Adiyat", "আদিয়াত"],
  101: ["Qariah", "কারিয়াহ"], 102: ["Takathur", "তাকাসুর"], 103: ["Asr", "আসর"], 104: ["Humazah", "হুমাযাহ"], 105: ["Fil", "ফীল"],
  106: ["Quraish", "কুরাইশ"], 107: ["Maun", "মাউন"], 108: ["Kawthar", "কাওসার"], 109: ["Kafirun", "কাফিরুন"], 110: ["Nasr", "নাসর"],
  111: ["Masad", "লাহাব"], 112: ["Ikhlas", "ইখলাস"], 113: ["Falaq", "ফালাক"], 114: ["Nas", "নাস"]
};

const driveAudioIds = {
  1: "1QVxonQa7JBcBbuQQHWySwsp4wJpvDonG",
  3: "1QgawsTyDvdrrcDbtD57X13CKCIievFAD",
  112: "1hz3dKc3gyRSHkTz78VnEr-wkM7vCOTW2",
  114: "1rsm7ZmOnqSlUDHhZtFSBL6LM9uREnIdv"
};

function getSurahNumber(input) {
  const value = String(input).toLowerCase();
  if (/^\\d+$/.test(value)) return Number(value);
  for (const [number, names] of Object.entries(surahMap)) {
    if (names.some(name => name.toLowerCase() === value)) return Number(number);
  }
  return null;
}

module.exports = {
  config: {
    name: "quran",
    aliases: [],
    version: "3.6",
    author: "𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍",
    role: 0,
    description: "📖 কুরআন পড়ুন ও শুনুন",
    category: "islam"
  },

  onStart: async function ({ bot, msg, args }) {
    if (!args[0]) {
      return bot.sendMessage(msg.chat.id,
        "» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑\n───────────────\n» 📖 𝗨𝗦𝗔𝗚𝗘 𝗚𝗨𝗜𝗗𝗘:\n» ⚡ /quran list\n» ⚡ /quran ফাতিহা\n» ⚡ /quran 112\n» ⚡ /quran 1 audio\n───────────────\n» 🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧",
        { reply_to_message_id: msg.message_id });
    }

    const input = String(args[0]).toLowerCase();
    const type = String(args[1] || "").toLowerCase();

    if (input === "list") {
      const requestedPart = Number.parseInt(args[1], 10);
      const part = Number.isInteger(requestedPart) && requestedPart >= 1 && requestedPart <= 4 ? requestedPart : 1;
      const start = part === 1 ? 1 : part === 2 ? 31 : part === 3 ? 61 : 91;
      const end = part === 1 ? 30 : part === 2 ? 60 : part === 3 ? 90 : 114;
      let listText = `» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑\n───────────────\n» 📖 𝗟𝗜𝗦𝗧 𝗢𝗙 𝗦𝗨𝗥𝗔𝗛𝗦 (${start}-${end}):\n`;
      for (let i = start; i <= end; i++) {
        listText += `» ${i}. ${surahMap[i][1]} (${surahMap[i][0]})\n`;
      }
      if (part < 4) listText += `» 💡 Next Part: /quran list ${part + 1}\n`;
      listText += "───────────────\n» 🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧";
      return bot.sendMessage(msg.chat.id, listText, { reply_to_message_id: msg.message_id });
    }

    const surahNum = getSurahNumber(input);
    if (!surahNum || surahNum < 1 || surahNum > 114) {
      return bot.sendMessage(msg.chat.id,
        "» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑\n───────────────\n» ❌ ভুল সূরার নাম বা নম্বর।\n» 📖 ১-১১৪ এর মধ্যে দিন।\n───────────────\n» 🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧",
        { reply_to_message_id: msg.message_id });
    }

    const surahName = surahMap[surahNum][1];

    if (type === "audio") {
      const fileId = driveAudioIds[surahNum];
      if (!fileId) {
        return bot.sendMessage(msg.chat.id,
          `» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑\n───────────────\n» ❌ ${surahName} সূরার\n» 🔊 𝗔𝘂𝗱𝗶𝗼 পাওয়া যায়নি।\n───────────────\n» 🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`,
          { reply_to_message_id: msg.message_id });
      }

      const audioUrl = `https://docs.google.com/uc?export=download&id=${fileId}`;
      try {
        const response = await axios.get(audioUrl, {
          responseType: "stream",
          timeout: 60000,
          maxRedirects: 5
        });
        const contentType = String(response.headers["content-type"] || "");
        if (contentType.includes("text/html")) {
          response.data.destroy();
          throw new Error("Google Drive returned an HTML download page instead of audio.");
        }
        return await bot.sendAudio(msg.chat.id, response.data, {
          caption: `» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑\n───────────────\n» 🔊 𝗦𝘂𝗿𝗮𝗵: ${surahName}\n» 🎧 𝗔𝘂𝗱𝗶𝗼 𝗥𝗲𝗮𝗱𝘆\n───────────────\n» 🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`,
          title: `Surah ${surahMap[surahNum][0]}`,
          performer: "SIYAM-HASAN"
        }, {
          filename: `surah-${surahNum}.mp3`,
          contentType: "audio/mpeg"
        });
      } catch (error) {
        console.error("Quran audio error:", error.message);
        return bot.sendMessage(msg.chat.id,
          "» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑\n───────────────\n» ❌ অডিও ফাইলটি পাঠাতে সমস্যা হচ্ছে।\n» 🔄 𝗣𝗹𝗲𝗮𝘀𝗲 𝗧𝗿𝘆 𝗔𝗴𝗮𝗶𝗻 𝗟𝗮𝘁𝗲𝗿.\n───────────────\n» 🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧",
          { reply_to_message_id: msg.message_id });
      }
    }

    return bot.sendMessage(msg.chat.id,
      `» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑\n───────────────\n» 📖 সূরা:\n${surahName} (${surahNum})\n\n» 🎧 𝗔𝘂𝗱𝗶𝗼:\n/quran ${surahNum} audio\n───────────────\n» 🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`,
      { reply_to_message_id: msg.message_id });
  }
};
