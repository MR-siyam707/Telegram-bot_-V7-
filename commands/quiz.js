const axios = require("axios");
const userStore = require("../utils/userStore");

const MAX_ATTEMPTS = 3;
const REWARD = 500;
const API_URL = "https://rubish-apihub.onrender.com/rubish/quiz-api?category=Bangla&apikey=rubish69";
const sessions = new Map();

function toBold(str) {
  return String(str ?? "").replace(/[A-Za-z0-9]/g, ch => {
    const code = ch.charCodeAt(0);
    if (code >= 65 && code <= 90) return String.fromCodePoint(0x1d400 + code - 65);
    if (code >= 97 && code <= 122) return String.fromCodePoint(0x1d41a + code - 97);
    return String.fromCodePoint(0x1d7ce + code - 48);
  });
}

function footer() {
  return "───────────────\n» 🧚‍♀️ ‿𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧";
}

function keyboard(sessionId) {
  return {
    inline_keyboard: [[
      { text: "A", callback_data: `quiz:${sessionId}:A` },
      { text: "B", callback_data: `quiz:${sessionId}:B` },
      { text: "C", callback_data: `quiz:${sessionId}:C` },
      { text: "D", callback_data: `quiz:${sessionId}:D` }
    ]]
  };
}

module.exports = {
  config: {
    name: "quiz",
    aliases: ["banglaquiz"],
    version: "2.4.0",
    author: "𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍",
    role: 0,
    countDown: 5,
    shortDescription: "বাংলা কুইজ গেম (ফ্রি + কয়েন সিস্টেম)",
    longDescription: "বাংলা কুইজ খেলুন; সঠিক উত্তরে ৫০০ কয়েন পাবেন।",
    category: "game",
    guide: "/quiz অথবা /quiz h"
  },

  onStart: async ({ bot, msg, args = [] }) => {
    const chatId = msg.chat.id;
    if (String(args[0] || "").toLowerCase() === "h") {
      return bot.sendMessage(chatId, `» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑
───────────────
» 🧠 কুইজ গাইড
» ➤ কমান্ড: ${toBold("quiz")}
» ➤ সঠিক উত্তর: +${toBold(REWARD)} কয়েন 💰
» ➤ ভুল উত্তরে কোনো কয়েন কাটা হবে না
» ➤ ০ কয়েন থাকলেও খেলতে পারবে 🎉
» ➤ চেষ্টার সুযোগ: ${toBold(MAX_ATTEMPTS)} বার
⚡ শুভকামনা
───────────────
${footer()}`, { reply_to_message_id: msg.message_id });
    }

    try {
      const response = await axios.get(API_URL, { timeout: 20000 });
      const data = response.data;
      const answer = String(data && data.answer || "").trim().toUpperCase();
      if (!data || !data.question || !["A", "B", "C", "D"].includes(answer) ||
          !["A", "B", "C", "D"].every(key => data[key] !== undefined)) {
        throw new Error("Quiz data invalid");
      }

      const sessionId = String(msg.from.id) + "-" + String(Date.now());
      const text = `» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑
───────────────
» 🧠 বাংলা কুইজ
» 📌 প্রশ্ন: ${data.question}
» ${toBold("A")}) ${toBold(data.A)}
» ${toBold("B")}) ${toBold(data.B)}
» ${toBold("C")}) ${toBold(data.C)}
» ${toBold("D")}) ${toBold(data.D)}
» নিচের বাটনে সঠিক উত্তর নির্বাচন করুন
» 🎯 সুযোগ: ${toBold(MAX_ATTEMPTS)} বার
───────────────
${footer()}`;
      const sent = await bot.sendMessage(chatId, text, {
        reply_to_message_id: msg.message_id,
        reply_markup: keyboard(sessionId)
      });
      sessions.set(sessionId, {
        chatId: String(chatId),
        userId: String(msg.from.id),
        answer,
        attempts: 0,
        messageId: sent.message_id,
        createdAt: Date.now()
      });
      if (sessions.size > 500) sessions.delete(sessions.keys().next().value);
    } catch (error) {
      console.error("[QUIZ] Telegram error:", error.message);
      return bot.sendMessage(chatId, `» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑
───────────────
» ❌ কুইজ লোড করা যায়নি
» 🔁 পরে আবার চেষ্টা করুন
───────────────
${footer()}`, { reply_to_message_id: msg.message_id });
    }
  },

  onCallbackQuery: async (bot, query) => {
    const match = String(query.data || "").match(/^quiz:(.+):([ABCD])$/);
    if (!match) return;
    const [, sessionId, selected] = match;
    const session = sessions.get(sessionId);
    if (!session || Date.now() - session.createdAt > 10 * 60 * 1000) {
      sessions.delete(sessionId);
      return bot.answerCallbackQuery(query.id, { text: "এই কুইজের সময় শেষ। নতুন কুইজ খেলুন।", show_alert: true });
    }
    if (String(query.from.id) !== session.userId) {
      return bot.answerCallbackQuery(query.id, { text: "এই কুইজটি অন্য একজনের জন্য।", show_alert: true });
    }

    await bot.answerCallbackQuery(query.id);
    if (selected === session.answer) {
      sessions.delete(sessionId);
      const user = userStore.get(session.userId) || {};
      const money = Number(user.money || 0) + REWARD;
      userStore.set(session.userId, { money });
      await bot.editMessageText(`» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑
───────────────
» 🎉 অভিনন্দন ${user.name || query.from.first_name || "Player"}
» ✅ আপনার উত্তর সঠিক
» 💰 পেয়েছেন: +${toBold(REWARD)} কয়েন
» 🏦 মোট ব্যালেন্স: ${toBold(money)} কয়েন
───────────────
${footer()}`, {
        chat_id: session.chatId,
        message_id: session.messageId
      });
      return;
    }

    session.attempts += 1;
    const remaining = MAX_ATTEMPTS - session.attempts;
    if (remaining <= 0) {
      sessions.delete(sessionId);
      return bot.editMessageText(`» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑
───────────────
» ❌ তিনবার ভুল হয়েছে
» 🗑️ কুইজটি শেষ করা হয়েছে
» ✅ সঠিক উত্তর: ${toBold(session.answer)}
» ⚡ কোনো কয়েন কাটা হয়নি
───────────────
${footer()}`, {
        chat_id: session.chatId,
        message_id: session.messageId,
        reply_markup: { inline_keyboard: [] }
      });
    }
    await bot.editMessageReplyMarkup(keyboard(sessionId), {
      chat_id: session.chatId,
      message_id: session.messageId
    });
    return bot.answerCallbackQuery(query.id, {
      text: `ভুল উত্তর! বাকি সুযোগ: ${remaining}`
    });
  }
};
