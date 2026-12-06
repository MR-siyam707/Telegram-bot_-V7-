const PAGE_SIZE = 18;

const GIF_URLS = [
  "https://i.imgur.com/Xw6JTfn.gif",
  "https://i.imgur.com/mW0yjZb.gif",
  "https://i.imgur.com/KQBcxOV.gif"
];

const CATEGORY_EMOJIS = {
  system: "⚙️",
  economy: "💰",
  moderation: "🛡️",
  fun: "🎮",
  general: "🌿",
  admin: "👑",
  media: "🎬",
  utility: "🧰",
  utilities: "🧰",
  game: "🎯",
  games: "🎮",
  others: "📁"
};

function fancyFont(value = "") {
  const map = {
    A:"𝐀",B:"𝐁",C:"𝐂",D:"𝐃",E:"𝐄",F:"𝐅",G:"𝐆",H:"𝐇",
    I:"𝐈",J:"𝐉",K:"𝐊",L:"𝐋",M:"𝐌",N:"𝐍",O:"𝐎",P:"𝐏",
    Q:"𝐐",R:"𝐑",S:"𝐒",T:"𝐓",U:"𝐔",V:"𝐕",W:"𝐖",X:"𝐗",
    Y:"𝐘",Z:"𝐙",a:"𝐚",b:"𝐛",c:"𝐜",d:"𝐝",e:"𝐞",f:"𝐟",
    g:"𝐠",h:"𝐡",i:"𝐢",j:"𝐣",k:"𝐤",l:"𝐥",m:"𝐦",n:"𝐧",
    o:"𝐨",p:"𝐩",q:"𝐪",r:"𝐫",s:"𝐬",t:"𝐭",u:"𝐮",v:"𝐯",
    w:"𝐰",x:"𝐱",y:"𝐲",z:"𝐳"
  };
  return String(value).replace(/[A-Za-z]/g, char => map[char] || char);
}

