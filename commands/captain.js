const axios = require("axios");
const fs = require("fs-extra");
const path = require("path");
const { pipeline } = require("stream/promises");

const AUTHOR = "𝆠፝𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍";
const CACHE_DIR = path.join(__dirname, "cache", "captain");
const MAX_VIDEO_SIZE = 49 * 1024 * 1024;

function authorCheck() {
  if (AUTHOR !== "𝆠፝𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍") {
    throw new Error("AUTHOR CHANGED - FILE LOCKED");
  }
}

const captions = [
  `=== 「𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍」  ===
  --❖-- 𝐍𝐈𝐉𝐇𝐔𝐌-𝐁𝐎𝐓(✷‿✷) --❖--
✢━━━━━━━━━━━━━━━✢

🐰🍒শী্ঁত্ঁ শী্ঁত্ঁ ভা্ঁব্ঁ কি্ঁসে্ঁর্ঁ জা্ঁনি্ঁ এ্ঁক্ঁটা্ঁ অ্ঁভা্ঁব্ঁ_🙊🙈

✢━━━━━━━━━━━━━━━✢
𝐂𝐫𝐞𝐚𝐭𝐨𝐫 : 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍(✷‿✷)`,
  `=== 「𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍」 ===
  --❖-- 𝐍𝐈𝐉𝐇𝐔𝐌-𝐁𝐎𝐓(✷‿✷) --❖--
✢━━━━━━━━━━━━━━━✢

--ღღ🦋🖤✨-

--𝐋𝐨𝐯𝐞 𝐢'𝐬 𝐁𝐞𝐚𝐮𝐭𝐢𝐟𝐮𝐥 __☺️🦋

--𝐥𝐟 𝐭𝐡𝐞 𝐥𝐨𝐯𝐞𝐝 𝐨𝐧𝐞 𝐢𝐬 𝐫𝐢𝐠𝐡𝐭..!🦋🍁

-ভালোবাসা সুন্দর ___,🖤🦋

- যদি প্রিয় মানুষটি সঠিক হয়....!☺️🖤🙂

✢━━━━━━━━━━━━━━━✢

𝐎𝐖𝐍𝐄𝐑:- 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍(✷‿✷)`,
  `=== 「𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍」  ===
  --❖-- 𝐍𝐈𝐉𝐇𝐔𝐌-𝐁𝐎𝐓(✷‿✷) --❖--
✢━━━━━━━━━━━━━━━✢

❥◎⃝! শূন্যতায় ভাসি🙃

❥কখনো হাসি -😁💚_আবার কাঁদি!-😅

❥বেলা শেষে 🌌শূন্যতায় জড়িয়ে ও পূর্ণতা খুঁজি😊❤

✢━━━━━━━━━━━━━━━✢

𝐎𝐖𝐍𝐄𝐑:- 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 (✷‿✷)`,
  `=== 「𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍」  ===
  --❖-- 𝐍𝐈𝐉𝐇𝐔𝐌-𝐁𝐎𝐓(✷‿✷) --❖--
✢━━━━━━━━━━━━━━━✢

❥»̶̶͓͓͓̽̽̽⑅⃝✺❥᭄❥

___💚__পৃথিবীটা আজ...

মিথ্যে মায়াতে ভরা...!💚🌺

____🥀_তাই তো পৃথীবীর মানুষ আজ....!

অভিনয়ের সেরা...👎🥀

✢━━━━━━━━━━━━━━━✢

𝐎𝐖𝐍𝐄𝐑:- 亗𝐃𝐒 乂𝐒𝐈𝐘𝐀𝐌亗(✷‿✷)`,
  `=== 「𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍」  ===
  --❖-- 𝐍𝐈𝐉𝐇𝐔𝐌-𝐁𝐎𝐓(✷‿✷) --❖--
✢━━━━━━━━━━━━━━━✢

💜🔐 ___

- 𝗧𝗵𝗶𝘀 𝗮𝗯𝗼𝘂𝘁 𝗹𝗶𝗻𝗲-!! 😽🧡

🍁_সবাই তো খুশি চায়_আর আমি প্রতিটা খুশিতে তোমাকে চাই⚜️— -!!-) 😊🖤

___💜🔐

✢━━━━━━━━━━━━━━━✢

𝐎𝐖𝐍𝐄𝐑:- 亗𝐃𝐒 乂𝐒𝐈𝐘𝐀𝐌亗(✷‿✷)`,
  `=== 「𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍」  ===
  --❖-- 𝐍𝐈𝐉𝐇𝐔𝐌-𝐁𝐎𝐓(✷‿✷) --❖--
✢━━━━━━━━━━━━━━━✢

>🐰✨𝑻𝒉𝒊𝒔 𝒍𝒊𝒏𝒆 𝒊𝒔 𝒇𝒐𝒓 𝒚𝒐𝒖🖤🌸

___চোখের দেখায় নয়,মনের দেখায় ভালবাসি!!😇✨

- কাছে থাকো কিংবা দূরে,তোমাকে ভেবেই হাসি!!🖤🐰

💖🦋

✢━━━━━━━━━━━━━━━✢

𝐎𝐖𝐍𝐄𝐑:- 亗𝐃𝐒 乂𝐒𝐈𝐘𝐀𝐌亗(✷‿✷)`,
  `=== 「𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍」  ===
  --❖-- 𝐍𝐈𝐉𝐇𝐔𝐌-𝐁𝐎𝐓(✷‿✷) --❖--
✢━━━━━━━━━━━━━━━✢

:༅༎💙🦋
༆𝐓𝐡𝐢𝐬 𝐚𝐛𝐨𝐮𝐭 𝐥𝐢𝐧𝐞_⚠︎🙅🏻‍♂️✨

😽︵۵মানুষ! হচ্ছে!বৃষ্টির!মতো!Life a ! অনেক মানুষ !আসবে!অনেক মানুষ !যাবে!💔🥰

:༅༎💙🦋 সঠিক!মানুষটা!ঠিকই!ছায়া!হয়ে!পাশে!থাকবে -/ ఌ︵💚🌻

✢━━━━━━━━━━━━━━━✢

𝐎𝐖𝐍𝐄𝐑:- 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍(✷‿✷)`,
  `=== 「𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍」  ===
  --❖-- 𝐍𝐈𝐉𝐇𝐔𝐌-𝐁𝐎𝐓(✷‿✷) --❖--
✢━━━━━━━━━━━━━━━✢

:(-𝙄 𝙖𝙢 𝘼𝙙𝙙𝙞𝙘𝙩𝙚𝙙 𝙏𝙤👀🙈

_')𝙈𝙮 𝙁𝙖𝙫𝙤𝙧𝙞𝙩𝙚 𝙋𝙚𝙧𝙨𝙤𝙣..!

🐰🦋 -(^আমি আমার প্রিয় মানুষটার প্রতি আসক্ত >!💖🔐)

✢━━━━━━━━━━━━━━━✢

𝐎𝐖𝐍𝐄𝐑:- 亗𝐃𝐒 乂𝐒𝐈𝐘𝐀𝐌亗(✷‿✷)`,
  `=== 「𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍」  ===
  --❖-- 𝐍𝐈𝐉𝐇𝐔𝐌-𝐁𝐎𝐓(✷‿✷) --❖--
✢━━━━━━━━━━━━━━━✢

𝙗𝙚𝙡𝙞𝙚𝙫𝙚 𝙩𝙝𝙞𝙨 𝙡𝙞𝙣𝙚-!!🦋🐭

🐰' —'পারফেক্ট' কাউকে পাবার থেকে'কাউকে' পারফেক্ট' বানিয়ে নিতে পারাটা' বড় অর্জন'--)🌼💜

___🍒🖇️✨___

✢━━━━━━━━━━━━━━━✢

𝐎𝐖𝐍𝐄𝐑:- 亗𝐃𝐒 乂𝐒𝐈𝐘𝐀𝐌亗(✷‿✷)`,
  `=== 「𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍」  ===
  --❖-- 𝐍𝐈𝐉𝐇𝐔𝐌-𝐁𝐎𝐓(✷‿✷) --❖--
✢━━━━━━━━━━━━━━━✢

°🐹💙

_𝗧𝗿𝘂𝘀𝘁 𝗺e 🔐💚
°

__!!✨🌺আপনাকে পাওয়ার দাবি!আমি মৃত্যুর পরও ছাড়বো না,,🔐💚

✢━━━━━━━━━━━━━━━✢

𝐎𝐖𝐍𝐄𝐑:- 亗𝐃𝐒 乂𝐒𝐈𝐘𝐀𝐌亗(✷‿✷)`,
  `=== 「𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍」  ===
  --❖-- 𝐍𝐈𝐉𝐇𝐔𝐌-𝐁𝐎𝐓(✷‿✷) --❖--
✢━━━━━━━━━━━━━━━✢

__𝗥𝗶𝗴𝗵𝘁 𝗽𝗲𝗼𝗽𝗹𝗲 𝗮𝗿𝗲 𝗮𝗹𝘄𝗮𝘆𝘀 𝗮𝗻𝗴𝗿𝘆 𝗯𝗲𝗰𝗮𝘂𝘀𝗲 𝘁𝗵𝗲𝘆 𝗰𝗮𝗻'𝘁 𝘀𝘁𝗮𝗻𝗱 𝘆𝗼𝘂 𝘄𝗶𝘁𝗵 𝗼𝘁𝗵𝗲𝗿𝘀🌸✨

___সঠিক মানুষ সব সময়ই রাগি হয়'

কারণ তারা অন্যের সাথে তোমাকে সহ্য করতে পারবে নাহ্!😌🫶🖤

✢━━━━━━━━━━━━━━━✢

𝐎𝐖𝐍𝐄𝐑:- 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍(✷‿✷)`
];

