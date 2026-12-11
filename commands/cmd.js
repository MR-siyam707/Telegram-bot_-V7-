const os = require("os");
const { execFileSync } = require("child_process");
const { randomUUID } = require("crypto");
const fs = require("fs-extra");
const path = require("path");
const config = require("../config");
const loadCommandModule = require("../utils/loadCommandModule");

const COMMANDS_DIR = __dirname;
const pendingInstalls = new Map();
const MAX_CODE_BYTES = 512 * 1024;
const INSTALL_TTL = 5 * 60 * 1000;

function repairKnownTemplateLiteralTypos(source) {
  let code = String(source || "");

  // Repair the exact malformed ternary interpolation found in the install log.
  code = code.replace(/(^[ \\t]*\\?[ \\t]*)@(\\$\\{[^}\\r\\n]+\\})/gm, "$1`@$2`");

  // Repair an unquoted rgba() value only when it contains template interpolation.
  code = code.replace(/(^[ \\t]*[\\w$.]+[ \\t]*=[ \\t]*)rgba\\(([^;\\r\\n]*\\$\\{[^}\\r\\n]+\\}[^;\\r\\n]*)\\)([ \\t]*;[ \\t]*)$/gm, "$1`rgba($2)`$3");

  return code;
}

function safeFileName(value) {
  const input = String(value || "").trim();
  const name = path.basename(input);
  if (name !== input || !/^[a-zA-Z0-9_-]{1,70}\.js$/i.test(name)) throw new Error("সঠিক .js ফাইলের নাম দিন।");
  return name;
}

function validateSyntax(code) {
  if (!code || !String(code).trim()) throw new Error("JavaScript code খালি।");
  if (Buffer.byteLength(code, "utf8") > MAX_CODE_BYTES) throw new Error("ফাইল 512 KB-এর বেশি।");
  const isDefaultExport = /^\s*export\s+default\b/m.test(code);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "tg-cmd-check-"));
  const temp = path.join(dir, isDefaultExport ? "check.mjs" : "check.cjs");
  try {
    fs.writeFileSync(temp, code, "utf8");
    execFileSync(process.execPath, ["--check", temp], { stdio: "pipe", timeout: 12000 });
  } catch (error) {
    throw new Error("JavaScript syntax check failed:\n" + String(error.stderr || error.stdout || error.message));
  } finally {
    fs.removeSync(dir);
  }
}
function extractInlineCode(msg, fileName) {
  const text = String(msg.text || msg.caption || "");
  const index = text.indexOf(fileName);
  if (index < 0) return "";
  return text.slice(index + fileName.length).replace(/^\s+/, "").replace(/^```(?:js|javascript)?\s*/i, "").replace(/\s*```$/, "").trim();
}

