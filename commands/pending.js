const sessions = new Map();

function getRequests() {
  if (!global.telegramPendingJoinRequests) global.telegramPendingJoinRequests = new Map();
  return global.telegramPendingJoinRequests;
}

function getDisplayName(user) {
  return [user.first_name, user.last_name].filter(Boolean).join(" ") || (user.username ? "@" + user.username : String(user.id));
}

function formatRequest(item, index) {
  const chat = item.chat || {};
  return `» [ ${index + 1} ] ${chat.title || chat.username || "Telegram Chat"} (${chat.id}) — ${getDisplayName(item.from)} [${item.from.id}]`;
}

async function processSelection(bot, msg, session, body) {
  const input = body.trim().toLowerCase();
  if (input === "c") {
    sessions.delete(session.key);
    return bot.sendMessage(msg.chat.id, "» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑\n───────────────\n» ⚠️ 𝗖𝗔𝗡𝗖𝗘𝗟𝗟𝗘𝗗\n» ❌ অপারেশনটি বাতিল করা হয়েছে!\n───────────────\n» 🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧", { reply_to_message_id: msg.message_id });
  }

  const parts = input.split(/\s+/);
  let action = "approve";
  if (["approve", "reject"].includes(parts[0])) action = parts.shift();
  const indexes = [...new Set(parts.map(Number).filter(n => Number.isInteger(n) && n > 0 && n <= session.items.length))];
  if (!indexes.length) {
    return bot.sendMessage(msg.chat.id, "» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑\n───────────────\n» ⚠️ 𝗜𝗡𝗩𝗔𝗟𝗜𝗗\n» ❌ সঠিক নম্বর দিন। উদাহরণ: 1 2 অথবা reject 1\n───────────────\n» 🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧", { reply_to_message_id: msg.message_id });
  }

  let success = 0;
  const failures = [];
  const requestsByChat = getRequests();
  for (const index of indexes) {
    const item = session.items[index - 1];
    try {
      if (action === "approve") await bot.approveChatJoinRequest(item.chat.id, item.from.id);
      else await bot.declineChatJoinRequest(item.chat.id, item.from.id);
      const key = String(item.chat.id);
      const remaining = (requestsByChat.get(key) || []).filter(request => String(request.from.id) !== String(item.from.id));
      if (remaining.length) requestsByChat.set(key, remaining);
      else requestsByChat.delete(key);
      success++;
    } catch (error) {
      failures.push(`${getDisplayName(item.from)}: ${error.message}`);
    }
  }

  sessions.delete(session.key);
  const label = action === "approve" ? "এপ্রুভ" : "রিজেক্ট";
  const failureText = failures.length ? `\n⚠️ ব্যর্থ: ${failures.length}\n${failures.slice(0, 5).join("\n")}` : "";
  return bot.sendMessage(msg.chat.id, `» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑\n───────────────\n» ✅ 𝗦𝗨𝗖𝗖𝗘𝗦𝗦\n» 🎉 সফলভাবে ${success} টি Join Request ${label} করা হয়েছে!${failureText}\n───────────────\n» 🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧`, { reply_to_message_id: msg.message_id });
}

module.exports = {
  name: "pending",
  aliases: ["pen", "pend", "pe"],
  version: "2.0.6",
  author: "𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍",
  role: 2,
  shortDescription: "Handle Telegram join requests",
  longDescription: "List, approve, or reject Telegram group and channel join requests received while the bot is online.",
  category: "utility",
  guide: "/pending [thread/all] — reply with number(s) to approve; use reject number(s) to reject; c to cancel",

  execute: async (bot, msg, args) => {
    const type = String(args[0] || "all").toLowerCase();
    if (!["user", "thread", "all"].includes(type)) {
      return bot.sendMessage(msg.chat.id, "» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑\n───────────────\n» ⚠️ 𝗨𝗦𝗔𝗚𝗘\n» 📌 ব্যবহারবিধি: /pending [thread/all]\n───────────────\n» 🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧", { reply_to_message_id: msg.message_id });
    }
    if (type === "user") {
      return bot.sendMessage(msg.chat.id, "Telegram-এ Messenger-এর মতো ব্যক্তিগত User Pending Inbox নেই। এখানে শুধু গ্রুপ/চ্যানেলের Join Request দেখা যাবে।", { reply_to_message_id: msg.message_id });
    }

    const all = [...getRequests().values()].flat();
    const filtered = type === "thread"
      ? all.filter(item => item.chat && ["group", "supergroup"].includes(item.chat.type))
      : all;
    if (!filtered.length) {
      return bot.sendMessage(msg.chat.id, "» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑\n───────────────\n» 📑 𝗣𝗘𝗡𝗗𝗜𝗡𝗚 𝗟𝗜𝗦𝗧\n» ✅ বর্তমানে কোনো সংরক্ষিত Join Request নেই।\n───────────────\n» 🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧", { reply_to_message_id: msg.message_id });
    }

    const key = `${msg.chat.id}:${msg.from.id}`;
    const header = `» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑\n───────────────\n» 📑 𝗣𝗘𝗡𝗗𝗜𝗡𝗚 ${type.toUpperCase()} 𝗟𝗜𝗦𝗧\n\n`;
    const rows = filtered.map(formatRequest);
    const footer = "\n\n───────────────\n» 📌 Approve: নম্বর লিখে রিপ্লাই দিন (যেমন: 1 2)\n» ❌ Reject: reject 1 2 লিখে রিপ্লাই দিন\n» বাতিল: c লিখে রিপ্লাই দিন\n» 🧚‍♀️𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧";
    const text = header + rows.join("\n") + footer;
    const sent = await bot.sendMessage(msg.chat.id, text, { reply_to_message_id: msg.message_id });
    sessions.set(key, { key, author: String(msg.from.id), items: filtered, messageId: sent.message_id });
  },

  onChat: async ({ bot, msg }) => {
    if (!msg || !msg.chat || !msg.from || !msg.reply_to_message || !msg.text) return;
    const key = `${msg.chat.id}:${msg.from.id}`;
    const session = sessions.get(key);
    if (!session || String(msg.from.id) !== session.author) return;
    if (msg.reply_to_message.message_id !== session.messageId) return;
    await processSelection(bot, msg, session, msg.text);
  }
};
