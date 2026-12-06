const DIG = require("discord-image-generation");
const fs = require("fs-extra");
const path = require("path");

module.exports = {
  config: {
    name: "trigger",
    aliases: [],
    version: "1.2",
    author: "𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍",
    role: 0,
    description: {
      en: "Trigger GIF",
      bn: "Trigger GIF তৈরি করুন"
    },
    category: "fun"
  },

  onStart: async function ({ bot, msg }) {
    let waitMessage;
    let outputPath;

    try {
      const target = msg.reply_to_message?.from || getTextMention(msg);
      const user = target || msg.from;

      if (!user) {
        return bot.sendMessage(msg.chat.id, "❌ | কাউকে Reply বা mention করুন, অথবা নিজে কমান্ড দিন।", {
          reply_to_message_id: msg.message_id
        });
      }

      waitMessage = await bot.sendMessage(
        msg.chat.id,
        "🎨 𝗠𝗔𝗞𝗜𝗡𝗚 𝗚𝗜𝗙\n───────────────\n» ⏳ 𝗣𝗹𝗲𝗮𝘀𝗲 𝘄𝗮𝗶𝘁, 𝗴𝗲𝗻𝗲𝗿𝗮𝘁𝗶𝗻𝗴 𝘆𝗼𝘂𝗿 𝘁𝗿𝗶𝗴𝗴𝗲𝗿 𝗚𝗜𝗙...\n───────────────\n» 👑 𝗕𝗢𝗧 𝗢𝗪𝗡𝗘𝗥 : 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍",
        { reply_to_message_id: msg.message_id }
      );

      const photos = await bot.getUserProfilePhotos(user.id, { limit: 1 });
      if (!photos.total_count || !photos.photos?.[0]?.length) {
        throw new Error("এই ইউজারের Telegram প্রোফাইল ছবি পাওয়া যায়নি।");
      }

      const photo = photos.photos[0][photos.photos[0].length - 1];
      const avatarURL = await bot.getFileLink(photo.file_id);
      const gif = await new DIG.Triggered().getImage(avatarURL);

      const tempDir = path.join(__dirname, "cache");
      await fs.ensureDir(tempDir);
      outputPath = path.join(tempDir, `trigger_${msg.chat.id}_${msg.message_id}_${Date.now()}.gif`);
      await fs.writeFile(outputPath, Buffer.from(gif));

      await bot.sendAnimation(msg.chat.id, fs.createReadStream(outputPath), {
        caption: "💢 𝗧𝗥𝗜𝗚𝗚𝗘𝗥𝗘𝗗 𝗘𝗙𝗙𝗘𝗖𝗧\n───────────────\n» ✨ 𝗦𝘂𝗰𝗰𝗲𝘀𝘀𝗳𝘂𝗹𝗹𝘆 𝗴𝗲𝗻𝗲𝗿𝗮𝘁𝗲𝗱!\n───────────────\n» 👑 𝗢𝗪𝗡𝗘𝗥 : 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍",
        reply_to_message_id: msg.message_id
      });
    } catch (err) {
      console.error("Trigger Error:", err);
      await bot.sendMessage(msg.chat.id,
        `❌ 𝗚𝗘𝗡𝗘𝗥𝗔𝗧𝗜𝗢𝗡 𝗙𝗔𝗜𝗟𝗘𝗗\n───────────────\n» ⚙️ 𝗘𝗿𝗿𝗼𝗿 : ${err.message || "An error occurred."}\n───────────────\n» 👑 𝗢𝗪𝗡𝗘𝗥 : 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍`,
        { reply_to_message_id: msg.message_id }
      );
    } finally {
      if (waitMessage) {
        try {
          await bot.deleteMessage(msg.chat.id, waitMessage.message_id);
        } catch (_) {}
      }
      if (outputPath) {
        try {
          await fs.unlink(outputPath);
        } catch (_) {}
      }
    }
  }
};

function getTextMention(msg) {
  const entities = [...(msg.entities || []), ...(msg.caption_entities || [])];
  for (const entity of entities) {
    if (entity.type === "text_mention" && entity.user) return entity.user;
  }
  return null;
}