function commitInstall(bot, fileName, code) {
  code = repairKnownTemplateLiteralTypos(code);
  const target = path.join(COMMANDS_DIR, fileName);
  const liveRoot = path.join(__dirname, "..", "data", "live-commands");
  const activeDir = path.join(liveRoot, "active");
  const activeTarget = path.join(activeDir, fileName);
  const backupDir = path.join(liveRoot, "backups");

  validateSyntax(code);
  fs.ensureDirSync(COMMANDS_DIR);
  fs.ensureDirSync(activeDir);
  fs.ensureDirSync(backupDir);

  const existed = fs.existsSync(target);
  const activeExisted = fs.existsSync(activeTarget);
  const backup = existed
    ? path.join(backupDir, Date.now() + "-" + randomUUID() + "-" + fileName)
    : (activeExisted ? path.join(backupDir, Date.now() + "-" + randomUUID() + "-" + fileName) : null);
  const activeBackup = activeExisted
    ? path.join(backupDir, Date.now() + "-" + randomUUID() + "-active-" + fileName)
    : null;
  const stageTarget = path.join(COMMANDS_DIR, ".cmd-stage-" + randomUUID() + ".js");
  const stageActive = path.join(activeDir, ".cmd-stage-" + randomUUID() + ".js");
  const previousCommands = [...bot.commands.entries()]
    .filter(([, command]) => command && command.__filename === fileName);

  try {
    fs.writeFileSync(stageTarget, code, { encoding: "utf8", flag: "wx" });
    fs.writeFileSync(stageActive, code, { encoding: "utf8", flag: "wx" });
    if (existed) fs.copyFileSync(target, backup);
    if (activeExisted) fs.copyFileSync(activeTarget, activeBackup);

    fs.moveSync(stageTarget, target, { overwrite: true });
    fs.moveSync(stageActive, activeTarget, { overwrite: true });

    const command = loadCommandModule(target);
    const name = String(command.name || (command.config && command.config.name) || "").trim().toLowerCase();
    if (!name || !(typeof command.execute === "function" || typeof command.onStart === "function")) {
      throw new Error("Command format ভুল: name/config.name এবং execute/onStart প্রয়োজন।");
    }

    const current = bot.commands.get(name);
    if (current && current.__filename !== fileName) {
      throw new Error("এই command name অন্য ফাইলে আগে থেকেই আছে: " + name);
    }

    const rawAliases = command.aliases || (command.config && command.config.aliases) || [];
    const aliasesList = Array.isArray(rawAliases) ? rawAliases : [rawAliases];
    for (const alias of aliasesList) {
      const key = String(alias || "").trim().toLowerCase();
      const existingTarget = bot.aliases.get(key);
      const existingCommand = existingTarget && bot.commands.get(existingTarget);
      if (key && existingCommand && existingCommand.__filename !== fileName) {
        throw new Error("Alias আগে থেকেই ব্যবহৃত: " + key);
      }
    }

    command.__filename = fileName;
    unregisterFromBot(bot, fileName);
    registerToBot(bot, command);
    return { name, backup: backup || activeBackup };
  } catch (error) {
    if (fs.existsSync(target)) delete require.cache[require.resolve(target)];
    unregisterFromBot(bot, fileName);

    if (existed && backup && fs.existsSync(backup)) {
      fs.copyFileSync(backup, target);
    } else if (!existed) {
      fs.removeSync(target);
    }

    if (activeExisted && activeBackup && fs.existsSync(activeBackup)) {
      fs.copyFileSync(activeBackup, activeTarget);
    } else if (!activeExisted) {
      fs.removeSync(activeTarget);
    }

    for (const [, previousCommand] of previousCommands) {
      registerToBot(bot, previousCommand);
    }
    throw error;
  } finally {
    fs.removeSync(stageTarget);
    fs.removeSync(stageActive);
  }
}
async function getInstallSource(bot, msg, args) {
  if (msg.document) {
    const fileName = safeFileName(args[1] || msg.document.file_name || "");
    const link = await bot.getFileLink(msg.document.file_id);
    const response = await fetch(link, { signal: AbortSignal.timeout(20000) });
    if (!response.ok) throw new Error("Telegram file download failed: HTTP " + response.status);
    if (Number(response.headers.get("content-length") || 0) > MAX_CODE_BYTES) throw new Error("ফাইল 512 KB-এর বেশি।");
    const buffer = Buffer.from(await response.arrayBuffer());
    if (!buffer.length || buffer.length > MAX_CODE_BYTES) throw new Error("ফাইল খালি অথবা 512 KB-এর বেশি।");
    return { fileName, code: repairKnownTemplateLiteralTypos(buffer.toString("utf8").replace(/^\uFEFF/, "")) };
  }
  const fileName = safeFileName(args[1] || "");
  const code = repairKnownTemplateLiteralTypos(extractInlineCode(msg, fileName));
  if (!code) throw new Error("JavaScript code পাওয়া যায়নি। .js Document attach করো অথবা filename-এর পরে code paste করো।");
  return { fileName, code };
}

