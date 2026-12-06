const config = require("../config");

const BANNER_GIF = "https://i.imgur.com/C5LX7BN.gif";

// Telegram-native adaptation of the visual style and contact section in
// siyam-sys/siyamvts README: animated banner + inline Telegram buttons.
function formatUptime(totalSeconds) {
  const seconds = Math.floor(totalSeconds);
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainder = seconds % 60;
  return `${days}d ${hours}h ${minutes}m ${remainder}s`;
}

module.exports = {
  name: "telegramcard",
  aliases: ["vtscard", "profilecard"],
  version: "1.0.0",
  author: "SIYAM-HASAN",
  role: 0,
  shortDescription: "Animated Telegram profile card",
  longDescription: "Show the animated Siyam profile banner with Telegram-only contact buttons.",
  category: "system",
  guide: "{pn}",

  execute: async (bot, msg) => {
    const chatId = msg.chat.id;
    const messageId = msg.message_id;

    let botUsername = String(config.botUsername || "").replace(/^@/, "");
    try {
      const me = await bot.getMe();
      if (me && me.username) botUsername = me.username;
    } catch (error) {
      console.warn("[TELEGRAM CARD] Could not fetch bot username:", error.message);
    }

    const ownerUsername = String(config.ownerUsername || "ri_siyam").replace(/^@/, "");
    const commandCount = bot.commands && typeof bot.commands.size === "number"
      ? bot.commands.size
      : 0;

    const caption =
`╭━━━━━━━━━━━━━━━━━━━━╮
┃   💎 𓆩𝐒𝐈𝐘𝐀𝐌 𝐇𝐀𝐒𝐀𝐍𓆪
┃      𝗧𝗘𝗟𝗘𝗚𝗥𝗔𝗠 𝗕𝗢𝗧
╰━━━━━━━━━━━━━━━━━━━━╯

⚡ 𝐖𝐄𝐋𝐂𝐎𝐌𝐄 𝐓𝐎 𝐓𝐇𝐄 𝐒𝐈𝐘𝐀𝐌 𝐒𝐘𝐒𝐓𝐄𝐌

🤖 𝐁𝐨𝐭: ${botUsername ? "@" + botUsername : "Telegram Bot"}
👑 𝐎𝐰𝐧𝐞𝐫: @${ownerUsername}
📦 𝐂𝐨𝐦𝐦𝐚𝐧𝐝𝐬: ${commandCount}
⏱️ 𝐔𝐩𝐭𝐢𝐦𝐞: ${formatUptime(process.uptime())}

🌐 𝐎𝐅𝐅𝐈𝐂𝐈𝐀𝐋 𝐓𝐄𝐋𝐄𝐆𝐑𝐀𝐌 𝐍𝐄𝐓𝐖𝐎𝐑𝐊
✨ 𝐎𝐰𝐧𝐞𝐫 • 𝐒𝐮𝐩𝐩𝐨𝐫𝐭 • 𝐂𝐨𝐦𝐦𝐮𝐧𝐢𝐭𝐲

━━━━━━━━━━━━━━━━━━━━
💠 𝐏𝐎𝐖𝐄𝐑𝐄𝐃 𝐁𝐘 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍`;

    const keyboard = [
      [
        { text: "👑 𝐎𝐖𝐍𝐄𝐑", url: `https://t.me/${ownerUsername}` },
        ...(botUsername
          ? [{ text: "➕ 𝐀𝐃𝐃 𝐁𝐎𝐓", url: `https://t.me/${botUsername}?startgroup=true` }]
          : [])
      ],
      [
        { text: "💬 𝐒𝐔𝐏𝐏𝐎𝐑𝐓 𝐆𝐑𝐎𝐔𝐏", url: "https://t.me/siyam_esb" },
        { text: "📢 𝐓𝐄𝐋𝐄𝐆𝐑𝐀𝐌 𝐂𝐇𝐀𝐍𝐍𝐄𝐋", url: "https://t.me/siyambothub" }
      ]
    ];

    const options = {
      reply_to_message_id: messageId,
      reply_markup: { inline_keyboard: keyboard }
    };

    try {
      return await bot.sendAnimation(chatId, BANNER_GIF, {
        ...options,
        caption
      });
    } catch (error) {
      console.warn("[TELEGRAM CARD] Animation send failed; using text card:", error.message);
      return bot.sendMessage(chatId, caption, {
        ...options,
        disable_web_page_preview: true
      });
    }
  }
};
