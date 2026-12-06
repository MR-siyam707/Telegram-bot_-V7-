const config = require("../config");

// One random reaction is selected from this 200-emoji pool per message.
const REACTION_EMOJIS = ["😀","😃","😄","😁","😆","😅","😂","🙂","🙃","😉","😊","😇","🥰","😍","🤩","😘","😗","☺️","😚","😙","🥲","😋","😛","😜","🤪","😝","🤑","🤗","🤭","🫢","🫣","🤫","🤔","🫡","🤐","🤨","😐","😑","😶","🫥","😏","😒","🙄","😬","🤥","😌","😔","😪","🤤","😴","😷","🤒","🤕","🤢","🤮","🤧","🥵","🥶","🥴","😵","🤯","🤠","🥳","🥸","😎","🤓","🧐","😕","🫤","😟","🙁","☹️","😮","😯","😲","😳","🥺","😦","😧","😨","😰","😥","😢","😭","😱","😖","😣","😞","😓","😩","😫","🥱","😤","😡","😠","🤬","😈","👿","💀","☠️","💩","🤡","👹","👺","👻","👽","👾","🤖","🎃","😺","😸","😹","😻","😼","😽","🙀","😿","😾","🫶","🤲","👐","🙌","👏","🙏","🤝","👍","👎","👊","✊","🤛","🤜","🤞","✌️","🤟","🤘","👌","🤌","🤏","🫳","🫴","👈","👉","👆","🖕","👇","☝️","✋","🤚","🖐️","🖖","👋","🤙","💪","🦾","🦿","🦵","🦶","👂","🦻","👃","🧠","🫀","🫁","🦷","🦴","👀","👁️","👅","👄","💋","🩸","❤️","🧡","💛","💚","💙","💜","🤎","🖤","🤍","💔","❤️‍🔥","❤️‍🩹","💖","💗","💓","💞","💕","💘","💝","💟","❣️","💌","💢","💥","💫","💦","💨","🕳️","💣"];
const ROYAL_EMOJIS = ["👑","💎","🏆","🌟","✨","🔥","❤️","💖","🦁","🥇","🚀","🎖️","🫡","🪄","⚜️","🏅","💫"];
const ADMIN_IDS = new Set([String(config.ownerID || ""), ...((config.adminIDs || []).map(String))].filter(Boolean));
const chatReactionCache = new Map();
const memberRoleCache = new Map();
const lastReactionByChat = new Map();
const errorLogAt = new Map();
const CACHE_TTL = 10 * 60 * 1000;
const MEMBER_CACHE_TTL = 5 * 60 * 1000;

function pickDifferent(list, chatId) {
  if (!list.length) return null;
  const key = String(chatId);
  const previous = lastReactionByChat.get(key);
  const choices = list.length > 1 ? list.filter(item => item !== previous) : list;
  const selected = choices[Math.floor(Math.random() * choices.length)];
  lastReactionByChat.set(key, selected);
  return selected;
}

async function getAllowedReactions(bot, chat) {
  if (chat.type === "private") return REACTION_EMOJIS;
  const key = String(chat.id);
  const cached = chatReactionCache.get(key);
  if (cached && Date.now() - cached.time < CACHE_TTL) return cached.emojis;
  try {
    const fullChat = await bot.getChat(chat.id);
    const available = Array.isArray(fullChat.available_reactions)
      ? fullChat.available_reactions.filter(item => item && item.type === "emoji" && item.emoji).map(item => item.emoji)
      : REACTION_EMOJIS;
    chatReactionCache.set(key, { emojis: available, time: Date.now() });
    return available;
  } catch (error) {
    return REACTION_EMOJIS;
  }
}

async function isAdminMessage(bot, msg) {
  const userId = msg.from && String(msg.from.id);
  if (!userId) return false;
  if (ADMIN_IDS.has(userId)) return true;
  if (!["group", "supergroup"].includes(msg.chat.type)) return false;
  const key = String(msg.chat.id) + ":" + userId;
  const cached = memberRoleCache.get(key);
  if (cached && Date.now() - cached.time < MEMBER_CACHE_TTL) return cached.isAdmin;
  try {
    const member = await bot.getChatMember(msg.chat.id, msg.from.id);
    const isAdmin = member.status === "creator" || member.status === "administrator";
    memberRoleCache.set(key, { isAdmin, time: Date.now() });
    return isAdmin;
  } catch (error) {
    return false;
  }
}

async function setReaction(bot, chatId, messageId, emoji) {
  const reaction = [{ type: "emoji", emoji }];
  if (typeof bot.setMessageReaction === "function") return bot.setMessageReaction(chatId, messageId, reaction);
  if (typeof bot._request === "function") {
    return bot._request("setMessageReaction", { form: { chat_id: chatId, message_id: messageId, reaction: JSON.stringify(reaction) } });
  }
  throw new Error("setMessageReaction is not available in this Telegram library version");
}

function logReactionError(chatId, error) {
  const key = String(chatId);
  const now = Date.now();
  if (now - (errorLogAt.get(key) || 0) < 60000) return;
  errorLogAt.set(key, now);
  console.warn("[AUTO REACT]", error.message || error);
}

module.exports = {
  name: "autoreact",
  version: "1.0.0",
  author: "SIYAM-HASAN",
  category: "system",
  shortDescription: "Automatically react to incoming messages",
  longDescription: "Adds random emoji reactions, with a separate royal emoji pool for administrators.",
  guide: "autoreact",
  execute: async (bot, msg) => bot.sendMessage(msg.chat.id, "✨ Auto React চালু আছে।", { reply_to_message_id: msg.message_id }),
  onChat: async ({ bot, msg }) => {
    if (!msg || !msg.chat || !msg.message_id || !msg.from || msg.from.is_bot) return;
    if (msg.new_chat_members || msg.left_chat_member || msg.group_chat_created || msg.supergroup_chat_created || msg.channel_chat_created || msg.pinned_message) return;
    try {
      const isAdmin = await isAdminMessage(bot, msg);
      const allowed = await getAllowedReactions(bot, msg.chat);
      if (!allowed.length) return;
      const preferred = isAdmin ? ROYAL_EMOJIS : REACTION_EMOJIS;
      const available = preferred.filter(emoji => allowed.includes(emoji));
      const emoji = pickDifferent(available.length ? available : allowed, msg.chat.id);
      if (emoji) await setReaction(bot, msg.chat.id, msg.message_id, emoji);
    } catch (error) {
      logReactionError(msg.chat.id, error);
    }
  }
};