async function handleInstallReaction(bot, update) {
  const key = String(update.chat.id) + ":" + String(update.message_id);
  const pending = pendingInstalls.get(key);
  if (!pending || !Array.isArray(update.new_reaction) || update.new_reaction.length === 0) return false;
  if (String(update.user && update.user.id || "") !== pending.userId) return true;
  pendingInstalls.delete(key);
  if (Date.now() > pending.expiresAt) {
    await bot.sendMessage(update.chat.id, "⌛ Replace confirmation-এর সময় শেষ। পুরোনো ফাইল অপরিবর্তিত আছে।");
    return true;
  }
  try {
    const result = commitInstall(bot, pending.fileName, pending.code);
    await bot.sendMessage(update.chat.id, "✅ " + pending.fileName + " সফলভাবে replace ও load হয়েছে।\n🗂️ Backup: " + (result.backup ? path.basename(result.backup) : "N/A") + "\n♻️ Restart প্রয়োজন হয়নি।");
  } catch (error) {
    await bot.sendMessage(update.chat.id, "❌ Replace failed — আগের ফাইল অক্ষত রাখা হয়েছে।\n" + String(error.message || error).slice(0, 2500));
  }
  return true;
}

function registerToBot(bot, command) {
  if (!command) return;
  const cmdName = command.name || (command.config && command.config.name);
  const hasExecution = typeof command.execute === 'function' || typeof command.onStart === 'function';

  if (cmdName && hasExecution) {
    const lowerName = cmdName.toLowerCase();
    bot.commands.set(lowerName, command);
    if (typeof command.onChat === "function" && bot.onChatHandlers) bot.onChatHandlers.add(command);

    const aliasList = command.aliases || (command.config && command.config.aliases);
    if (aliasList) {
      const list = Array.isArray(aliasList) ? aliasList : [aliasList];
      list.forEach(alias => {
        if (alias) bot.aliases.set(alias.toLowerCase(), lowerName);
      });
    }
  }
}

function unregisterFromBot(bot, fileName) {
  for (const [cmdName, cmd] of bot.commands.entries()) {
    if (cmd.__filename === fileName) {
      bot.commands.delete(cmdName);
      if (bot.onChatHandlers) bot.onChatHandlers.delete(cmd);
      for (const [alias, targetCmd] of bot.aliases.entries()) {
        if (targetCmd === cmdName) {
          bot.aliases.delete(alias);
        }
      }
    }
  }
}

