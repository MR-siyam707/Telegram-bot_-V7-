const axios = require("axios");
require("../utils/canvasFonts");
const { createCanvas, loadImage } = require("canvas");
const fs = require("fs-extra");
const path = require("path");

const LOCKED_AUTHOR = "𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍";
const BACKGROUND_URL = "https://i.postimg.cc/Wbt5GLY7/5674fba3a393f7578a73919569b5147f.jpg";

async function getTelegramAvatar(bot, userId) {
    const photos = await bot.getUserProfilePhotos(userId, { limit: 1 });
    if (!photos || !photos.total_count || !photos.photos || !photos.photos[0]) {
        throw new Error("TARGET_HAS_NO_PROFILE_PHOTO");
    }
    const sizes = photos.photos[0];
    const fileUrl = await bot.getFileLink(sizes[sizes.length - 1].file_id);
    const response = await axios.get(fileUrl, { responseType: "arraybuffer", timeout: 15000 });
    return Buffer.from(response.data);
}

module.exports = {
    config: {
        name: "dim",
        aliases: ["🥚"],
        version: "2.1",
        author: LOCKED_AUTHOR,
        role: 0,
        category: "fun",
        shortDescription: "Turn someone into dim meme",
        longDescription: "Funny dim meme with avatar on egg head",
        guide: "/dim (reply to a user's message)"
    },

    onStart: async function ({ bot, msg }) {
        if (module.exports.config.author !== LOCKED_AUTHOR) {
            const lockMsg = "» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑\n───────────────\n» ⛔ 𝗙𝗜𝗟𝗘 𝗟𝗢𝗖𝗞𝗘𝗗\n» ❌ সিয়াম ভাই এর নাম\n» 🤦 পরিবর্তন করা হয়েছে!\n» ⚠️ এই কমান্ডটি নষ্ট করা হলো।\n───────────────\n» 🧚‍♀️ ‿𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧";
            return bot.sendMessage(msg.chat.id, lockMsg, { reply_to_message_id: msg.message_id });
        }

        let waitMessage;
        let outputPath;

        try {
            let targetUser = msg.reply_to_message && msg.reply_to_message.from ? msg.reply_to_message.from : null;

            if (!targetUser && Array.isArray(msg.entities)) {
                const entity = msg.entities.find(item => item.type === "text_mention" && item.user);
                if (entity) targetUser = entity.user;
            }
            if (!targetUser && Array.isArray(msg.caption_entities)) {
                const entity = msg.caption_entities.find(item => item.type === "text_mention" && item.user);
                if (entity) targetUser = entity.user;
            }

            if (!targetUser) {
                const noMentionMsg = "» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑\n───────────────\n» ⚠️ কাউকে 𝗥𝗲𝗽𝗹𝘆 দিন!\n» 🆔 অথবা ইউজারকে 𝗧𝗲𝘅𝘁 𝗠𝗲𝗻𝘁𝗶𝗼𝗻 করুন।\n───────────────\n» 🧚‍♀️ ‿𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧";
                return bot.sendMessage(msg.chat.id, noMentionMsg, { reply_to_message_id: msg.message_id });
            }

            const targetID = String(targetUser.id);
            if (targetID === String(msg.from.id)) {
                const selfMsg = "» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑\n───────────────\n» 🙄 এই বলদ নিজেকে 𝗗𝗶𝗺\n» 🤧 বানানো যাবে না!\n───────────────\n» 🧚‍♀️ ‿𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧";
                return bot.sendMessage(msg.chat.id, selfMsg, { reply_to_message_id: msg.message_id });
            }

            const waitMsg = "» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑\n───────────────\n» ⏳ 𝗗𝗶𝗺 বানানো হচ্ছে...\n» 🚀 অনুগ্রহ করে কিছুক্ষণ\n» 👰 অপেক্ষা করুন।\n───────────────\n» 🧚‍♀️ ‿𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧";
            waitMessage = await bot.sendMessage(msg.chat.id, waitMsg, { reply_to_message_id: msg.message_id });

            const avatar = await loadImage(await getTelegramAvatar(bot, targetID));
            const cacheDir = path.join(__dirname, "cache", "dim");
            await fs.ensureDir(cacheDir);

            const bgPath = path.join(cacheDir, "bg.jpg");
            if (!await fs.pathExists(bgPath)) {
                const bgResponse = await axios.get(BACKGROUND_URL, { responseType: "arraybuffer", timeout: 20000 });
                await fs.writeFile(bgPath, bgResponse.data);
            }

            const bg = await loadImage(await fs.readFile(bgPath));
            const canvas = createCanvas(bg.width, bg.height);
            const ctx = canvas.getContext("2d");
            ctx.drawImage(bg, 0, 0);

            const size = 150;
            const x = 100;
            const y = 60;

            ctx.save();
            ctx.beginPath();
            ctx.arc(x + size / 2, y + size / 2, size / 2, 0, Math.PI * 2);
            ctx.closePath();
            ctx.shadowColor = "rgba(0,0,0,0.4)";
            ctx.shadowBlur = 10;
            ctx.shadowOffsetX = 2;
            ctx.shadowOffsetY = 2;
            ctx.clip();
            ctx.drawImage(avatar, x, y, size, size);
            ctx.restore();

            ctx.beginPath();
            ctx.arc(x + size / 2, y + size / 2, size / 2 + 3, 0, Math.PI * 2);
            ctx.strokeStyle = "#fff";
            ctx.lineWidth = 5;
            ctx.stroke();

            ctx.font = 'bold 28px "Noto Sans Bengali", "Noto Sans", "Noto Sans Symbols 2", "Noto Color Emoji", sans-serif';
            ctx.fillStyle = "#ffffff";
            ctx.textAlign = "center";
            ctx.strokeStyle = "#000000";
            ctx.lineWidth = 4;
            ctx.strokeText("PURE DIM 😂", bg.width / 2, bg.height - 40);
            ctx.fillText("PURE DIM 😂", bg.width / 2, bg.height - 40);

            outputPath = path.join(cacheDir, String(targetID) + "_" + Date.now() + ".png");
            await fs.writeFile(outputPath, canvas.toBuffer("image/png"));

            const name = [targetUser.first_name, targetUser.last_name].filter(Boolean).join(" ") || targetUser.username || "Someone";
            const successMsg = "» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑\n───────────────\n» 🥚 " + name + "\n» 🫡 এখন একদম 𝗗𝗶𝗺!\n» 🤬 আর বেয়াদবি করিস না!\n» 🐮-🫵-🙄-😏-🥵-🥱\n───────────────\n» 🧚‍♀️ ‿𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧";

            await bot.sendPhoto(msg.chat.id, outputPath, {
                caption: successMsg,
                reply_to_message_id: msg.message_id
            });
        } catch (error) {
            console.error("[DIM COMMAND ERROR]", error);
            const errorMsg = error.message === "TARGET_HAS_NO_PROFILE_PHOTO"
                ? "» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑\n───────────────\n» ❌ ইউজারের Telegram প্রোফাইলে\n» 🖼️ কোনো ছবি পাওয়া যায়নি!\n───────────────\n» 🧚‍♀️ ‿𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧"
                : "» 👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑\n───────────────\n» ❌ 𝗗𝗶𝗺 বানাতে সমস্যা হয়েছে!\n» 🔒 প্রোফাইল ছবি পাওয়া না গেলে\n» ⚠️ অথবা সার্ভার সমস্যা হলে আবার চেষ্টা করুন।\n───────────────\n» 🧚‍♀️ ‿𝗡𝗜𝗝𝗛𝗨𝗠 𝗖𝗛𝗔𝗧𝗕𝗢𝗧";

            await bot.sendMessage(msg.chat.id, errorMsg, { reply_to_message_id: msg.message_id });
        } finally {
            if (outputPath) await fs.unlink(outputPath).catch(() => {});
            if (waitMessage) await bot.deleteMessage(msg.chat.id, waitMessage.message_id).catch(() => {});
        }
    }
};
