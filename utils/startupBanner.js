'use strict';

const os = require('os');
const packageInfo = require('../package.json');

const ANSI = {
    reset: '\u001b[0m', bold: '\u001b[1m', cyan: '\u001b[36m',
    magenta: '\u001b[35m', yellow: '\u001b[33m', green: '\u001b[32m',
    blue: '\u001b[34m', red: '\u001b[31m', white: '\u001b[97m'
};

function showStartupBanner({
    config = {}, commandCount = 0, aliasCount = 0, loadStats = {}
} = {}) {
    const colorEnabled = process.env.NO_COLOR !== '1';
    const paint = (color, value) => colorEnabled
        ? ANSI[color] + String(value) + ANSI.reset : String(value);
    const divider = paint('cyan', '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    const owner = '𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍';
    const botName = '𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧';
    const botUsername = config.botUsername ? '@' + config.botUsername : 'Not configured';
    const ownerUsername = config.ownerUsername ? '@' + config.ownerUsername : 'Not configured';
    const adminIds = Array.isArray(config.adminIDs) ? config.adminIDs : [];
    const adminCount = new Set(adminIds.map(String).filter(id => id && id !== String(config.ownerID))).size;
    const modCount = Array.isArray(config.modIDs) ? new Set(config.modIDs.map(String)).size : 0;
    const memory = process.memoryUsage();
    const mb = bytes => (bytes / 1048576).toFixed(1) + ' MB';
    const uptimeSeconds = Math.floor(process.uptime());
    const uptime = [Math.floor(uptimeSeconds / 86400) + 'd',
        Math.floor((uptimeSeconds % 86400) / 3600) + 'h',
        Math.floor((uptimeSeconds % 3600) / 60) + 'm',
        uptimeSeconds % 60 + 's'].join(' ');
    const started = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Asia/Dhaka', dateStyle: 'full', timeStyle: 'medium'
    }).format(new Date());
    const repo = 'https://github.com/MR-siyam707/Telegram-bot_-V7-';
    const commandNames = Array.isArray(loadStats.commandNames) ? loadStats.commandNames : [];
    const failedFiles = Array.isArray(loadStats.failedFiles) ? loadStats.failedFiles : [];
    const features = [
        ['cyan', '◆ 𝐁𝐨𝐭 𝐍𝐚𝐦𝐞          : ' + botName],
        ['green', '◆ 𝐕𝐞𝐫𝐬𝐢𝐨𝐧           : ' + (packageInfo.version || 'Not configured')],
        ['yellow', '◆ 𝐏𝐫𝐞𝐟𝐢𝐱            : ' + (config.prefix || '/')],
        ['blue', '◆ 𝐓𝐞𝐥𝐞𝐠𝐫𝐚𝐦         : ' + botUsername],
        ['magenta', '◆ 𝐑𝐞𝐩𝐨𝐬𝐢𝐭𝐨𝐫𝐲        : ' + repo],
        ['red', '◆ 𝐅𝐚𝐜𝐞𝐛𝐨𝐨𝐤          : ' + (config.facebookLink || 'Not configured')],
        ['white', '◆ 𝐋𝐚𝐬𝐭 𝐔𝐩𝐝𝐚𝐭𝐞𝐝      : ' + (process.env.LAST_UPDATED || 'Not configured')],
        ['magenta', '◆ 𝐎𝐰𝐧𝐞𝐫              : ' + owner],
        ['cyan', '◆ 𝐔𝐬𝐞𝐫𝐧𝐚𝐦𝐞           : ' + ownerUsername],
        ['green', '◆ 𝐏𝐫𝐨𝐟𝐞𝐬𝐬𝐢𝐨𝐧         : Student | শিক্ষার্থী'],
        ['yellow', '◆ 𝐃𝐞𝐯𝐞𝐥𝐨𝐩𝐞𝐫           : Main Developer'],
        ['blue', '◆ 𝐅𝐂𝐀 𝐁𝐲             : SIYAM-HASAN'],
        ['green', '◆ 𝐓𝐨𝐭𝐚𝐥 𝐂𝐨𝐦𝐦𝐚𝐧𝐝𝐬    : ' + commandCount],
        ['cyan', '◆ 𝐋𝐨𝐚𝐝𝐞𝐝 𝐂𝐨𝐦𝐦𝐚𝐧𝐝𝐬   : ' + (loadStats.commandsLoaded || commandCount)],
        ['red', '◆ 𝐅𝐚𝐢𝐥𝐞𝐝 𝐂𝐨𝐦𝐦𝐚𝐧𝐝𝐬   : ' + (loadStats.commandsFailed || 0)],
        ['yellow', '◆ 𝐓𝐨𝐭𝐚𝐥 𝐀𝐥𝐢𝐚𝐬𝐞𝐬     : ' + aliasCount],
        ['magenta', '◆ 𝐄𝐯𝐞𝐧𝐭 𝐌𝐨𝐝𝐮𝐥𝐞𝐬     : ' + (loadStats.eventsLoaded || 0) + ' loaded / ' + (loadStats.eventsFailed || 0) + ' failed'],
        ['blue', '◆ 𝐏𝐫𝐢𝐯𝐚𝐭𝐞 𝐌𝐨𝐝𝐮𝐥𝐞𝐬   : ' + (loadStats.privateLoaded || 0) + ' loaded / ' + (loadStats.privateFailed || 0) + ' failed'],
        ['green', '◆ 𝐂𝐨𝐦𝐦𝐚𝐧𝐝 𝐑𝐮𝐧𝐬     : ' + (loadStats.commandRuns || 0) + ' | Failed: ' + (loadStats.commandRunsFailed || 0)],
        ['yellow', '◆ 𝐌𝐞𝐬𝐬𝐚𝐠𝐞𝐬 𝐒𝐞𝐞𝐧    : ' + (loadStats.messagesSeen || 0) + ' | Groups: ' + (loadStats.groupMessagesSeen || 0)],
        ['cyan', '◆ 𝐀𝐝𝐦𝐢𝐧𝐬             : ' + adminCount + ' | Moderators: ' + modCount],
        ['blue', '◆ 𝐍𝐨𝐝𝐞.𝐣𝐬           : ' + process.version],
        ['green', '◆ 𝐔𝐩𝐭𝐢𝐦𝐞             : ' + uptime],
        ['yellow', '◆ 𝐌𝐞𝐦𝐨𝐫𝐲 𝐔𝐬𝐚𝐠𝐞      : RSS ' + mb(memory.rss) + ' | Heap ' + mb(memory.heapUsed) + '/' + mb(memory.heapTotal)],
        ['magenta', '◆ 𝐏𝐥𝐚𝐭𝐟𝐨𝐫𝐦           : ' + os.platform() + ' | ' + os.arch()],
        ['white', '◆ 𝐒𝐭𝐚𝐫𝐭𝐞𝐝 𝐀𝐭         : ' + started + ' (Asia/Dhaka)'],
        ['white', '◆ 𝐖𝐡𝐚𝐭𝐬𝐀𝐩𝐩          : ' + (config.whatsappLink || 'Not configured')],
        ['blue', '◆ 𝐌𝐞𝐬𝐬𝐞𝐧𝐠𝐞𝐫          : ' + (config.messengerLink || 'Not configured')],
        ['green', '◆ 𝐓𝐞𝐥𝐞𝐠𝐫𝐚𝐦 𝐂𝐨𝐧𝐭𝐚𝐜𝐭  : ' + (config.contactTelegram || botUsername)]
    ];
    const section = (title, color) => console.log(paint('bold', paint(color, title)));
    const printRows = list => list.forEach(([color, value]) => console.log(paint(color, value)));
    console.log('\n' + divider);
    console.log(paint('bold', paint('cyan', '🧚‍♀️  ' + botName + '   ✦   👑 ' + owner + ' 👑')));
    console.log(divider);
    section('𝐁𝐎𝐓 𝐈𝐍𝐅𝐎𝐑𝐌𝐀𝐓𝐈𝐎𝐍', 'cyan');
    printRows(features.slice(0, 7));
    console.log(divider);
    section('𝐎𝐖𝐍𝐄𝐑 𝐏𝐑𝐎𝐅𝐈𝐋𝐄', 'magenta');
    printRows(features.slice(7, 12));
    console.log(divider);
    section('𝐁𝐎𝐓 𝐒𝐓𝐀𝐓𝐈𝐒𝐓𝐈𝐂𝐒', 'green');
    printRows(features.slice(12, 26));
    console.log(paint('bold', paint('yellow', '◆ 𝐋𝐎𝐀𝐃𝐄𝐃 𝐂𝐎𝐌𝐌𝐀𝐍𝐃 𝐍𝐀𝐌𝐄𝐒')));
    if (commandNames.length) {
        for (let i = 0; i < commandNames.length; i += 5) {
            console.log(paint('white', '   ' + commandNames.slice(i, i + 5).join('  •  ')));
        }
    } else console.log(paint('dim', '   No command names available'));
    if (failedFiles.length) {
        console.log(paint('red', '◆ 𝐅𝐀𝐈𝐋𝐄𝐃 𝐌𝐎𝐃𝐔𝐋𝐄𝐒 / ব্যর্থ মডিউল'));
        failedFiles.forEach(item => console.log(paint('red', '   • ' + item)));
    }
    console.log(divider);
    section('𝐂𝐎𝐍𝐓𝐀𝐂𝐓', 'yellow');
    printRows(features.slice(26));
    console.log(divider);
    section('𝐒𝐓𝐀𝐑𝐓𝐔𝐏 𝐒𝐓𝐀𝐓𝐔𝐒 & 𝐃𝐈𝐀𝐆𝐍𝐎𝐒𝐓𝐈𝐂𝐒 | বট চালুর অবস্থা ও সমস্যা', 'cyan');
    console.log(paint('green', '◆ Telegram Polling: ' + (loadStats.pollingStatus || 'Initialization requested; connection not yet confirmed')));
    console.log(paint('white', '  টেলিগ্রাম সংযোগ: বট সংযোগ শুরু করার অনুরোধ পাঠিয়েছে; শুধু এই বার্তা দেখে সংযোগ সম্পূর্ণ হয়েছে বলা যাচ্ছে না।'));
    const startupIssues = [];
    if (loadStats.telegramTokenConfigured === false) {
        startupIssues.push({
            en: 'Telegram bot token is missing.',
            bn: 'বট টোকেন পাওয়া যায়নি। config.js / environment configuration-এ BotFather থেকে পাওয়া সঠিক টোকেন সেট করতে হবে।'
        });
    }
    if ((loadStats.commandsFailed || 0) > 0) {
        startupIssues.push({
            en: loadStats.commandsFailed + ' command module(s) failed to load.',
            bn: 'কিছু কমান্ড ফাইল লোড হয়নি। নিচে দেখানো ফাইলের নাম ও error দেখে সংশ্লিষ্ট ফাইলের কোড, dependency এবং syntax ঠিক করতে হবে।'
        });
    }
    if ((loadStats.eventsFailed || 0) > 0) {
        startupIssues.push({
            en: loadStats.eventsFailed + ' event module(s) failed to load.',
            bn: 'কিছু event ফাইল লোড হয়নি। সংশ্লিষ্ট event ফাইলের error দেখে কোড বা প্রয়োজনীয় dependency ঠিক করতে হবে।'
        });
    }
    if ((loadStats.privateFailed || 0) > 0) {
        startupIssues.push({
            en: loadStats.privateFailed + ' private module(s) failed to load.',
            bn: 'কিছু private কমান্ড/মডিউল লোড হয়নি। private ফোল্ডারের সংশ্লিষ্ট ফাইল ও dependency পরীক্ষা করতে হবে।'
        });
    }
    if (failedFiles.length) {
        console.log(paint('red', '◆ STARTUP FILE ERRORS / চালুর সময় ফাইলের সমস্যা:'));
        failedFiles.forEach(item => console.log(paint('red', '  • ' + item)));
    }
    if (startupIssues.length) {
        startupIssues.forEach((issue, index) => {
            console.log(paint('red', '◆ ' + (index + 1) + '. ' + issue.en));
            console.log(paint('yellow', '  বাংলা করণীয়: ' + issue.bn));
        });
    } else if (!failedFiles.length) {
        console.log(paint('green', '◆ No startup module-loading errors detected.'));
        console.log(paint('green', '  বাংলা: বট চালুর সময় কমান্ড, event বা private মডিউল লোডিংয়ে কোনো সমস্যা ধরা পড়েনি।'));
    }
    console.log(paint('yellow', '◆ Note: Telegram network/API errors, if they occur after startup, will be printed in the hosting log.'));
    console.log(paint('yellow', '  বাংলা: বট চালুর পরে Telegram API বা ইন্টারনেট সংযোগে সমস্যা হলে Hosting-এর Console/Logs-এ ইংরেজি error এবং বাংলা করণীয় দেখানো হবে।'));
    console.log(divider);
    console.log(paint('bold', paint('green', '          ✦ BOT ENGINE INITIALIZED | বট চালু হয়েছে ✦')));
    console.log(divider + '\n');
}

module.exports = showStartupBanner;