module.exports = {
  name: "cmd",
  aliases: ["command", "cmds"],
  version: "4.5.1",
  author: "𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍",
  role: 2,
  category: "admin",
  shortDescription: "Manage & install command files dynamically",
  longDescription: "Load, unload and install command files from JavaScript documents or pasted source code.",
  guide: "cmd load <filename>\ncmd unload <filename>\ncmd loadall\ncmd install <filename.js> (attach .js Document)\ncmd install <filename.js> <code>",

  execute: async (bot, msg, argsText) => {
    const chatId = msg.chat.id;
    const messageId = msg.message_id;

    let botUsername = config.botUsername || "SiyamSM_2026Bot";
    try {
      const me = await bot.getMe();
      botUsername = me.username;
    } catch (e) {}

    const defaultButtons = {
      inline_keyboard: [
        [
          { text: "🔄 Load All Commands", callback_data: "cmd_loadall" },
          { text: "📜 Command List", callback_data: "cmd_list" }
        ],
        [
          { text: "➕ 𝐀𝐃𝐃 𝐆𝐑𝐎𝐔𝐏", url: `https://t.me/${botUsername}?startgroup=true` },
          { text: "👑 𝐎𝐖𝐍𝐄𝐑", url: `https://t.me/${config.ownerUsername || "ri_siyam"}` }
        ]
      ]
    };

    const rawInput = typeof argsText === "string" ? argsText.trim() : (Array.isArray(argsText) ? argsText.join(" ") : "");
    const args = rawInput ? rawInput.split(/\s+/) : [];

    if (!args.length) {
      const captionText = 
`  𝗢𝗪𝗡𝗘𝗥 𝗦𝗜𝗬𝗔𝗠-𝗛𝗔𝗦𝗔𝗡
───────────────
» 🛠 𝗖𝗢𝗠𝗠𝗔𝗡𝗗 𝗠𝗔𝗡𝗔𝗚𝗘𝗥
» 🤖 𝗕𝗢𝗧 𝗡𝗔𝗠𝗘: @${botUsername}
───────────────
» ⚙️ /cmd load <filename>
» ⚙️ /cmd unload <filename>
» ⚙️ /cmd loadall
» ⚙️ /cmd install <filename.js> (attach .js Document)
───────────────
» 👑 𝗢𝗪𝗡𝗘𝗥: 𝆠፝𝐒𝐈𝐘𝐀𝐌-𝗛𝗔𝗦𝗔𝗡 👑`;

      return bot.sendMessage(chatId, captionText, {
        reply_to_message_id: messageId,
        reply_markup: defaultButtons
      });
    }

    const action = args[0].toLowerCase();

    if (action === "loadall") {
      return module.exports.handleLoadAll(bot, chatId, messageId);
    }

    if (action === "load") {
      const fileName = args[1];
      if (!fileName) return bot.sendMessage(chatId, "⚠️ ফাইল বা কমান্ডের নাম দিন।", { reply_to_message_id: messageId });
      return module.exports.handleLoad(bot, chatId, messageId, fileName);
    }

    if (action === "unload") {
      const fileName = args[1];
      if (!fileName) return bot.sendMessage(chatId, "⚠️ ফাইল বা কমান্ডের নাম দিন।", { reply_to_message_id: messageId });
      return module.exports.handleUnload(bot, chatId, messageId, fileName);
    }

    if (action === "install") {
      try {
        const { fileName, code } = await getInstallSource(bot, msg, args);
        validateSyntax(code);
        const target = path.join(COMMANDS_DIR, fileName);
        if (fs.existsSync(target)) {
          const prompt = await bot.sendMessage(chatId,
            "⚠️ " + fileName + " নামে ফাইল আগে থেকেই আছে।\n" +
            "নতুন কোডের Syntax Check PASSED।\n" +
            "পুরোনো ফাইল Backup রেখে Replace করতে এই মেসেজে যেকোনো Reaction দাও।\n" +
            "শুধু এই অনুরোধকারী Admin-এর Reaction গ্রহণ হবে। ৫ মিনিট সময়।",
            { reply_to_message_id: messageId }
          );
          pendingInstalls.set(String(chatId) + ":" + String(prompt.message_id), {
            fileName, code, userId: String(msg.from.id), expiresAt: Date.now() + INSTALL_TTL
          });
          return;
        }
        const result = commitInstall(bot, fileName, code);
        return bot.sendMessage(chatId,
          "✅ Command successfully installed and loaded!\n" +
          "📁 File: " + fileName + "\n" +
          "⚙️ Command: " + result.name + "\n" +
          "♻️ Restart প্রয়োজন হয়নি।",
          { reply_to_message_id: messageId }
        );
      } catch (err) {
        return bot.sendMessage(chatId,
          "❌ ফাইল ইনস্টল করতে সমস্যা হয়েছে!\n" + String(err.message || err).slice(0, 3000),
          { reply_to_message_id: messageId }
        );
      }
    }
  },

  handleReaction: handleInstallReaction,

  handleLoadAll: async (bot, chatId, messageId) => {
    try {
      let botUsername = config.botUsername || "SiyamSM_2026Bot";
      try {
        const me = await bot.getMe();
        botUsername = me.username;
      } catch (e) {}

      const files = fs.readdirSync(COMMANDS_DIR).filter(file => file.endsWith(".js"));
      let loadedCount = 0;
      let failedFiles = [];

      files.forEach(file => {
        const filePath = path.join(COMMANDS_DIR, file);
        try {
          delete require.cache[require.resolve(filePath)];
          const cmdModule = loadCommandModule(filePath);
          cmdModule.__filename = file;

          unregisterFromBot(bot, file);
          registerToBot(bot, cmdModule);

          loadedCount++;
        } catch (err) {
          failedFiles.push({ file, error: err.message });
        }
      });

      let captionText = 
`  𝗢𝗪𝗡𝗘𝗥 𝗦𝗜𝗬𝗔𝗠-𝗛𝗔𝗦𝗔𝗡
───────────────
» 📂 𝗧𝗢𝗧𝗔𝗟 𝗙𝗜𝗟𝗘𝗦: ${files.length}
» ✅ 𝗦𝗨𝗖𝗖𝗘𝗦𝗦𝗙𝗨𝗟: ${loadedCount}
» ❌ 𝗙𝗔𝗜𝗟𝗘𝗗/𝗘𝗥𝗥𝗢𝗥: ${failedFiles.length}
» 🤖 𝗕𝗢𝗧 𝗡𝗔𝗠𝗘: @${botUsername}
───────────────\n`;

      if (failedFiles.length > 0) {
        captionText += `⚠️ 𝗦𝗢𝗠𝗢𝗦𝗦𝗔 𝗝𝗨𝗞𝗧𝗢 𝗙𝗜𝗟𝗘:\n`;
        failedFiles.forEach((item, idx) => {
          captionText += `» ${idx + 1}. ${item.file}\n   ┗ 🔴 Error: ${item.error}\n`;
        });
      } else {
        captionText += `» ✨ সকল কমান্ড ফাইল সফলভাবে লোড হয়েছে!\n`;
      }

      captionText += `───────────────\n» 👑 𝗢𝗪𝗡𝗘𝗥: 𝆠፝𝐒𝐈𝐘𝐀𝐌-𝗛𝗔𝗦𝗔𝗡 👑`;

      return bot.sendMessage(chatId, captionText, {
        reply_to_message_id: messageId,
        reply_markup: {
          inline_keyboard: [
            [
              { text: "➕ 𝐀𝐃𝐃 𝐆𝐑𝐎𝐔𝐏", url: `https://t.me/${botUsername}?startgroup=true` },
              { text: "📜 𝐂𝐌𝐃 𝐋𝐈𝐒𝐓", callback_data: "cmd_list" }
            ],
            [
              { text: "👑 𝐎𝐖𝐍𝐄𝐑", url: `https://t.me/${config.ownerUsername || "ri_siyam"}` }
            ]
          ]
        }
      });
    } catch (e) {
      return bot.sendMessage(chatId, `❌ সিস্টেম লোড এরর: ${e.message}`, { reply_to_message_id: messageId });
    }
  },

  handleLoad: async (bot, chatId, messageId, fileName) => {
    const fileWithExt = fileName.endsWith(".js") ? fileName : `${fileName}.js`;
    const filePath = path.join(COMMANDS_DIR, fileWithExt);

    if (!fs.existsSync(filePath)) {
      return bot.sendMessage(chatId, `⚠️ "${fileWithExt}" ফাইলটি খুজে পাওয়া যায়নি!`, { reply_to_message_id: messageId });
    }

    try {
      delete require.cache[require.resolve(filePath)];
      const cmdModule = require(filePath);
      cmdModule.__filename = fileWithExt;

      unregisterFromBot(bot, fileWithExt);
      registerToBot(bot, cmdModule);

      return bot.sendMessage(chatId, `✅ "${fileWithExt}" রিলোড এবং বটের সাথে সিঙ্ক সম্পন্ন হয়েছে।`, { reply_to_message_id: messageId });
    } catch (err) {
      return bot.sendMessage(chatId, `❌ "${fileWithExt}" লোড করতে ব্যর্থ!\n🔴 এরর: ${err.message}`, { reply_to_message_id: messageId });
    }
  },

  handleUnload: async (bot, chatId, messageId, fileName) => {
    const fileWithExt = fileName.endsWith(".js") ? fileName : `${fileName}.js`;
    const filePath = path.join(COMMANDS_DIR, fileWithExt);

    if (!fs.existsSync(filePath)) {
      return bot.sendMessage(chatId, `⚠️ "${fileWithExt}" ফাইলটি ডিরেক্টরি-তে নেই!`, { reply_to_message_id: messageId });
    }

    try {
      delete require.cache[require.resolve(filePath)];
      unregisterFromBot(bot, fileWithExt);
      return bot.sendMessage(chatId, `✅ "${fileWithExt}" আনলোড এবং মেমোরি থেকে রিমুভ করা হয়েছে।`, { reply_to_message_id: messageId });
    } catch (err) {
      return bot.sendMessage(chatId, `❌ আনলোড করতে সমস্যা: ${err.message}`, { reply_to_message_id: messageId });
    }
  },

  handleCallback: async (bot, query) => {
    const data = query.data;
    const chatId = query.message.chat.id;
    const messageId = query.message.message_id;

    let botUsername = config.botUsername || "SiyamSM_2026Bot";
    try {
      const me = await bot.getMe();
      botUsername = me.username;
    } catch (e) {}

    if (data === "cmd_loadall") {
      await bot.answerCallbackQuery(query.id, { text: "⏳ Reloading command files..." });
      return module.exports.handleLoadAll(bot, chatId, messageId);
    }

    if (data === "cmd_list") {
      await bot.answerCallbackQuery(query.id, { text: "📂 Loading Command List" });
      const files = fs.readdirSync(COMMANDS_DIR).filter(f => f.endsWith(".js"));

      const fileButtons = files.map(file => [
        { text: `⚙️ ${file.replace(".js", "")}`, callback_data: `cmd_manage_${file}` }
      ]);

      fileButtons.push([{ text: "🔙 Back", callback_data: "cmd_main" }]);

      return bot.editMessageText("📂 *সকল সক্রিয় ফাইল নির্বাচন করুন:*", {
        chat_id: chatId,
        message_id: messageId,
        parse_mode: "Markdown",
        reply_markup: { inline_keyboard: fileButtons }
      });
    }

    if (data.startsWith("cmd_manage_")) {
      const fileName = data.replace("cmd_manage_", "");
      const manageButtons = [
        [
          { text: "🔄 Reload Command", callback_data: `cmd_reload_${fileName}` },
          { text: "❌ Unload Command", callback_data: `cmd_unload_${fileName}` }
        ],
        [
          { text: "🔙 Back to List", callback_data: "cmd_list" }
        ]
      ];

      return bot.editMessageText(`📁 *Selected File:* \`${fileName}\`\nপ্রয়োজনীয় অপশন বেছে নিন:`, {
        chat_id: chatId,
        message_id: messageId,
        parse_mode: "Markdown",
        reply_markup: { inline_keyboard: manageButtons }
      });
    }

    if (data.startsWith("cmd_reload_")) {
      const fileName = data.replace("cmd_reload_", "");
      await bot.answerCallbackQuery(query.id, { text: `Reloading ${fileName}...` });
      return module.exports.handleLoad(bot, chatId, messageId, fileName);
    }

    if (data.startsWith("cmd_unload_")) {
      const fileName = data.replace("cmd_unload_", "");
      await bot.answerCallbackQuery(query.id, { text: `Unloading ${fileName}...` });
      return module.exports.handleUnload(bot, chatId, messageId, fileName);
    }

    if (data === "cmd_main") {
      const captionText = 
`  𝗢𝗪𝗡𝗘𝗥 𝗦𝗜𝗬𝗔𝗠-𝗛𝗔𝗦𝗔𝗡
───────────────
» 🛠 𝗖𝗢𝗠𝗠𝗔𝗡𝗗 𝗠𝗔𝗡𝗔𝗚𝗘𝗥
» 🤖 𝗕𝗢𝗧 𝗡𝗔𝗠𝗘: @${botUsername}
───────────────
» ⚙️ /cmd load <filename>
» ⚙️ /cmd unload <filename>
» ⚙️ /cmd loadall
» ⚙️ /cmd install <filename.js> <code>
───────────────
» 👑 𝗢𝗪𝗡𝗘𝗥: 𝆠፝𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑`;

      return bot.editMessageText(captionText, {
        chat_id: chatId,
        message_id: messageId,
        reply_markup: {
          inline_keyboard: [
            [
              { text: "🔄 Load All Commands", callback_data: "cmd_loadall" },
              { text: "📜 Command List", callback_data: "cmd_list" }
            ],
            [
              { text: "➕ 𝐀𝐃𝐃 𝐆𝐑𝐎𝐔𝐏", url: `https://t.me/${botUsername}?startgroup=true` },
              { text: "👑 𝐎𝐖𝐍𝐄𝐑", url: `https://t.me/${config.ownerUsername || "ri_siyam"}` }
            ]
          ]
        }
      });
    }
  }
};
