const axios = require("axios");
const config = require("../config");

const cooldowns = new Map();
const COOLDOWN_TIME = 3 * 60 * 1000;

// Always enabled. This command has no OFF switch.
global.SiyamVoiceStatus = true;

const voiceMap = {
  "bot": "https://files.catbox.moe/gzq54t.mp3",
  "টুকি": "https://files.catbox.moe/e8ebel.mp3",
  "কপি বট": "https://files.catbox.moe/4vmyke.mp4",
  "bishwas": "https://files.catbox.moe/5ymyo5.mp4",
  "বিশ্বাস": "https://files.catbox.moe/5ymyo5.mp4",
  "bye": "https://files.catbox.moe/fdqh2m.mp3"
};

const adminIDs = [
  String(config.ownerID || ""),
  ...(config.adminIDs || []).map(String)
].filter(Boolean);

module.exports = {
  config: {
    name: "text_voice",
    version: "4.4.2",
    author: "SIYAM_HASAN",
    role: 0,
    shortDescription: "Always-on text voice system",
    longDescription: "Automatically replies with voice for supported text triggers. Users have a 3-minute cooldown.",
    category: "system"
  },

  onStart: async function () {},

  onChat: async function ({ bot, msg }) {
    if (!msg || !msg.chat || !msg.from) return;
    if (msg.from.is_bot) return;

    const body = String(msg.text || msg.caption || "").trim();
    if (!body) return;

    const input = body.toLowerCase().replace(/\s+/g, " ").trim();
    const senderID = String(msg.from.id);
    const isAdmin = adminIDs.includes(senderID);

    if (input === "voicehelp") {
      const triggers = Object.keys(voiceMap);
      const help = [
        "🛡️ ［ 𝗩𝗢𝗜𝗖𝗘 𝗛𝗘𝗟𝗣 ］",
        "",
        ...triggers.map((trigger, index) => `${index + 1}. ${trigger}`),
        "",
        "🤖 𝗕𝗢𝗧: 𝗡𝗜𝗝𝗛𝗨𝗠 𝗕𝗢𝗧",
        "👑 𝗢𝗪𝗡𝗘𝗥: 𝗦𝗜𝗬𝗔𝗠 𝗛𝗔𝗦𝗔𝗡",
        `📊 𝗧𝗢𝗧𝗔𝗟 𝗩𝗢𝗜𝗖𝗘𝗦: ${triggers.length}`
      ].join("\n");
      return bot.sendMessage(msg.chat.id, help, {
        reply_to_message_id: msg.message_id
      });
    }

    // Ignore slash commands; voice triggers are plain text only.
    if (input.startsWith("/")) return;

    const audioUrl = voiceMap[input];
    if (!audioUrl) return;

    const now = Date.now();
    const lastUsed = cooldowns.get(senderID);
    if (!isAdmin && lastUsed && now - lastUsed < COOLDOWN_TIME) return;

    if (!isAdmin) cooldowns.set(senderID, now);

    try {
      const response = await axios.get(audioUrl, {
        responseType: "arraybuffer",
        timeout: 15000,
        maxContentLength: 15 * 1024 * 1024
      });

      const media = Buffer.from(response.data);
      if (!media.length) throw new Error("Empty voice response");

      const options = { reply_to_message_id: msg.message_id };
      if (audioUrl.toLowerCase().endsWith(".mp4")) {
        await bot.sendVideo(msg.chat.id, media, options, {
          filename: "text-voice.mp4",
          contentType: "video/mp4"
        });
      } else {
        await bot.sendAudio(msg.chat.id, media, options, {
          filename: "text-voice.mp3",
          contentType: "audio/mpeg"
        });
      }
    } catch (error) {
      console.error("[text_voice] Send failed:", error.message);
    }
  }
};
