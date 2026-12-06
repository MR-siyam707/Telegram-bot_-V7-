const fs = require("fs-extra");
const axios = require("axios");
const path = require("path");
require("../utils/canvasFonts");
const { loadImage, createCanvas } = require("canvas");

const XRAY_URL = "https://i.ibb.co.com/bRYqX9ms/Picsart-26-05-17-11-24-23-181.jpg";

module.exports = {
    config: {
        name: "xray",
        version: "1.0.0",
        author: "𝆠፝𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍",
        role: 0,
        category: "fun",
        description: {
            en: "Show someone's xray",
            bn: "কারো xray দেখাও",
            hi: "Kisi ka xray dikhao",
            tl: "Ipakita ang xray ng isa",
            ar: "أظهر الأشعة السينية لشخص ما"
        },
        guide: "/xray (reply to a user's message)"
    },

    onStart: async function ({ bot, msg }) {
        const chatId = msg.chat.id;
        let basePath;
        let avatarPath;
        let outputPath;

        try {
            let targetUser = msg.reply_to_message && msg.reply_to_message.from
                ? msg.reply_to_message.from
                : null;

            if (!targetUser && Array.isArray(msg.entities)) {
                const mention = msg.entities.find(entity => entity.type === "text_mention" && entity.user);
                if (mention) targetUser = mention.user;
            }

            if (!targetUser && Array.isArray(msg.caption_entities)) {
                const mention = msg.caption_entities.find(entity => entity.type === "text_mention" && entity.user);
                if (mention) targetUser = mention.user;
            }

            if (!targetUser) {
                return bot.sendMessage(chatId, "❌ | কাউকে Reply করুন অথবা Text Mention করুন!", {
                    reply_to_message_id: msg.message_id
                });
            }

            const ts = Date.now();
            const cacheDir = path.join(__dirname, "cache");
            await fs.ensureDir(cacheDir);

            basePath = path.join(cacheDir, "xray_base_" + ts + ".jpg");
            avatarPath = path.join(cacheDir, "xray_avt_" + ts + ".jpg");
            outputPath = path.join(cacheDir, "xray_out_" + ts + ".jpg");

            const avatarPhotos = await bot.getUserProfilePhotos(targetUser.id, { limit: 1 });
            if (!avatarPhotos || !avatarPhotos.total_count || !avatarPhotos.photos || !avatarPhotos.photos[0]) {
                throw new Error("TARGET_HAS_NO_PROFILE_PHOTO");
            }

            const sizes = avatarPhotos.photos[0];
            const bestPhoto = sizes[sizes.length - 1];
            const avatarUrl = await bot.getFileLink(bestPhoto.file_id);

            const [baseRes, avatarRes] = await Promise.all([
                axios.get(XRAY_URL, { responseType: "arraybuffer", timeout: 20000 }),
                axios.get(avatarUrl, { responseType: "arraybuffer", timeout: 20000 })
            ]);

            await Promise.all([
                fs.writeFile(basePath, Buffer.from(baseRes.data)),
                fs.writeFile(avatarPath, Buffer.from(avatarRes.data))
            ]);

            const baseImg = await loadImage(basePath);
            const avatarImg = await loadImage(avatarPath);

            const W = baseImg.width;
            const H = baseImg.height;
            const canvas = createCanvas(W, H);
            const ctx = canvas.getContext("2d");

            ctx.drawImage(baseImg, 0, 0, W, H);

            const frameX = 1000;
            const frameY = 0;
            const frameW = 1000;
            const frameH = 2000;

            ctx.save();
            ctx.beginPath();
            ctx.rect(frameX, frameY, frameW, frameH);
            ctx.clip();
            ctx.drawImage(avatarImg, frameX, frameY, frameW, frameH);
            ctx.restore();

            await fs.writeFile(outputPath, canvas.toBuffer("image/jpeg", { quality: 0.92 }));

            await bot.sendPhoto(chatId, outputPath, {
                reply_to_message_id: msg.message_id
            });
        } catch (err) {
            console.error("[XRAY COMMAND ERROR]", err);

            const errorText = err.message === "TARGET_HAS_NO_PROFILE_PHOTO"
                ? "❌ | ওই ইউজারের Telegram প্রোফাইলে কোনো ছবি পাওয়া যায়নি।"
                : "❌ | তৈরি করতে সমস্যা হয়েছে। আবার চেষ্টা করুন।";

            await bot.sendMessage(chatId, errorText, {
                reply_to_message_id: msg.message_id
            });
        } finally {
            for (const filePath of [basePath, avatarPath, outputPath]) {
                if (filePath) await fs.unlink(filePath).catch(() => {});
            }
        }
    }
};
