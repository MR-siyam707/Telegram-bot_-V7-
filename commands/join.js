const fs = require("fs");
const path = require("path");
const config = require("../config");

const VISIBLE_AUTHOR = "𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍";
const DATA_DIR = path.join(__dirname, "..", "data");
const GROUPS_FILE = path.join(DATA_DIR, "notification_groups.json");
const PAGE_SIZE = 25;
let designIndex = 0;

const ADMIN_IDS = new Set([
  String(config.ownerID || ""),
  ...((config.adminIDs || []).map(String))
].filter(Boolean));

function readGroups() {
  try {
    if (!fs.existsSync(GROUPS_FILE)) return {};
    const data = JSON.parse(fs.readFileSync(GROUPS_FILE, "utf8"));
    return data && typeof data === "object" && !Array.isArray(data) ? data : {};
  } catch (error) {
    console.error("[JOIN] Group list read error:", error.message);
    return {};
  }
}

function saveGroup(chat) {
  if (!chat || !["group", "supergroup"].includes(chat.type)) return;
  const groups = readGroups();
  groups[String(chat.id)] = {
    ...(groups[String(chat.id)] || {}),
    id: chat.id,
    title: chat.title || "Unknown Group",
    type: chat.type,
    lastSeen: Date.now()
  };
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(GROUPS_FILE, JSON.stringify(groups, null, 2), "utf8");
  } catch (error) {
    console.error("[JOIN] Group list save error:", error.message);
  }
}

function escapeHtml(value) {
  return String(value || "").replace(/[&<>"]/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;"
  }[char]));
}

function formatList(groups, design) {
  const names = groups.map((group, index) => {
    const title = escapeHtml(group.title || "Unknown Group");
    if (design === 0) return (index + 1) + ". " + title;
    if (design === 1) return "┃ " + (index + 1) + " ➤ " + title;
    if (design === 2) return "〔 " + (index + 1) + " 〕" + title;
    return "» " + (index + 1) + ". " + title;
  });
  const headers = [
    "📜 <b>𝐆𝐫𝐨𝐮𝐩 𝐋𝐢𝐬𝐭</b> 📜\n━━━━━━━━━━━━━━━━━",
    "╭─❖ <b>𝐕𝐈𝐏 𝐆𝐑𝐎𝐔𝐏 𝐋𝐈𝐒𝐓</b> ❖─╮",
    "┏❖💠 <b>𝐆𝐑𝐎𝐔𝐏 𝐏𝐀𝐍𝐄𝐋</b> 💠❖┓",
    "» 👑 <b>" + VISIBLE_AUTHOR + "</b> 👑\n───────────────\n» 📜 𝐆𝐑𝐎𝐔𝐏 𝐋𝐈𝐒𝐓:"
  ];
  const footers = [
    "━━━━━━━━━━━━━━━━━\n👉 যে গ্রুপে যেতে চান, নিচের বাটনে চাপ দিন।",
    "╰────────❖────────╯\n👑 " + VISIBLE_AUTHOR + " 👑\n🪬 নিচের বাটন থেকে গ্রুপ নির্বাচন করুন।",
    "┗━━❖━━━━━━━━━❖━━┛\n👑 " + VISIBLE_AUTHOR + " 👑\n👉 নিচের বাটনে গ্রুপ নির্বাচন করুন।",
    "───────────────\n» 🔢 নিচের বাটনে গ্রুপ নির্বাচন করুন!\n───────────────\n» 🧚‍♀️ ‿𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧"
  ];
  return headers[design] + "\n\n" + names.join("\n") + "\n\n" + footers[design];
}

async function isAllowedUser(bot, query) {
  const userId = String(query.from && query.from.id || "");
  if (ADMIN_IDS.has(userId)) return true;
  const chat = query.message && query.message.chat;
  if (!chat || !["group", "supergroup"].includes(chat.type)) return false;
  try {
    const member = await bot.getChatMember(chat.id, query.from.id);
    return member.status === "creator" || member.status === "administrator";
  } catch (_) {
    return false;
  }
}