const links = [
  "https://drive.google.com/uc?id=1Z-6qll7ACq8Ka1pKpnC3guGcXU0gNvoL",
  "https://drive.google.com/uc?id=1YHm_oC7xItLokbt_MCWu-VdMGavvx-G4",
  "https://drive.google.com/uc?id=1YvDanPpMZKK4s547h9Bsf0uL719AvVEG",
  "https://drive.google.com/uc?id=1YemK-RQH3gUX_I9ThgNJLC89yPF-VtEY",
  "https://drive.google.com/uc?id=1YN25UGQQCpZvN29Y5a84ZCYlL-rc_JL_",
  "https://drive.google.com/uc?id=1YXbox7CyKc6Gu-56WAtAPlxSTs51Yo9n",
  "https://drive.google.com/uc?id=1YNVe1cEM0JM3lj7sU49tuJn4-8ASYVd8",
  "https://drive.google.com/uc?id=1ZDjeuPfIyUkovgmJCRsE7vE67aOe0Sp2",
  "https://drive.google.com/uc?id=1YcJciCtidcUxRGihUyx2uDgDg3cBYUE5",
  "https://drive.google.com/uc?id=1ZIE6xPwXg6_oxG0K7xCWKS04MNyag3QL",
  "https://drive.google.com/uc?id=1ZF9cOD_fj26rpWDf6WOjUQNz8QuRJhkv",
  "https://drive.google.com/uc?id=1ZAXQwA5BsnN555FrWii2bb-kdLaoMxLP",
  "https://drive.google.com/uc?id=1YvWRk-wQ_I8kuJzOuw2Mx7Q-Rrgbw6CT",
  "https://drive.google.com/uc?id=1Z8vKgEBUkKbwgMPvv_6K_lvVsrBca_X8",
  "https://drive.google.com/uc?id=1ZG-BJq7pP4oh93U6tHIKuYvZ8XiidlCV"
];

