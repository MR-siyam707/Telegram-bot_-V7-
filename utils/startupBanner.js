'use strict';

const os = require('os');
const packageInfo = require('../package.json');

const ANSI = {
    reset: '\u001b[0m',
    bold: '\u001b[1m',
    cyan: '\u001b[36m',
    magenta: '\u001b[35m',
    yellow: '\u001b[33m',
    green: '\u001b[32m',
    blue: '\u001b[34m',
    red: '\u001b[31m',
    white: '\u001b[97m',
    dim: '\u001b[2m'
};

function showStartupBanner({ config = {}, commandCount = 0, aliasCount = 0 } = {}) {
    const colorEnabled = process.env.NO_COLOR !== '1';
    const paint = (color, value) => colorEnabled
        ? ANSI[color] + String(value) + ANSI.reset
        : String(value);
    const divider = paint('cyan', '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    const owner = '𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍';
    const botName = '𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧';
    const ownerUsername = config.ownerUsername ? '@' + config.ownerUsername : 'Not configured';
    const botUsername = config.botUsername ? '@' + config.botUsername : 'Not configured';
    const adminIds = Array.isArray(config.adminIDs) ? config.adminIDs : [];
    const ownerId = config.ownerID == null ? '' : String(config.ownerID);
    const adminCount = new Set(adminIds.map(String).filter(id => id && id !== ownerId)).size;
    const modCount = Array.isArray(config.modIDs) ? new Set(config.modIDs.map(String)).size : 0;
    const memory = process.memoryUsage();
    const formatMB = bytes => (bytes / 1024 / 1024).toFixed(1) + ' MB';
    const uptimeSeconds = Math.floor(process.uptime());
    const uptime = [
        Math.floor(uptimeSeconds / 86400) + 'd',
        Math.floor((uptimeSeconds % 86400) / 3600) + 'h',
        Math.floor((uptimeSeconds % 3600) / 60) + 'm',
        (uptimeSeconds % 60) + 's'
    ].join(' ');
    const dateTime = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Asia/Dhaka', dateStyle: 'full', timeStyle: 'medium'
    }).format(new Date());

    const repository = 'https://github.com/MR-siyam707/Telegram-bot_-V7-';
    const rows = [
        ['cyan', '◆ 𝐁𝐨𝐭 𝐍𝐚𝐦𝐞       : ' + botName],
        ['green', '◆ 𝐕𝐞𝐫𝐬𝐢𝐨𝐧        : ' + (packageInfo.version || 'Not configured')],
        ['yellow', '◆ 𝐏𝐫𝐞𝐟𝐢𝐱         : ' + (config.prefix || '/')],
        ['blue', '◆ 𝐓𝐞𝐥𝐞𝐠𝐫𝐚𝐦      : ' + botUsername],
        ['magenta', '◆ 𝐑𝐞𝐩𝐨𝐬𝐢𝐭𝐨𝐫𝐲     : ' + repository],
        ['red', '◆ 𝐅𝐚𝐜𝐞𝐛𝐨𝐨𝐤       : ' + (config.facebookLink || 'Not configured')],
        ['white', '◆ 𝐋𝐚𝐬𝐭 𝐔𝐩𝐝𝐚𝐭𝐞𝐝   : ' + (process.env.LAST_UPDATED || 'Not configured')],
        ['magenta', '◆ 𝐎𝐰𝐧𝐞𝐫           : ' + owner],
        ['cyan', '◆ 𝐔𝐬𝐞𝐫𝐧𝐚𝐦𝐞        : ' + ownerUsername],
        ['green', '◆ 𝐏𝐫𝐨𝐟𝐞𝐬𝐬𝐢𝐨𝐧      : Student | শিক্ষার্থী'],
        ['yellow', '◆ 𝐃𝐞𝐯𝐞𝐥𝐨𝐩𝐞𝐫        : Main Developer'],
        ['blue', '◆ 𝐅𝐂𝐀 𝐁𝐲          : SIYAM-HASAN'],
        ['green', '◆ 𝐓𝐨𝐭𝐚𝐥 𝐂𝐨𝐦𝐦𝐚𝐧𝐝𝐬 : ' + Number(commandCount || 0)],
        ['cyan', '◆ 𝐓𝐨𝐭𝐚𝐥 𝐀𝐥𝐢𝐚𝐬𝐞𝐬  : ' + Number(aliasCount || 0)],
        ['yellow', '◆ 𝐀𝐝𝐦𝐢𝐧𝐬          : ' + adminCount],
        ['magenta', '◆ 𝐌𝐨𝐝𝐞𝐫𝐚𝐭𝐨𝐫𝐬       : ' + modCount],
        ['blue', '◆ 𝐍𝐨𝐝𝐞.𝐣𝐬         : ' + process.version],
        ['green', '◆ 𝐔𝐩𝐭𝐢𝐦𝐞          : ' + uptime],
        ['yellow', '◆ 𝐌𝐞𝐦𝐨𝐫𝐲 𝐔𝐬𝐚𝐠𝐞   : RSS ' + formatMB(memory.rss) + ' | Heap ' + formatMB(memory.heapUsed) + '/' + formatMB(memory.heapTotal)],
        ['cyan', '◆ 𝐏𝐥𝐚𝐭𝐟𝐨𝐫𝐦        : ' + os.platform() + ' | ' + os.arch()],
        ['magenta', '◆ 𝐒𝐭𝐚𝐫𝐭𝐞𝐝 𝐀𝐭      : ' + dateTime + ' (Asia/Dhaka)'],
        ['white', '◆ 𝐖𝐡𝐚𝐭𝐬𝐀𝐩𝐩       : ' + (config.whatsappLink || 'Not configured')],
        ['blue', '◆ 𝐌𝐞𝐬𝐬𝐞𝐧𝐠𝐞𝐫       : ' + (config.messengerLink || 'Not configured')],
        ['green', '◆ 𝐓𝐞𝐥𝐞𝐠𝐫𝐚𝐦 𝐂𝐨𝐧𝐭𝐚𝐜𝐭 : ' + (config.contactTelegram || botUsername)]
    ];

    const section = (title, color) => console.log(paint('bold', paint(color, title)));
    console.log('\n' + divider);
    console.log(paint('bold', paint('cyan', '             🧚‍♀️ ' + botName)));
    console.log(paint('bold', paint('yellow', '                 👑 ' + owner + ' 👑')));
    console.log(divider);
    section('𝐁𝐎𝐓 𝐈𝐍𝐅𝐎𝐑𝐌𝐀𝐓𝐈𝐎𝐍', 'cyan');
    rows.slice(0, 7).forEach(([color, value]) => console.log(paint(color, value)));
    console.log(divider);
    section('𝐎𝐖𝐍𝐄𝐑 𝐏𝐑𝐎𝐅𝐈𝐋𝐄', 'magenta');
    rows.slice(7, 12).forEach(([color, value]) => console.log(paint(color, value)));
    console.log(divider);
    section('𝐁𝐎𝐓 𝐒𝐓𝐀𝐓𝐈𝐒𝐓𝐈𝐂𝐒', 'green');
    rows.slice(12, 20).forEach(([color, value]) => console.log(paint(color, value)));
    console.log(divider);
    section('𝐂𝐎𝐍𝐓𝐀𝐂𝐓', 'yellow');
    rows.slice(20).forEach(([color, value]) => console.log(paint(color, value)));
    console.log(divider);
    console.log(paint('bold', paint('green', '       ✦ BOT ENGINE INITIALIZED | বট চালু হয়েছে ✦')));
    console.log(divider + '\n');
}

module.exports = showStartupBanner;
