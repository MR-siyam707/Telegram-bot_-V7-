require("dotenv").config();

module.exports = {
    // ⚝─⭒ 𝙲𝚁𝙴𝙳𝙸𝚃 ⭒─⚝
    author: "𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍",
    version: "3.0.0",
    language: "en",

    // ⚝─⭒ 𝚃𝙴𝙻𝙴𝙶𝚁𝙰𝙼 𝙱𝙾𝚃 ⭒─⚝
    // Set BOT_TOKEN in your hosting environment or private .env file.
    // Never paste a real token into a public GitHub file.
    botToken: process.env.BOT_TOKEN || "",
    botName: "𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧",
    botUsername: "siyam_nu_bot",
    ownerName: "𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍",
    ownerUsername: "ri_siyam",
    ownerID: "8442705758",

    // ⚝─⭒ 𝙿𝚁𝙴𝙵𝙸𝚇 ⭒─⚝
    prefix: "/",
    usePrefix: true,
    // true = everyone can use recognized commands without a prefix.
    // false = only Owner/Admin/Developer can use commands without a prefix.
    noPrefix: true,

    // ⚝─⭒ 𝙰𝙳𝙼𝙸𝙽 / 𝙳𝙴𝚅 / 𝙼𝙾𝙳 ⭒─⚝
    adminIDs: [
        "7683797493",
        "8442705758"
    ],
    developerIDs: [],
    modIDs: [],

    // ⚝─⭒ 𝙰𝙲𝙲𝙴𝚂𝚂 𝙲𝙾𝙽𝚃𝚁𝙾𝙻 ⭒─⚝
    chatAccess: {
        allowPrivate: true,
        allowGroups: true
    },
    adminOnly: {
        enabled: false,
        notify: true
    },
    whitelistMode: {
        enable: false,
        whiteListIds: [
            "8442705758",
            "7683797493"
        ]
    },

    // ⚝─⭒ 𝙱𝙾𝚃 𝙵𝙴𝙰𝚃𝚄𝚁𝙴𝚂 ⭒─⚝
    features: {
        commandHandler: true,
        groupCommands: true,
        privateCommands: true,
        callbackButtons: true,
        startupBanner: true
    },

    // ⚝─⭒ 𝙻𝙸𝙼𝙸𝚃𝚂 / 𝚂𝙰𝙵𝙴𝚃𝚈 ⭒─⚝
    limits: {
        privateCommandLimit: 10,
        blockBannedUsers: true
    },

    // ⚝─⭒ 𝙴𝙽𝙳 ⭒─⚝
    signature: "𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍"
};
