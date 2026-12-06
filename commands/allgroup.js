const fs = require("fs");
const path = require("path");
const config = require("../config");

const DATA_DIR = path.join(__dirname, "..", "data");
const GROUPS_FILE = path.join(DATA_DIR, "notification_groups.json");
const ADMIN_IDS = new Set([
  String(config.ownerID || ""),
  ...((config.adminIDs || []).map(String))
].filter(Boolean));
const sessions = new Map();
const PAGE_SIZE = 30;

function readGroups() {
  try {
    if (!fs.existsSync(GROUPS_FILE)) return {};
    const value = JSON.parse(fs.readFileSync(GROUPS_FILE, "utf8"));
    return value && typeof value === "object" && !Array.isArray(value) ? value : {};
  } catch (error) {
    console.error("[ALLGROUP] Read error:", error.message);
    return {};
  }
}

function saveGroups(groups) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(GROUPS_FILE, JSON.stringify(groups, null, 2), "utf8");
}

function isAdmin(id) {
  return ADMIN_IDS.has(String(id));
}

function clean(value) {
  return String(value || "").replace(/[\r\n]/g, " ").slice(0, 100);
}

module.exports = {
  name: "allgroup",
  aliases: ["allgc"],
  version: "3.0.0",
  author: "亗 SIYAM HASAN 亗",
  role: 2,
  category: "admin",
  shortDescription: "List known Telegram groups and manage bot membership",
  longDescription: "Shows real Telegram group titles and offers leave or invite-link actions.",
  guide: "/allgroup — then reply: out 1 | add 1",

  onChat: async ({ msg }) => {
    if (!msg || !msg.chat || !["group", "supergroup"].includes(msg.chat.type)) return;
    const groups = readGroups();
    const key = String(msg.chat.id);
    const previous = groups[key] || {};
    groups[key] = {
      ...previous,
      id: msg.chat.id,
      title: msg.chat.title || previous.title || "Telegram Group",
      type: msg.chat.type,
      lastSeen: Date.now()
    };
    try { saveGroups(groups); } catch (error) {
      console.error("[ALLGROUP] Save error:", error.message);
    }

    if (!msg.from || !msg.reply_to_message || !msg.text) return;
    const sessionKey = String(msg.chat.id) + ":" + String(msg.reply_to_message.message_id);
    const session = sessions.get(sessionKey);
    if (!session || String(msg.from.id) !== session.author) return;

    const parts = msg.text.trim().split(/\s+/);
    const action = (parts[0] || "").toLowerCase();
    const number = Number(parts[1]);
    if (!["out", "add"].includes(action) || !Number.isInteger(number) || number < 1 || number > session.groups.length) {
      return;
    }
    const target = session.groups[number - 1];

    try {
      if (action === "out") {
        await bot.leaveChat(target.id);
        const stored = readGroups();
        delete stored[String(target.id)];
        saveGroups(stored);
        sessions.delete(sessionKey);
        return bot.sendMessage(msg.chat.id,
          "╔════════════════════╗\n┃ ✅ 𝗟𝗘𝗔𝗩𝗘 𝗦𝗨𝗖𝗖𝗘𝗦𝗦\n┃ 🏷 " + clean(target.title) + "\n┃ 🆔 " + target.id + "\n╚════════════════════╝",
          { reply_to_message_id: msg.message_id }
        );
      }

      const me = await bot.getMe();
      const member = await bot.getChatMember(target.id, me.id);
      if (!["administrator", "creator"].includes(member.status)) {
        return bot.sendMessage(msg.chat.id,
          "❌ Invite Link তৈরি করতে বটকে ওই গ্রুপে Admin করতে হবে।",
          { reply_to_message_id: msg.message_id }
        );
      }
      const invite = await bot.createChatInviteLink(target.id, { name: "AllGroup admin invite" });
      sessions.delete(sessionKey);
      return bot.sendMessage(msg.chat.id,
        "╔════════════════════╗\n┃ ✅ 𝗜𝗡𝗩𝗜𝗧𝗘 𝗟𝗜𝗡𝗞 𝗥𝗘𝗔𝗗𝗬\n┃ 🏷 " + clean(target.title) + "\n┃ 🆔 " + target.id +
        "\n╚════════════════════╝\n\n" + invite.invite_link +
        "\n\nℹ️ Telegram Bot API দিয়ে বট কাউকে জোর করে গ্রুপে Add করতে পারে না। এই লিংক দিয়ে নিজে Join করতে হবে।",
        { reply_to_message_id: msg.message_id, disable_web_page_preview: true }
      );
    } catch (error) {
      return bot.sendMessage(msg.chat.id,
        "❌ অপারেশন ব্যর্থ: " + clean(error.message) +
        "\nসম্ভবত বটের Admin/permission নেই, অথবা গ্রুপটি আর অ্যাক্সেসযোগ্য নয়।",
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

    const stored = readGroups();
    const candidates = Object.values(stored)
      .filter(item => item && item.id !== undefined)
      .sort((a, b) => (b.lastSeen || 0) - (a.lastSeen || 0))
      .slice(0, PAGE_SIZE);

    if (!candidates.length) {
      return bot.sendMessage(msg.chat.id,
        "» ❌ এখনো কোনো পরিচিত Telegram Group পাওয়া যায়নি।\n» বটকে গ্রুপে যুক্ত করে সেখানে একটি মেসেজ পাঠান।",
        { reply_to_message_id: msg.message_id }
      );
    }

    const liveGroups = [];
    const stale = [];
    for (const item of candidates) {
      try {
        const chat = await bot.getChat(item.id);
        const me = await bot.getMe();
        const member = await bot.getChatMember(item.id, me.id);
        if (["left", "kicked"].includes(member.status)) {
          stale.push(String(item.id));
          continue;
        }
        liveGroups.push({
          id: item.id,
          title: chat.title || item.title || "Telegram Group",
          type: chat.type || item.type || "supergroup",
          members: typeof chat.member_count === "number" ? chat.member_count : null
        });
        stored[String(item.id)] = {
          ...item,
          id: item.id,
          title: chat.title || item.title || "Telegram Group",
          type: chat.type || item.type,
          lastSeen: item.lastSeen || Date.now()
        };
      } catch (error) {
        // Keep inaccessible records out of the live list; Telegram may hide details.
        stale.push(String(item.id));
      }
    }

    for (const id of stale) delete stored[id];
    try { saveGroups(stored); } catch (error) {
      console.error("[ALLGROUP] Refresh save error:", error.message);
    }

    if (!liveGroups.length) {
      return bot.sendMessage(msg.chat.id,
        "❌ বট বর্তমানে কোনো সংরক্ষিত গ্রুপে অ্যাক্সেস পাচ্ছে না।",
        { reply_to_message_id: msg.message_id }
      );
    }

    const lines = liveGroups.map((group, index) =>
      "┃ 💎 " + (index + 1) + " ➤ " + clean(group.title) +
      "\n┃ 🆔 𝐆𝐂 𝐈𝐃 ➤ " + group.id +
      "\n┃ 👥 𝐌𝐄𝐌𝐁𝐄𝐑 ➤ " + (group.members === null ? "তথ্য পাওয়া যায়নি" : group.members) +
      "\n┃ 📌 " + group.type + "\n┃"
    );
    const text =
      "╔𝐑𝐎𝐘𝐀𝐋 𝐓𝐄𝐋𝐄𝐆𝐑𝐀𝐌 𝐆𝐑𝐎𝐔𝐏 𝐏𝐀𝐍𝐄𝐋╗\n" +
      "┃ 👑 𝆠፝𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑\n╠═══════════════╣\n" +
      lines.join("\n") +
      "\n╠═══════════════╣\n┃ 𝗥𝗘𝗣𝗟𝗬 𝗖𝗢𝗡𝗧𝗥𝗢𝗟\n┃ 🚪 out 1  — বটকে নির্বাচিত গ্রুপ থেকে বের করবে\n┃ ➕ add 2  — Join করার Invite Link তৈরি করবে\n┃\n┃ ⚠️ শুধু Owner/Admin এই তালিকা নিয়ন্ত্রণ করতে পারবেন\n╚══════════════════════╝";

    const sent = await bot.sendMessage(msg.chat.id, text, {
      reply_to_message_id: msg.message_id,
      disable_web_page_preview: true
    });
    sessions.set(String(msg.chat.id) + ":" + String(sent.message_id), {
      author: String(msg.from.id),
      groups: liveGroups
    });
    return sent;
  }
};
