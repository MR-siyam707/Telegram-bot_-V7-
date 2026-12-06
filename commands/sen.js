const fs = require("fs");
const path = require("path");

module.exports = {
  config: {
    name: "sen",
    version: "1.0",
    author: "siyam", //𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍
    countDown: 5,
    role: 2,
    shortDescription: "Send command file",
    longDescription: "Send command file as txt",
    category: "owner"
  },

  onStart: async function ({ bot, msg, args }) {
    const fileName = args.join(" ").trim();

    if (!fileName) {
      return bot.sendMessage(
        msg.chat.id,
        "❌ | Please enter a file name.\nExample: /sen test.js",
        { reply_to_message_id: msg.message_id }
      );
    }

    if (!fileName.endsWith(".js") || path.basename(fileName) !== fileName || fileName.includes("\\") || fileName.includes("/") ) {
      return bot.sendMessage(
        msg.chat.id,
        "❌ | Only a command .js file name is allowed.",
        { reply_to_message_id: msg.message_id }
      );
    }

    const filePath = path.join(__dirname, fileName);

    if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
      return bot.sendMessage(
        msg.chat.id,
        `❌ | File not found:\n${fileName}`,
        { reply_to_message_id: msg.message_id }
      );
    }

    try {
      const fileContent = fs.readFileSync(filePath);
      const txtName = fileName.slice(0, -3) + ".txt";
      const fileBuffer = Buffer.from(fileContent);

      if (msg.reply_to_message && msg.reply_to_message.from) {
        const targetId = msg.reply_to_message.from.id;

        await bot.sendDocument(
          targetId,
          fileBuffer,
          { caption: `📁 ${txtName}` },
          { filename: txtName, contentType: "text/plain" }
        );

        return bot.sendMessage(
          msg.chat.id,
          "✅ | ফাইলটি ইউজারের ইনবক্সে পাঠানো হয়েছে। তবে ইউজার আগে বট চালু না করলে Telegram ইনবক্সে ফাইল পাঠানো যাবে না।",
          { reply_to_message_id: msg.message_id }
        );
      }

      return bot.sendDocument(
        msg.chat.id,
        fileBuffer,
        { caption: `📁 ${txtName}`, reply_to_message_id: msg.message_id },
        { filename: txtName, contentType: "text/plain" }
      );

    } catch (error) {
      console.error("sen command error:", error);
      return bot.sendMessage(
        msg.chat.id,
        `❌ | ${String(error.message || error)}`,
        { reply_to_message_id: msg.message_id }
      );
    }
  }
};
