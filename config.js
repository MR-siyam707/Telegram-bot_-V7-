require("dotenv").config();

module.exports = {
    // CREDIT
    author: "𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍",
    version: "3.0.0",
    language: "en",

    // TELEGRAM BOT
    // Set BOT_TOKEN in your hosting environment or private .env file.
    // Never paste a real token into a public GitHub file.
    botToken: process.env.BOT_TOKEN || "",
    botName: "𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧",
    botUsername: "siyam_nu_bot",
    ownerName: "𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍",
    ownerUsername: "ri_siyam",
    ownerID: "8442705758",

    // PREFIX
    prefix: "/",
    usePrefix: true,
    // true = everyone can use recognized commands without a prefix.
    // false = only Owner/Admin/Developer can use commands without a prefix.
    noPrefix: true,

    // ADMIN / DEVELOPER / MODERATOR
    adminIDs: [
        "7683797493",
        "8442705758"
    ],
    developerIDs: [],
    modIDs: [],

    // ACCESS CONTROL
    chatAccess: {
        allowPrivate: true,
        allowGroups: true
    },
    // Set enabled/notify to true or false to force a setting from config.js.
    // Keep null to let the /adminonly command control the saved runtime setting.
    adminOnly: {
        enabled: null,
        notify: null
    },
    whitelistMode: {
        enable: false,
        whiteListIds: [
            "8442705758",
            "7683797493"
        ]
    },

    // LIMITS / SAFETY
    limits: {
        privateCommandLimit: 10
    },

    // END
    signature: "𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍"
};
