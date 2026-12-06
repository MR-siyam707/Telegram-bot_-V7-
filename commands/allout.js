const config = require('../config');
const groupRegistry = require('../utils/groupRegistry');

const delay = ms => new Promise(resolve => setTimeout(resolve, ms));

module.exports = {
    config: {
        name: 'allout',
        version: '1.0.0',
        author: 'SIYAM-HASAN',
        role: 2,
        shortDescription: 'Leave all registered groups',
        longDescription: 'Owner-only command. Run in private chat to make the bot leave its known groups and receive a result report.',
        category: 'owner',
        guide: '/allout'
    },

    execute: async (bot, msg) => {
        if (!msg || !msg.chat) return;
        if (msg.chat.type !== 'private') {
            return bot.sendMessage(msg.chat.id, '⛔ নিরাপত্তার জন্য /allout শুধু বটের ইনবক্সে চালাতে হবে।');
        }
        if (!msg.from || String(msg.from.id) !== String(config.ownerID)) {
            return bot.sendMessage(msg.chat.id, '⛔ এই কমান্ডটি শুধু বট Owner ব্যবহার করতে পারবেন.');
        }

        const groups = groupRegistry.list();
        if (!groups.length) {
            return bot.sendMessage(msg.chat.id,
                'ℹ️ পরিচিত কোনো গ্রুপের তালিকা পাওয়া যায়নি। বট নতুন গ্রুপে যুক্ত হলে সেগুলো তালিকায় সংরক্ষিত হবে।');
        }

        await bot.sendMessage(msg.chat.id,
            '⏳ Allout শুরু হয়েছে। পরিচিত ' + groups.length + 'টি গ্রুপ থেকে বটকে বের করার চেষ্টা করছি...');

        const succeeded = [];
        const failed = [];

        for (const group of groups) {
            try {
                await bot.leaveChat(group.id);
                succeeded.push(group.title || String(group.id));
                groupRegistry.forget(group.id);
            } catch (error) {
                failed.push({
                    title: group.title || String(group.id),
                    reason: String(error && error.message || 'Unknown Telegram API error').slice(0, 180)
                });
            }
            await delay(350);
        }

        const lines = [
            '📋 𝐀𝐋𝐋𝐎𝐔𝐓 𝐑𝐄𝐏𝐎𝐑𝐓',
            '━━━━━━━━━━━━━━━━━━',
            'মোট পরিচিত গ্রুপ: ' + groups.length,
            '✅ সফলভাবে Leave: ' + succeeded.length,
            '❌ Leave করা যায়নি: ' + failed.length,
            '━━━━━━━━━━━━━━━━━━'
        ];

        if (succeeded.length) {
            lines.push('', '✅ সফল গ্রুপসমূহ:');
            succeeded.forEach((name, index) => lines.push((index + 1) + '. ' + name));
        }
        if (failed.length) {
            lines.push('', '❌ ব্যর্থ গ্রুপসমূহ:');
            failed.forEach((item, index) => lines.push(
                (index + 1) + '. ' + item.title + '\n   কারণ: ' + item.reason
            ));
        }
        lines.push('', 'ℹ️ এই রিপোর্ট সংরক্ষিত গ্রুপ-রেজিস্ট্রির ওপর ভিত্তি করে। আগে থেকে রেজিস্ট্রিতে না থাকা গ্রুপ শনাক্ত করা সম্ভব নয়।');

        const report = lines.join('\n');
        const chunks = [];
        for (let i = 0; i < report.length; i += 3800) chunks.push(report.slice(i, i + 3800));
        for (const chunk of chunks) await bot.sendMessage(msg.chat.id, chunk);
    }
};