function randomIndex(exclude = -1) {
  if (links.length < 2) return 0;
  let index;
  do {
    index = Math.floor(Math.random() * links.length);
  } while (index === exclude);
  return index;
}

function getKeyboard() {
  return {
    inline_keyboard: [[
      { text: "➡️ NEXT VIDEO", callback_data: "captain:next" }
    ]]
  };
}

async function downloadVideo(index) {
  await fs.ensureDir(CACHE_DIR);
  const filePath = path.join(
    CACHE_DIR,
    `captain_${Date.now()}_${process.pid}_${Math.random().toString(36).slice(2)}.mp4`
  );

  try {
    const response = await axios.get(links[index], {
      method: "GET",
      responseType: "stream",
      timeout: 60000,
      maxContentLength: MAX_VIDEO_SIZE,
      maxBodyLength: MAX_VIDEO_SIZE,
      maxRedirects: 5
    });

    const contentType = String(response.headers["content-type"] || "").toLowerCase();
    if (contentType.includes("text/html")) {
      response.data.destroy();
      throw new Error("Google Drive ভিডিওর বদলে HTML পেজ পাঠিয়েছে; লিংকটি public/direct কিনা যাচাই করুন।");
    }

    await pipeline(response.data, fs.createWriteStream(filePath));
    const stat = await fs.stat(filePath);
    if (!stat.size || stat.size > MAX_VIDEO_SIZE) {
      throw new Error("ভিডিওটি খালি অথবা Telegram-এর ৪৯ MB সীমার বেশি।");
    }
    return filePath;
  } catch (error) {
    await fs.remove(filePath).catch(() => {});
    throw error;
  }
}

