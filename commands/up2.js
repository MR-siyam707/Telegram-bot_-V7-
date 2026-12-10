const os = require("os");
const axios = require("axios");
let canvas;
try { canvas = require("canvas"); } catch {}
function uptime(sec) { const d=Math.floor(sec/86400),h=Math.floor(sec%86400/3600),m=Math.floor(sec%3600/60),s=Math.floor(sec%60); return [d&&d+"d",h+"h",m+"m",s+"s"].filter(Boolean).join(" "); }
module.exports = {
  config: { name: "up2", aliases: ["status2"], version: "1.1.0", author: "𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍", role: 0, category: "system", shortDescription: "Bot status card", countDown: 5 },
  onStart: async ({ bot, msg }) => {
    const chatId=msg.chat.id, start=Date.now(); let ping="N/A";
    try { await axios.get("https://www.google.com/generate_204",{timeout:7000,validateStatus:()=>true}); ping=Date.now()-start+" ms"; } catch {}
    const info={uptime:uptime(process.uptime()),host:process.env.RAILWAY_ENVIRONMENT?"Railway":os.platform(),ram:(process.memoryUsage().rss/1048576).toFixed(1)+" MB",ping,platform:os.type()};
    if(canvas){try{
      const c=canvas.createCanvas(900,560),x=c.getContext("2d");
      const g=x.createLinearGradient(0,0,900,560);g.addColorStop(0,"#101a36");g.addColorStop(1,"#234b73");x.fillStyle=g;x.fillRect(0,0,900,560);
      x.fillStyle="#fff";x.font="bold 48px sans-serif";x.fillText("NIJHUM CHATBOT",55,90);
      x.font="bold 32px sans-serif";x.fillText("SYSTEM STATUS",55,145);
      x.font="28px sans-serif";let y=230;for(const [k,v] of Object.entries(info)){x.fillStyle="#8fd3ff";x.fillText(k.toUpperCase(),65,y);x.fillStyle="#fff";x.fillText(String(v),360,y);y+=62;}
      return bot.sendPhoto(chatId,c.toBuffer("image/png"),{caption:"👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑\n» SYSTEM STATUS: ONLINE",reply_to_message_id:msg.message_id});
    }catch(e){}}
    return bot.sendMessage(chatId,"👑 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍 👑\n"+Object.entries(info).map(([k,v])=>"» "+k+": "+v).join("\n"),{reply_to_message_id:msg.message_id});
  }
};
