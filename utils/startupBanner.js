'use strict';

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
    const colorEnabled = !process.env.NO_COLOR &&
        (process.stdout.isTTY || process.env.FORCE_COLOR);
    const paint = (color, value) => colorEnabled
        ? ANSI[color] + value + ANSI.reset
        : String(value);
    const line = paint('cyan', '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    const owner = '𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍';
    const botName = '𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧';
    const ownerUsername = config.ownerUsername ? '@' + config.ownerUsername : 'Not configured';
    const adminIds = Array.isArray(config.adminIDs) ? config.adminIDs : [];
    const ownerId = config.ownerID == null ? '' : String(config.ownerID);
    const adminCount = new Set(adminIds.map(String).filter(id => id && id !== ownerId)).size;
    const modCount = Array.isArray(config.modIDs) ? new Set(config.modIDs.map(String)).size : 0;
    const now = new Date();
    const dateTime = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Asia/Dhaka',
        dateStyle: 'full',
        timeStyle: 'medium'
    }).format(now);

    const rows = [
        [ 'cyan', '» 🧚‍♀️ ' + botName ],
        [ 'yellow', '» 👑 ' + owner + ' 👑' ],
        [ 'magenta', '» OWNER IDENTITY  : ' + ownerUsername ],
        [ 'blue', '» ADMIN TEAM      : ' + adminCount + ' configured admin(s)' ],
        [ 'blue', '» MODERATOR TEAM  : ' + modCount + ' configured moderator(s)' ],
        [ 'green', '» TOTAL COMMANDS  : ' + Number(commandCount || 0) ],
        [ 'green', '» COMMAND ALIASES : ' + Number(aliasCount || 0) ],
        [ 'yellow', '» CORE FEATURES   : Modular Commands | Group Management | Admin Controls' ],
        [ 'yellow', '» SECURITY        : Role Access | Whitelist | Anti-Spam Controls' ],
        [ 'yellow', '» PLATFORM        : Telegram Bot API | Node.js' ],
        [ 'magenta', '» PROJECT CREATED : Not documented in repository metadata' ],
        [ 'cyan', '» STARTED AT      : ' + dateTime + ' (Asia/Dhaka)' ],
        [ 'white', '» FCA BY           : SIYAM-HASAN' ]
    ];

    console.log('\n' + line);
    console.log(paint('bold', paint('cyan', '             🧚‍♀️ ' + botName)));
    console.log(paint('bold', paint('yellow', '                 👑 ' + owner + ' 👑')));
    console.log(line);
    for (const [color, value] of rows) console.log(paint(color, value));
    console.log(line);
    console.log(paint('bold', paint('green', '             ✦ BOT ENGINE INITIALIZED ✦')));
    console.log(line + '\n');
}

module.exports = showStartupBanner;
