const axios = require("axios");
const VIDEO_URLS = [
  "https://files.catbox.moe/xl0h4m.mp4","https://files.catbox.moe/vx11tu.mp4","https://files.catbox.moe/es5aqy.mp4","https://files.catbox.moe/ala5ta.mp4",
  "https://files.catbox.moe/5e84mz.mp4","https://files.catbox.moe/ivqzxp.mp4","https://files.catbox.moe/n5dczx.mp4","https://files.catbox.moe/276dbr.mp4",
  "https://files.catbox.moe/v9yrv3.mp4","https://files.catbox.moe/iwt921.mp4","https://files.catbox.moe/pijiz9.mp4","https://files.catbox.moe/1796y9.mp4",
  "https://files.catbox.moe/z4kamg.mp4","https://files.catbox.moe/7hveso.mp4","https://files.catbox.moe/dxnd4z.mp4","https://files.catbox.moe/3uv5wj.mp4"
];
const CAPTIONS = ["🌙 কিছু মানুষ গল্পের মতো—বারবার পড়লেও পুরোনো লাগে না। ❤️","✨ তোমার হাসিটুকুই হোক কারও দিনের সবচেয়ে সুন্দর মুহূর্ত। 💗","🌸 ভালোবাসা মানে ছোট ছোট যত্নে অনুভূতি লুকিয়ে রাখা।","💞 দূরত্ব যতই হোক, সুন্দর অনুভূতিগুলো মনেই থেকে যায়।","🦋 কিছু মুহূর্ত ক্যামেরায় নয়, হৃদয়ে জমা থাকে।","🌷 প্রিয় মানুষটির সাথে সাধারণ সময়ও অসাধারণ হয়ে ওঠে।"];
const sessions = new Map();
const MAX_BYTES = 64 * 1024 * 1024;
function shuffled() {
  const list=[...VIDEO_URLS];
  for(let i=list.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[list[i],list[j]]=[list[j],list[i]];}
  return list;
}
module.exports = {
  config: { name: "tiksiyam", aliases: ["tiksit","sitam","tiksitam"], version: "1.1.0", author: "𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍", role: 0, category: "fun", shortDescription: "Random romantic video collection", countDown: 3 },
  onStart: async ({ bot, msg, args }) => {
    const chatId=msg.chat.id;
    let session;
    const isNext=String(args[0]||"").toLowerCase()==="next";
    if(isNext && msg.reply_to_message){
      session=sessions.get(String(msg.reply_to_message.message_id));
      if(!session)return bot.sendMessage(chatId,"❌ এই ভিডিওর পরের অংশের সেশন পাওয়া যায়নি। আবার /tiksiyam লিখে শুরু করো।",{reply_to_message_id:msg.message_id});
    }else{
      session={remaining:shuffled(),sent:0};
    }
    const selected=session.remaining.pop();
    if(!selected){session.remaining=shuffled();}
    const videoUrl=selected||session.remaining.pop();
    try{
      const r=await axios.get(videoUrl,{responseType:"arraybuffer",timeout:90000,maxContentLength:MAX_BYTES,maxBodyLength:MAX_BYTES,headers:{"User-Agent":"Mozilla/5.0"}});
      const video=Buffer.from(r.data),type=String(r.headers["content-type"]||"").toLowerCase();
      if(!video.length||video.length>MAX_BYTES||type.includes("text/html")||type.includes("application/json"))throw new Error("Invalid video response");
      session.sent++;
      const caption=CAPTIONS[Math.floor(Math.random()*CAPTIONS.length)]+"\n\n━━━━━━━━━━━━━━━━━━\n🎀 𝗧𝗜𝗞𝗦𝗜𝗬𝗔𝗠 𝗩𝗜𝗗𝗘𝗢\n💌 পরের ভিডিও পেতে এই ভিডিওতে Reply করে /tiksiyam next লিখো\n🔢 ভিডিও: "+session.sent+" / ১৬\n━━━━━━━━━━━━━━━━━━";
      const sent=await bot.sendVideo(chatId,video,{caption,filename:"tiksiyam.mp4",contentType:"video/mp4",reply_to_message_id:msg.message_id});
      if(sent&&sent.message_id)sessions.set(String(sent.message_id),session);
      while(sessions.size>500)sessions.delete(sessions.keys().next().value);
      return sent;
    }catch(e){console.error("[TIKSIYAM]",e.message);return bot.sendMessage(chatId,"❌ ভিডিওটি এখন পাঠানো যাচ্ছে না। একটু পরে আবার চেষ্টা করো।",{reply_to_message_id:msg.message_id});}
  }
};
