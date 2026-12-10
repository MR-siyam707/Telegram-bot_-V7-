const axios = require("axios");
let canvas;
try { canvas = require("canvas"); } catch {}
async function avatar(bot,id){try{const p=await bot.getUserProfilePhotos(id,{limit:1});if(!p.total_count)return null;const a=p.photos[0],url=await bot.getFileLink(a[a.length-1].file_id),r=await axios.get(url,{responseType:"arraybuffer",timeout:12000});return await canvas.loadImage(Buffer.from(r.data));}catch{return null;}}
module.exports = {
  config: { name: "love3", aliases: ["love"], version: "1.0.0", author: "𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍", role: 0, category: "fun", shortDescription: "Love photo card", countDown: 5 },
  onStart: async ({ bot, msg }) => {
    if(!canvas)return bot.sendMessage(msg.chat.id,"❤️ Love you! ❤️",{reply_to_message_id:msg.message_id});
    const first=msg.reply_to_message?.from||msg.from, second=msg.from;
    try{
      const c=canvas.createCanvas(700,500),x=c.getContext("2d");
      const g=x.createLinearGradient(0,0,700,500);g.addColorStop(0,"#ff9aaf");g.addColorStop(1,"#7e3f88");x.fillStyle=g;x.fillRect(0,0,700,500);
      const a=await avatar(bot,first.id),b=await avatar(bot,second.id);
      for(const [im,cx] of [[a,190],[b,510]]){x.save();x.beginPath();x.arc(cx,205,105,0,Math.PI*2);x.clip();if(im)x.drawImage(im,cx-105,100,210,210);else{x.fillStyle="#fff";x.fillRect(cx-105,100,210,210);}x.restore();}
      x.fillStyle="#fff";x.font="bold 76px sans-serif";x.textAlign="center";x.fillText("♥",350,230);
      x.font="bold 30px sans-serif";x.fillText("Together with care & respect",350,410);
      return bot.sendPhoto(msg.chat.id,c.toBuffer("image/png"),{caption:"💗 "+(first.first_name||"Friend")+" × "+(second.first_name||"You"),reply_to_message_id:msg.message_id});
    }catch(e){return bot.sendMessage(msg.chat.id,"❤️ Love is in the air! ❤️",{reply_to_message_id:msg.message_id});}
  }
};
