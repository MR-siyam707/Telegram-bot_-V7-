const fs = require("fs");
const path = require("path");
const config = require("../config");

const VISIBLE_AUTHOR = "𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍";
const DATA_DIR = path.join(__dirname, "..", "data");
const GROUPS_FILE = path.join(DATA_DIR, "notification_groups.json");
const PAGE_SIZE = 25;
const replySessions = new Map();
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

function isAdmin(userId) {
  return ADMIN_IDS.has(String(userId));
}

function makeList(groups, design) {
  const rows = groups.map((group, index) => {
    const title = String(group.title || "Unknown Group").replace(/[\r\n]/g, " ");
    if (design === 0) return (index + 1) + ". " + title;
    if (design === 1) return "┃ " + (index + 1) + " ➤ " + title;
    if (design === 2) return "〔 " + (index + 1) + " 〕" + title;
    return "» " + (index + 1) + ". " + title;
  });
  const headers = [
    "📜 𝐆𝐫𝐨𝐮𝐩 𝐋𝐢𝐬𝐭 📜\n━━━━━━━━━━━━━━━━━",
    "╭─❖ 𝐕𝐈𝐏 𝐆𝐑𝐎𝐔𝐏 𝐋𝐈𝐒𝐓 ❖─╮",
    "┏❖💠 𝐆𝐑𝐎𝐔𝐏 𝐏𝐀𝐍𝐄𝐋 💠❖┓",
    "» 👑 " + VISIBLE_AUTHOR + " 👑\n───────────────\n» 📜 𝐆𝐑𝐎𝐔𝐏 𝐋𝐈𝐒𝐓:"
  ];
  const footers = [
    "━━━━━━━━━━━━━━━━━\n👉 যে গ্রুপে যেতে চান, এই মেসেজে সেই সিরিয়াল নম্বর দিয়ে Reply দিন।",
    "╰────────❖────────╯\n👑 " + VISIBLE_AUTHOR + " 👑\n🪬 পছন্দের সিরিয়াল নম্বর দিয়ে এই মেসেজে Reply দিন।",
    "┗━━❖━━━━━━━━━❖━━┛\n👉 গ্রুপ নির্বাচন করতে সিরিয়াল নম্বর দিয়ে Reply দিন।",
    "───────────────\n» 🔢 সিরিয়াল নম্বর দিয়ে Reply দিন!\n───────────────\n» 🧚‍♀️ ‿𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧"
  ];
  return headers[design] + "\n\n" + rows.join("\n") + "\n\n" + footers[design];
}

module.exports = {
  name: "join",
  version: "1.3.0",
  author: VISIBLE_AUTHOR,
  countDown: 5,
  role: 2,
  shortDescription: "Show known groups and join using a reply selection",
  category: "system",
  guide: "/join — তারপর গ্রুপের সিরিয়াল নম্বর দিয়ে Reply দিন",

  onChat: async ({ bot, msg }) => {
    if (!msg || !msg.chat) return;
    saveGroup(msg.chat);

    const replied = msg.reply_to_message;
    if (!replied || !msg.text || !/^\d+$/.test(msg.text.trim())) return;
    const session = replySessions.get(String(msg.chat.id) + ":" + String(replied.message_id));
    if (!session) return;

    if (String(msg.from && msg.from.id) !== String(session.author)) {
      return bot.sendMessage(msg.chat.id, "❌ এই Join তালিকাটি যিনি দিয়েছেন, শুধু তিনিই সিরিয়াল নির্বাচন করতে পারবেন।", {
        reply_to_message_id: msg.message_id
      });
    }
    if (!isAdmin(msg.from && msg.from.id)) {
      return bot.sendMessage(msg.chat.id, "❌ শুধু বটের Owner/Admin এই কমান্ড ব্যবহার করতে পারবেন।", {
        reply_to_message_id: msg.message_id
      });
    }

    const index = Number(msg.text.trim()) - 1;
    const target = session.groups[index];
    if (!Number.isInteger(index) || index < 0 || !target) {
      return bot.sendMessage(msg.chat.id, "❌ ভুল সিরিয়াল নম্বর! তালিকার মধ্যে থাকা সঠিক নম্বর দিয়ে Reply দিন।", {
        reply_to_message_id: msg.message_id
      });
    }

    try {
      const invite = await bot.createChatInviteLink(target.id, {
        name: "Join command invite"
      });
      return bot.sendMessage(msg.chat.id,
        "» 👑 " + VISIBLE_AUTHOR + " 👑\n───────────────\n» ✅ নির্বাচিত গ্রুপ: " +
        String(target.title || "Unknown Group") +
        "\n» 🔗 গ্রুপে Join করতে এই লিংকে চাপ দিন:\n" + invite.invite_link +
        "\n───────────────\n» ℹ️ Telegram-এ বট নিজে থেকে আপনার অ্যাকাউন্টকে অন্য গ্রুপে Add করতে পারে না। লিংকটি খুলে আপনাকেই Join/Request করতে হবে।",
        { reply_to_message_id: msg.message_id, disable_web_page_preview: true }
      );
    } catch (error) {
      console.warn("[JOIN] Invite link creation failed:", error.message || error);
      return bot.sendMessage(msg.chat.id,
        "❌ ইনভাইট লিংক তৈরি করা যায়নি। বটকে ওই গ্রুপে Admin করুন এবং Invite Users permission দিন।",
        { reply_to_message_id: msg.message_id }
      );
    }
  },

  execute: async (bot, msg) => {
    if (!isAdmin(msg.from && msg.from.id)) {
      return bot.sendMessage(msg.chat.id, "❌ শুধু Owner/Admin এই কমান্ড ব্যবহার করতে পারবেন।", {
        reply_to_message_id: msg.message_id
      });
    }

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
    const sent = await bot.sendMessage(msg.chat.id, makeList(groups, design), {
      reply_to_message_id: msg.message_id,
      disable_web_page_preview: true
    });

    replySessions.set(String(msg.chat.id) + ":" + String(sent.message_id), {
      author: String(msg.from.id),
      groups
    });
    return sent;
  }
};
