const PAGE_SIZE = 50;
const PICKER_SIZE = 50;

const GIF_URLS = [
  "https://i.imgur.com/Xw6JTfn.gif",
  "https://i.imgur.com/mW0yjZb.gif",
  "https://i.imgur.com/KQBcxOV.gif"
];

const CATEGORY_EMOJIS = {
  system: "⚙️", economy: "💰", moderation: "🛡️", fun: "🎮",
  general: "🌿", admin: "👑", media: "🎬", utility: "🧰",
  utilities: "🧰", game: "🎯", games: "🎮", others: "📁"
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
  if (!bot?.commands || typeof bot.commands.values !== "function") return [];
  return [...bot.commands.values()]
    .filter(command => command && (command.name || command.config?.name))
    .map(command => ({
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

function navigation(page, totalPages, mode) {
  const row = [];
  if (page > 0) row.push({ text: "⬅️ BACK", callback_data: `help:${mode}:${page - 1}` });
  row.push({ text: "🏠 HOME", callback_data: "help:menu:0" });
  if (page < totalPages - 1) row.push({ text: "➡️ NEXT", callback_data: `help:${mode}:${page + 1}` });
  return row;
}

function addCommandEntity(text, entities, line, commandName) {
  const offset = text.length + line.indexOf(`/${commandName}`);
  entities.push({ type: "bot_command", offset, length: commandName.length + 1 });
  return text + line + "\n";
}

function buildMenu(commands, page = 0) {
  const totalPages = Math.max(1, Math.ceil(commands.length / PAGE_SIZE));
  const current = Math.min(Math.max(0, page), totalPages - 1);
  const visible = commands.slice(current * PAGE_SIZE, (current + 1) * PAGE_SIZE);
  const groups = {};

  for (const command of visible) {
    (groups[command.category] ||= []).push(command);
  }

  let text = `╭━━━━━━━━━━━━━━━━━━━━╮
       🤖 ESB-BOT
       COMMAND MENU
╰━━━━━━━━━━━━━━━━━━━━╯
📚 TOTAL COMMANDS: ${commands.length}
━━━━━━━━━━━━━━━━━━━━\n\n`;
  const entities = [];

  for (const [category, items] of Object.entries(groups)) {
    const label = (category || "others").toUpperCase();
    text += `╭── ${label} ──╮\n`;
    for (const command of items) {
      const line = `│  ▫ /${command.name}`;
      text = addCommandEntity(text, entities, line, command.name);
    }
    text += `╰${"─".repeat(Math.min(26, Math.max(8, label.length + 8)))}╯\n\n`;
  }

  text += `━━━━━━━━━━━━━━━━━━━━
📄 PAGE ${current + 1} / ${totalPages}
Tap a blue command to run it.
👑 DEV: SIYAM-HASAN`;

  const keyboard = [
    [{ text: "/help2  •  ALL COMMANDS", callback_data: "help:help2:0" }],
    navigation(current, totalPages, "menu")
  ];

  return { text: text.slice(0, 4000), entities, reply_markup: { inline_keyboard: keyboard }, page: current };
}

function buildHelp2(commands, page = 0) {
  const totalPages = Math.max(1, Math.ceil(commands.length / PICKER_SIZE));
  const current = Math.min(Math.max(0, page), totalPages - 1);
  const visible = commands.slice(current * PICKER_SIZE, (current + 1) * PICKER_SIZE);

  let text = `╭━━━━━━━━━━━━━━━━━━━━╮
       📋 ALL COMMANDS
╰━━━━━━━━━━━━━━━━━━━━╯
\n`;
  const entities = [];

  visible.forEach((command, index) => {
    const number = String(current * PICKER_SIZE + index + 1).padStart(2, "0");
    const line = `├── ${number}. /${command.name}`;
    text = addCommandEntity(text, entities, line, command.name);
  });

  text += `\n╰━━━━━━━━━━━━━━━━━━━━╯
📄 PAGE ${current + 1} / ${totalPages}
Tap a blue command to run it.
👑 DEV: SIYAM-HASAN`;

  const keyboard = [
    [{ text: "🏠 HOME • MAIN MENU", callback_data: "help:menu:0" }],
    navigation(current, totalPages, "help2")
  ];

  return { text: text.slice(0, 4000), entities, reply_markup: { inline_keyboard: keyboard }, page: current };
}

function buildCommandInfo(command) {
  const aliases = Array.isArray(command.aliases) ? command.aliases.join(", ") : command.aliases;
  const usage = String(command.guide || command.name).replace(/\{pn\}/g, command.name);
  return `╭━━〔 🧩 ${fancyFont("COMMAND INFO")} 〕━━╮
✦ NAME: /${fancyFont(command.name)}
✦ ALIASES: ${aliases || "None"}
✦ CATEGORY: ${fancyFont(command.category.toUpperCase())}
✦ VERSION: v${command.version}
✦ AUTHOR: ${command.author}
━━━━━━━━━━━━━━━━━━
📌 USAGE
/${usage}

📝 DESCRIPTION
${command.description}`.slice(0, 1024);
}

async function sendHelp(bot, msg, commands) {
  const page = buildMenu(commands, 0);

  // Telegram animation captions are limited to 1024 characters, so keep
  // the full 50-command menu in its own editable text message.
  for (const gifUrl of GIF_URLS) {
    try {
      await bot.sendAnimation(msg.chat.id, gifUrl, {
        caption: "🤖 ESB-BOT • COMMAND MENU",
        reply_to_message_id: msg.message_id
      });
      break;
    } catch (error) {
      console.warn("[HELP GIF] Could not send:", gifUrl, error.message);
    }
  }

  return bot.sendMessage(msg.chat.id, page.text, {
    entities: page.entities,
    reply_to_message_id: msg.message_id,
    reply_markup: page.reply_markup
  });
}

module.exports = {
  name: "help",
  aliases: ["commands", "menu"],
  version: "6.5",
  author: "𝐒𝐈𝐘𝐀𝐌-𝐇𝗔𝗦𝗔𝗡",
  role: 0,
  category: "system",
  shortDescription: "Show all available commands",
  longDescription: "Telegram help menu with GIF caption, clickable command picker and pagination",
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
        reply_markup: { inline_keyboard: [[{ text: "⬅️ BACK TO HELP", callback_data: "help:menu:0" }]] }
      });
    }

    return sendHelp(bot, msg, commands);
  },

  onCallbackQuery: async (bot, query) => {
    if (!(query.data || "").startsWith("help:")) return;
    if (!query.message) {
      return bot.answerCallbackQuery(query.id, { text: "এই মেনুটি আর পাওয়া যাচ্ছে না।" });
    }

    const commands = getCommands(bot);
    const [, mode, pageText] = query.data.split(":");
    const pageNumber = Number(pageText || 0);

    if (!Number.isInteger(pageNumber) || pageNumber < 0) {
      return bot.answerCallbackQuery(query.id, { text: "Invalid page" });
    }

    let page;
    if (mode === "menu") page = buildMenu(commands, pageNumber);
    else if (mode === "help2") page = buildHelp2(commands, pageNumber);
    else return bot.answerCallbackQuery(query.id);

    try {
      const editOptions = {
        chat_id: query.message.chat.id,
        message_id: query.message.message_id,
        entities: page.entities,
        reply_markup: page.reply_markup
      };
      await bot.editMessageText(page.text, editOptions);
      return bot.answerCallbackQuery(query.id);
    } catch (error) {
      return bot.answerCallbackQuery(query.id, {
        text: String(error.message || "").includes("message is not modified")
          ? "এই মেনুটি ইতিমধ্যে খোলা আছে"
          : "মেনু পরিবর্তন করা যায়নি"
      });
    }
  }
};