module.exports = {
  name: "join",
  version: "1.2.0",
  author: VISIBLE_AUTHOR,
  countDown: 5,
  role: 2,
  shortDescription: "List known groups and get an invite link",
  category: "system",
  guide: "/join",

  onChat: async ({ msg }) => {
    if (msg && msg.chat) saveGroup(msg.chat);
  },

  execute: async (bot, msg) => {
    const groups = Object.values(readGroups())
      .filter(group => group && group.id !== undefined)
      .sort((a, b) => (b.lastSeen || 0) - (a.lastSeen || 0))
      .slice(0, PAGE_SIZE);

    if (!groups.length) {
      return bot.sendMessage(msg.chat.id,
        "» 👑 " + VISIBLE_AUTHOR + " 👑\n───────────────\n» ❌ বটের কোনো পরিচিত গ্রুপ পাওয়া যায়নি!\n» ☠️ বটকে গ্রুপে যুক্ত করে সেখানে মেসেজ দিন।\n───────────────\n» 🧚‍♀️ ‿𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧",
        { reply_to_message_id: msg.message_id }
      );
    }

    const design = designIndex;
    designIndex = (designIndex + 1) % 4;
    const keyboard = groups.map((group, index) => [{
      text: (index + 1) + ". " + String(group.title || "Unknown Group").slice(0, 45),
      callback_data: "join_group:" + String(group.id)
    }]);

    return bot.sendMessage(msg.chat.id, formatList(groups, design), {
      parse_mode: "HTML",
      reply_to_message_id: msg.message_id,
      reply_markup: { inline_keyboard: keyboard },
      disable_web_page_preview: true
    });
  },

  onCallbackQuery: async (bot, query) => {
    const data = String(query.data || "");
    if (!data.startsWith("join_group:")) return;

    if (!await isAllowedUser(bot, query)) {
      return bot.answerCallbackQuery(query.id, {
        text: "❌ এই বাটনটি শুধু অ্যাডমিন ব্যবহার করতে পারবেন।",
        show_alert: true
      });
    }

    const targetId = data.slice("join_group:".length);
    if (!/^-?\d+$/.test(targetId)) {
      return bot.answerCallbackQuery(query.id, { text: "ভুল গ্রুপ আইডি।", show_alert: true });
    }

    const groups = readGroups();
    const target = groups[targetId];
    if (!target) {
      return bot.answerCallbackQuery(query.id, {
        text: "এই গ্রুপটি তালিকায় পাওয়া যায়নি। /join আবার দিন।",
        show_alert: true
      });
    }

    try {
      const invite = await bot.createChatInviteLink(target.id, {
        name: "Join command invite"
      });
      await bot.answerCallbackQuery(query.id, { text: "ইনভাইট লিংক তৈরি হয়েছে।" });
      return bot.sendMessage(query.message.chat.id,
        "» 👑 " + VISIBLE_AUTHOR + " 👑\n───────────────\n» ✅ গ্রুপ: " +
        escapeHtml(target.title || "Unknown Group") +
        "\n» 🔗 <a href=\"" + escapeHtml(invite.invite_link) + "\">এখানে চাপ দিয়ে গ্রুপে যোগ দিন</a>" +
        "\n───────────────\n» ℹ️ লিংক দিয়ে নিজে Join Request/Join করতে হবে।",
        {
          parse_mode: "HTML",
          reply_to_message_id: query.message.message_id,
          disable_web_page_preview: true
        }
      );
    } catch (error) {
      console.warn("[JOIN] Invite link creation failed:", error.message || error);
      await bot.answerCallbackQuery(query.id, {
        text: "❌ ইনভাইট লিংক তৈরি হয়নি। বট ওই গ্রুপে Admin এবং Invite Users permission পেয়েছে কি না দেখুন।",
        show_alert: true
      });
    }
  }
};
