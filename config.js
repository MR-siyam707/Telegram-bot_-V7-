require('dotenv').config();

module.exports = {
    botToken: process.env.BOT_TOKEN || '9234515407:AAFVmhvMtqeqcuZ9_GMVZ0-wjJH4I7_luHA',
    prefix: '/',
    ownerID: '8442705758',
    
    // নতুন যোগ করা হয়েছে (যাতে সব ফাইলে অটোমেটিক পায়)
    ownerUsername: 'ri_siyam',       
    botUsername: 'siyam_nu_bot',     

    adminIDs: [
        '7683797493',
        '8442705758'
    ],

    modIDs: [],

    whitelistMode: {
        enable: false,
        whiteListIds: [
            '8442705758',
            '7683797493'
        ]
    }
};
    
