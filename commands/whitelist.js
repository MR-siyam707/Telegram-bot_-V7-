const fs = require("fs-extra");
const path = require("path");
const configPath=path.join(__dirname,"../config.js");
module.exports = {
  config: { name: "whitelist", aliases: ["wl"], version: "1.0.0", author: "𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍", role: 2, category: "system", shortDescription: "Manage command whitelist", countDown: 5 },
  onStart: async ({ bot, msg, args }) => {
    const config=require(configPath),sender=String(msg.from?.id||"");
    if(sender!==String(config.ownerID)&&!(config.adminIDs||[]).map(String).includes(sender))return bot.sendMessage(msg.chat.id,"⛔ শুধু Owner/Admin whitelist পরিচালনা করতে পারবেন।");
    config.whitelistMode=config.whitelistMode||{enable:false,whiteListIds:[]};
    config.whitelistMode.whiteListIds=config.whitelistMode.whiteListIds||[];
    const action=String(args[0]||"").toLowerCase(),target=String(msg.reply_to_message?.from?.id||args[1]||"");
    if(action==="on"||action==="off"){
      config.whitelistMode.enable=action==="on";
    }else if(action==="add"||action==="remove"){
      if(!/^\d+$/.test(target))return bot.sendMessage(msg.chat.id,"ব্যবহার: /wl add UID অথবা /wl remove UID");
      const ids=config.whitelistMode.whiteListIds.map(String);
      if(action==="add"&&!ids.includes(target))ids.push(target);
      if(action==="remove")config.whitelistMode.whiteListIds=ids.filter(id=>id!==target);
      else config.whitelistMode.whiteListIds=ids;
    }else if(action==="list"){
      return bot.sendMessage(msg.chat.id,"Whitelist mode: "+(config.whitelistMode.enable?"ON":"OFF")+"\n"+config.whitelistMode.whiteListIds.join("\n"));
    }else return bot.sendMessage(msg.chat.id,"ব্যবহার: /wl on|off|add UID|remove UID|list");
    const source=await fs.readFile(configPath,"utf8");
    const updated=source.replace(/whitelistMode\s*:\s*\{[\s\S]*?\n\s*\},/m,"whitelistMode: "+JSON.stringify(config.whitelistMode,null,8)+",");
    if(updated===source)return bot.sendMessage(msg.chat.id,"❌ config.js-এ whitelistMode section খুঁজে পাওয়া যায়নি; ফাইল পরিবর্তন করা হয়নি।");
    await fs.writeFile(configPath,updated,"utf8");
    delete require.cache[require.resolve(configPath)];
    return bot.sendMessage(msg.chat.id,"✅ Whitelist "+(action==="on"?"ON":action==="off"?"OFF":"updated")+" হয়েছে।");
  }
};
