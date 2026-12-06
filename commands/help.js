const fs = require('fs');
const path = require('path');

function getSortedCommands() {
  const commandsDir = path.join(__dirname);
  const privateDir = path.join(__dirname, '..', 'private');
  const cmdSet = new Set();
  [commandsDir, privateDir].forEach(dir => {
    if (fs.existsSync(dir)) {
      fs.readdirSync(dir).forEach(file => {
        if (file.endsWith('.js')) {
          try {
            const cmd = require(path.join(dir, file));
            const name = cmd.name || (cmd.config && cmd.config.name);
            if (name) cmdSet.add(name.toLowerCase());
          } catch (e) {}
        }
      });
    }
  });
  return Array.from(cmdSet).sort();
}

const PAGE_SIZE = 50;

function makeHelpPage(commands, page) {
  const totalCommands = commands.length;
  const totalPages = Math.max(1, Math.ceil(totalCommands / PAGE_SIZE));
  const currentPage = Math.min(Math.max(0, page), totalPages - 1);
  const start = currentPage * PAGE_SIZE;
  const pageCommands = commands.slice(start, start + PAGE_SIZE);
  let text = '━━━━❪👤❫━━━━\n';
  pageCommands.forEach((cmd, index) => {
    text += '┣⊸ ' + (start + index + 1) + ' ✿ /' + cmd + '\n';
  });
  text += '━━━━❪👤❫━━━━\n\n';
  text += '🌿 ★ 𝗘𝗦𝗕-𝗕𝗢𝗧 ★\n';
  text += '𝗧𝗢𝗧𝗔𝗟 𝗖𝗠𝗗: [ ' + totalCommands + ' ]\n';
  text += '𝗗𝗘𝗩: 𝗘𝗦𝗕-𝗧𝗘𝗔𝗠';
  const row = [];
  if (currentPage > 0) row.push({ text: '⬅️ BACK', callback_data: 'help:page:' + (currentPage - 1) });
  row.push({ text: '🏠 HOME', callback_data: 'help:page:0' });
  if (currentPage < totalPages - 1) row.push({ text: '➡️ NEXT', callback_data: 'help:page:' + (currentPage + 1) });
  return { text, reply_markup: { inline_keyboard: [row] } };
}

module.exports = {
  name: 'help',
  aliases: ['commands', 'menu', 'start'],
  version: '3.0.0',
  author: '𝐒𝐈𝐘𝐀𝐌-𝐇𝗔𝗦𝗔𝗡',
  role: 0,
  category: 'general',
  shortDescription: 'Displays all available commands',
  guide: 'help',

  execute: async (bot, msg, args) => {
    const page = makeHelpPage(getSortedCommands(), 0);
    return bot.sendMessage(msg.chat.id, page.text, {
      reply_to_message_id: msg.message_id,
      reply_markup: page.reply_markup
    });
  },

  onCallbackQuery: async (bot, query) => {
    if (!(query.data || '').startsWith('help:page:')) return;
    const pageNumber = Number(query.data.split(':')[2]);
    if (!Number.isInteger(pageNumber) || pageNumber < 0) {
      return bot.answerCallbackQuery(query.id, { text: 'Invalid page' });
    }
    const page = makeHelpPage(getSortedCommands(), pageNumber);
    try {
      await bot.editMessageText(page.text, {
        chat_id: query.message.chat.id,
        message_id: query.message.message_id,
        reply_markup: page.reply_markup
      });
      await bot.answerCallbackQuery(query.id);
    } catch (error) {
      await bot.answerCallbackQuery(query.id, {
        text: String(error.message || '').includes('message is not modified') ? '' : 'Could not change page'
      });
    }
  }
};