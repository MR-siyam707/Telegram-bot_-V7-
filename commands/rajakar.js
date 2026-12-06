const { createCanvas, loadImage } = require("canvas");

const BACKGROUND_URL = "https://files.catbox.moe/vu57u2.jpg";
const AUTHOR = "𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍";

async function createRajakarImage(bot, targetID) {
  const userInfo = await bot.getChat(targetID).catch(() => ({}));
  const userName = userInfo.first_name
    ? [userInfo.first_name, userInfo.last_name].filter(Boolean).join(" ")
    : userInfo.title || "User";

  const bgImg = await loadImage(BACKGROUND_URL);
  const canvas = createCanvas(bgImg.width, bgImg.height);
  const ctx = canvas.getContext("2d");

  ctx.drawImage(bgImg, 0, 0, canvas.width, canvas.height);

  const userImageSize = 120;
  const x = canvas.width - userImageSize - 75;
  const y = (canvas.height / 2) - (userImageSize / 2) - 15;

  let avatarImg = null;
  try {
    const photos = await bot.getUserProfilePhotos(targetID, { limit: 1 });
    const photo = photos.photos?.[0]?.[photos.photos[0].length - 1];
    if (photo) {
      const avatarUrl = await bot.getFileLink(photo.file_id);
      avatarImg = await loadImage(avatarUrl);
    }
  } catch (error) {
    // Use the fallback avatar if the profile photo is unavailable.
  }

  ctx.save();
  ctx.beginPath();
  ctx.arc(
    x + userImageSize / 2,
    y + userImageSize / 2,
    userImageSize / 2,
    0,
    Math.PI * 2
  );
  ctx.closePath();
  ctx.clip();

  if (avatarImg) {
    ctx.drawImage(avatarImg, x, y, userImageSize, userImageSize);
  } else {
    ctx.fillStyle = "#24243a";
    ctx.fillRect(x, y, userImageSize, userImageSize);
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 48px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(userName.charAt(0).toUpperCase(), x + userImageSize / 2, y + userImageSize / 2);
  }
  ctx.restore();

  return { buffer: canvas.toBuffer("image/png"), userName };
}

async function sendRajakarCard(bot, chatId, targetID) {
  const { buffer, userName } = await createRajakarImage(bot, targetID);
  const prefix = `» 🥚 এই যে দেখেন আমাদের নতুন রাজাকার: `;
  const caption = `» 👑 ${AUTHOR} 👑\n───────────────\n${prefix}${userName}\n───────────────\n» 🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`;

  return bot.sendPhoto(chatId, buffer, {
    caption,
    caption_entities: [{
      type: "text_mention",
      offset: prefix.length + "» 👑 ".length + AUTHOR.length + " 👑\n───────────────\n".length,
      length: userName.length,
      user: { id: Number(targetID), is_bot: false, first_name: userName }
    }],
    reply_markup: {
      inline_keyboard: [[
        { text: "𝗡𝗘𝗪", callback_data: `rk|new|${targetID}` },
        { text: "𝗜𝗡𝗙𝗢", callback_data: `rk|info|${targetID}` }
      ]]
    }
  });
}

module.exports = {
  config: {
    name: "rajakar",
    version: "12.0.5",
    author: AUTHOR,
    countDown: 1,
    role: 0,
    category: "fun",
    description: "Create a rajakar image by mentioning or replying to a user.",
    guide: {
      en: "{pn} @mention or reply"
    }
  },

  onStart: async function ({ bot, msg }) {
    let targetID = msg.from.id;

    if (msg.reply_to_message?.from?.id) {
      targetID = msg.reply_to_message.from.id;
    } else {
      const mention = msg.entities?.find(entity => entity.type === "text_mention");
      if (mention?.user?.id) targetID = mention.user.id;
    }

    try {
      await sendRajakarCard(bot, msg.chat.id, targetID);
    } catch (error) {
      console.log("RAJAKAR ERROR:", error);
      await bot.sendMessage(
        msg.chat.id,
        "» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑\n───────────────\n» ❌ 𝗦𝗼𝗺𝗲𝘁𝗵𝗶𝗻𝗴 𝗪𝗲𝗻𝘁 𝗪𝗿𝗼𝗻𝗴!\n» 🔄 𝗣𝗹𝗲𝗮𝘀𝗲 𝗧𝗿𝘆 𝗔𝗴𝗮𝗶𝗻 𝗟𝗮𝘁𝗲𝗿.\n───────────────\n» 🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧"
      );
    }
  },

  onCallbackQuery: async function (bot, query) {
    const parts = (query.data || "").split("|");
    if (parts[0] !== "rk" || !parts[2]) return;

    const action = parts[1];
    const targetID = Number(parts[2]);

    if (!Number.isSafeInteger(targetID)) {
      return bot.answerCallbackQuery(query.id, { text: "Invalid user.", show_alert: true });
    }

    if (action === "info") {
      const userInfo = await bot.getChat(targetID).catch(() => ({}));
      const userName = userInfo.first_name
        ? [userInfo.first_name, userInfo.last_name].filter(Boolean).join(" ")
        : userInfo.title || "User";
      return bot.answerCallbackQuery(query.id, {
        text: `👤 ${userName}\n🆔 ${targetID}`,
        show_alert: true
      });
    }

    if (action === "new") {
      await bot.answerCallbackQuery(query.id, { text: "Creating..." });
      try {
        return await sendRajakarCard(bot, query.message.chat.id, targetID);
      } catch (error) {
        console.log("RAJAKAR BUTTON ERROR:", error);
        return bot.sendMessage(query.message.chat.id, "❌ ছবি তৈরি করা যায়নি। আবার চেষ্টা করুন।");
      }
    }
  }
};