function makeCaption(index) {
  return `「 ${captions[Math.floor(Math.random() * captions.length)]} 」`;
}

async function sendRandomVideo(bot, chatId, replyToMessageId, previousIndex = -1) {
  const index = randomIndex(previousIndex);
  let filePath;
  try {
    filePath = await downloadVideo(index);
    return await bot.sendVideo(chatId, filePath, {
      caption: makeCaption(index),
      reply_to_message_id: replyToMessageId,
      reply_markup: getKeyboard(),
      supports_streaming: true
    });
  } finally {
    if (filePath) await fs.remove(filePath).catch(() => {});
  }
}

module.exports = {
  config: {
    name: "captain",
    version: "2.0.0",
    author: AUTHOR,
    countDown: 5,
    role: 0,
    shortDescription: "Sad video sender 😢",
    longDescription: "Sends random video with emotional captions 💔",
    category: "media",
    guide: "/captain"
  },

  execute: async function (bot, msg) {
    try {
      authorCheck();
    } catch (error) {
      return bot.sendMessage(msg.chat.id, "❌ BOT LOCKED: AUTHOR CHANGED DETECTED!", {
        reply_to_message_id: msg.message_id
      });
    }

    try {
      await sendRandomVideo(bot, msg.chat.id, msg.message_id);
    } catch (error) {
      console.error("[captain] Video send error:", error);
      return bot.sendMessage(msg.chat.id,
        `❌ ভিডিও আনতে বা পাঠাতে সমস্যা হয়েছে: ${String(error.message || error).slice(0, 250)}`,
        { reply_to_message_id: msg.message_id }
      );
    }
  },

  onCallbackQuery: async function (bot, query) {
    if (query.data !== "captain:next") return;
    if (!query.message?.chat || !query.message.message_id) {
      return bot.answerCallbackQuery(query.id, { text: "এই ভিডিওটি আর পাওয়া যাচ্ছে না।" });
    }

    const busyKey = `${query.message.chat.id}:${query.message.message_id}`;
    if (!global.captainNextBusy) global.captainNextBusy = new Set();
    if (global.captainNextBusy.has(busyKey)) {
      return bot.answerCallbackQuery(query.id, { text: "একটু অপেক্ষা করুন..." });
    }

    global.captainNextBusy.add(busyKey);
    let filePath;
    try {
      await bot.answerCallbackQuery(query.id, { text: "নতুন ভিডিও আনা হচ্ছে..." });
      const index = randomIndex();
      filePath = await downloadVideo(index);
      await bot.editMessageMedia({
        type: "video",
        media: fs.createReadStream(filePath),
        caption: makeCaption(index),
        supports_streaming: true
      }, {
        chat_id: query.message.chat.id,
        message_id: query.message.message_id,
        reply_markup: getKeyboard()
      });
    } catch (error) {
      console.error("[captain] Next video error:", error);
      try {
        await bot.answerCallbackQuery(query.id, {
          text: `নতুন ভিডিও পাঠানো যায়নি: ${String(error.message || error).slice(0, 120)}`,
          show_alert: true
        });
      } catch (_) {}
    } finally {
      if (filePath) await fs.remove(filePath).catch(() => {});
      global.captainNextBusy.delete(busyKey);
    }
  }
};