function getCommands(bot) {
  if (!bot || !bot.commands || typeof bot.commands.values !== "function") return [];

  return [...bot.commands.values()]
    .filter(command => command && (command.name || command.config?.name))
    .map(command => ({
      module: command,
      name: String(command.name || command.config.name).toLowerCase(),
      aliases: command.aliases || command.config?.aliases || [],
      category: String(command.category || command.config?.category || "others").toLowerCase(),
      description: command.longDescription || command.shortDescription ||
        command.config?.longDescription || command.config?.shortDescription || "No description available",
      guide: command.guide || command.config?.guide || command.name || command.config?.name,
      version: command.version || command.config?.version || "1.0",
      author: command.author || command.config?.author || "Unknown"
    }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

function buildPage(commands, page) {
  const totalPages = Math.max(1, Math.ceil(commands.length / PAGE_SIZE));
  const currentPage = Math.min(Math.max(0, page), totalPages - 1);
  const start = currentPage * PAGE_SIZE;
  const visible = commands.slice(start, start + PAGE_SIZE);

  const categories = {};
  for (const command of visible) {
    if (!categories[command.category]) categories[command.category] = [];
    categories[command.category].push(command);
  }

  let text = `╭━━━〔 📜 ${fancyFont("COMMAND HUB")} 〕━━━╮\n`;
  text += `┃  🤖 𝗘𝗦𝗕-𝗕𝗢𝗧  •  ${commands.length} COMMANDS\n`;
  text += `╰━━━━━━━━━━━━━━━━━━━━━━╯\n`;

  for (const [category, items] of Object.entries(categories)) {
    const emoji = CATEGORY_EMOJIS[category] || "📁";
    text += `\n${emoji} 『 ${fancyFont(category.toUpperCase())} 』 • ${items.length}\n`;
    for (const item of items) {
      text += `  ├➤ /${fancyFont(item.name)}\n`;
    }
  }

  text += `\n━━━━━━━━━━━━━━━━━━━━━━\n`;
  text += `📄 PAGE: ${currentPage + 1}/${totalPages}\n`;
  text += `💡 /help <command> — command details\n`;
  text += `👑 DEV: 𝐒𝐈𝐘𝐀𝐌-𝐇𝗔𝗦𝗔𝗡`;

  const buttons = [];
  const nav = [];
  if (currentPage > 0) nav.push({ text: "⬅️ BACK", callback_data: `help:page:${currentPage - 1}` });
  nav.push({ text: "🏠 HOME", callback_data: "help:page:0" });
  if (currentPage < totalPages - 1) nav.push({ text: "➡️ NEXT", callback_data: `help:page:${currentPage + 1}` });
  buttons.push(nav);

  return {
    text,
    reply_markup: { inline_keyboard: buttons },
    page: currentPage
  };
}

function buildCommandInfo(command) {
  const aliases = Array.isArray(command.aliases) ? command.aliases.join(", ") : command.aliases;
  const usage = String(command.guide || command.name).replace(/\{pn\}/g, command.name);

  return `╭━━━〔 🧩 ${fancyFont("COMMAND INFO")} 〕━━━╮
┃ ✦ 𝗡𝗔𝗠𝗘: /${fancyFont(command.name)}
┃ ✦ 𝗔𝗟𝗜𝗔𝗦𝗘𝗦: ${aliases || "None"}
┃ ✦ 𝗖𝗔𝗧𝗘𝗚𝗢𝗥𝗬: ${fancyFont(command.category.toUpperCase())}
┃ ✦ 𝗩𝗘𝗥𝗦𝗜𝗢𝗡: v${command.version}
┃ ✦ 𝗔𝗨𝗧𝗛𝗢𝗥: ${command.author}
╰━━━━━━━━━━━━━━━━━━━━━━╯

📌 𝗨𝗦𝗔𝗚𝗘
/${usage}

📝 𝗗𝗘𝗦𝗖𝗥𝗜𝗣𝗧𝗜𝗢𝗡
${command.description}`;
}

async function sendHelp(bot, msg, commands) {
  const chatId = msg.chat.id;
  const page = buildPage(commands, 0);

  // Try each GIF in order. A failed or expired URL will not stop the help menu.
  for (const gifUrl of GIF_URLS) {
    try {
      await bot.sendAnimation(chatId, gifUrl, {
        reply_to_message_id: msg.message_id
      });
      break;
    } catch (error) {
      console.warn("[HELP GIF] Could not send:", gifUrl, error.message);
    }
  }

  return bot.sendMessage(chatId, page.text, {
    reply_to_message_id: msg.message_id,
    reply_markup: page.reply_markup
  });
}

module.exports = {
  name: "help",
  aliases: ["commands", "menu"],
  version: "6.4",
  author: "𝐒𝐈𝐘𝐀𝐌-𝐇𝗔𝗦𝗔𝗡",
  role: 0,
  category: "system",
  shortDescription: "Show all available commands",
  longDescription: "Displays commands by category with GIF, pagination and command details",
  guide: "help [command name]",

  execute: async (bot, msg, args = []) => {
    const commands = getCommands(bot);
    if (!commands.length) {
      return bot.sendMessage(msg.chat.id, "⚠️ কোনো কমান্ড পাওয়া যায়নি।", {
        reply_to_message_id: msg.message_id
      });
    }

    if (args[0]) {
      const requested = String(args[0]).toLowerCase();
      const command = commands.find(item =>
        item.name === requested ||
        (Array.isArray(item.aliases) && item.aliases.some(alias => String(alias).toLowerCase() === requested))
      );

      if (!command) {
        return bot.sendMessage(msg.chat.id,
          `❌ Command "${requested}" পাওয়া যায়নি।\n➤ সব কমান্ড দেখতে /help লিখো।`,
          { reply_to_message_id: msg.message_id }
        );
      }

      return bot.sendMessage(msg.chat.id, buildCommandInfo(command), {
        reply_to_message_id: msg.message_id,
        reply_markup: {
          inline_keyboard: [[{ text: "⬅️ BACK TO HELP", callback_data: "help:page:0" }]]
        }
      });
    }

    return sendHelp(bot, msg, commands);
  },

  onCallbackQuery: async (bot, query) => {
    const data = query.data || "";
    if (!data.startsWith("help:")) return;

    if (!query.message) {
      return bot.answerCallbackQuery(query.id, { text: "এই মেনুটি আর পাওয়া যাচ্ছে না।" });
    }

    const commands = getCommands(bot);
    const parts = data.split(":");

    if (parts[1] === "page") {
      const pageNumber = Number(parts[2]);
      if (!Number.isInteger(pageNumber) || pageNumber < 0) {
        return bot.answerCallbackQuery(query.id, { text: "Invalid page" });
      }

      const page = buildPage(commands, pageNumber);
      try {
        await bot.editMessageText(page.text, {
          chat_id: query.message.chat.id,
          message_id: query.message.message_id,
          reply_markup: page.reply_markup
        });
        return bot.answerCallbackQuery(query.id);
      } catch (error) {
        return bot.answerCallbackQuery(query.id, {
          text: String(error.message || "").includes("message is not modified")
            ? "এই পেজটি ইতিমধ্যে খোলা আছে"
            : "পেজ পরিবর্তন করা যায়নি"
        });
      }
    }

    return bot.answerCallbackQuery(query.id);
  }
};
