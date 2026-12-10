const fs = require("fs-extra");
const path = require("path");
const storePath=path.join(__dirname,"../data/telegram-blocklist.json");
function load(){try{return fs.readJsonSync(storePath);}catch{return {};}}
module.exports = {
  config: { name: "block", aliases: ["banuser"], version: "1.0.0", author: "𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍", role: 1, category: "admin", shortDescription: "Ban/unban a group member", countDown: 5 },
  onStart: async ({ bot, msg, args }) => {
    const chatId=msg.chat.id;if(!["group","supergroup"].includes(msg.chat.type))return bot.sendMessage(chatId,"এই কমান্ডটি শুধু গ্রুপে ব্যবহার করা যাবে।");
    const action=String(args[0]||"list").toLowerCase(),target=msg.reply_to_message?.from?.id||args[1];
    const data=load(),key=String(chatId);if(!Array.isArray(data[key]))data[key]=[];
    if(action==="list")return bot.sendMessage(chatId,"🚫 Block list:\n"+(data[key].length?data[key].join("\n"):"খালি"));
    if(!target||!/^-?\d+$/.test(String(target)))return bot.sendMessage(chatId,"ব্যবহার: /block add UID অথবা সদস্যের মেসেজে reply করে /block add");
    try{
      if(action==="add"||action==="ban"){await bot.banChatMember(chatId,Number(target));if(!data[key].includes(String(target)))data[key].push(String(target));}
      else if(action==="remove"||action==="unban"){await bot.unbanChatMember(chatId,Number(target),{only_if_banned:true});data[key]=data[key].filter(x=>x!==String(target));}
      else return bot.sendMessage(chatId,"ব্যবহার: /block add|remove|list");
      await fs.ensureDir(path.dirname(storePath));await fs.writeJson(storePath,data,{spaces:2});
      return bot.sendMessage(chatId,action==="add"||action==="ban"?"✅ সদস্যকে গ্রুপ থেকে ban করা হয়েছে।":"✅ সদস্যের ban তুলে নেওয়া হয়েছে।");
    }catch(e){return bot.sendMessage(chatId,"❌ কাজটি করা যায়নি। Bot-কে group admin করে Ban users permission দিন।");}
  }
};
