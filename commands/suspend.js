const crypto = require("crypto");
let canvas;
try { canvas = require("canvas"); } catch {}
const CREDIT = "乛 M𝆠፝֟R ཐི༏ཋྀ JU𝆠፝֟W𝆠፝֟ELꜛཐི༏ཋྀ࿐";
const CREDIT_HASH = "8f74924e81a157abaf089d90717e48a4949617a7379d20a2df567cb0ab0dad81";
module.exports = {
  config: { name: "suspend", aliases: ["sus"], version: "1.1.0", author: "𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍", role: 0, category: "fun", shortDescription: "Create a suspend-style profile mockup", countDown: 5 },
  onStart: async ({ bot, msg, args }) => {
    if (crypto.createHash("sha256").update(CREDIT,"utf8").digest("hex") !== CREDIT_HASH) return bot.sendMessage(msg.chat.id,"⛔ ক্রেডিট যাচাই করা যায়নি; কমান্ডটি বন্ধ আছে।");
    if (!canvas) return bot.sendMessage(msg.chat.id,"❌ Canvas module পাওয়া যায়নি।");
    const target=msg.reply_to_message?.from || msg.from;
    const name=[target.first_name,target.last_name].filter(Boolean).join(" ") || String(target.id);
    try {
      let avatar=null;
      const photos=await bot.getUserProfilePhotos(target.id,{limit:1});
      if(photos.total_count){const sizes=photos.photos[0];avatar=await bot.getFileLink(sizes[sizes.length-1].file_id);}
      const c=canvas.createCanvas(737,1100),x=c.getContext("2d");
      const g=x.createLinearGradient(0,0,737,1100);g.addColorStop(0,"#15335c");g.addColorStop(1,"#4385bf");x.fillStyle=g;x.fillRect(0,0,737,1100);
      x.fillStyle="#fff";x.font="bold 36px sans-serif";x.fillText("Profile",35,90);
      if(avatar){try{const im=await canvas.loadImage(avatar);x.save();x.beginPath();x.arc(160,300,115,0,Math.PI*2);x.clip();x.drawImage(im,45,185,230,230);x.restore();}catch{}}
      x.fillStyle="#fff";x.font="bold 42px sans-serif";x.fillText(name.slice(0,24),35,480);
      x.fillStyle="#fff";x.fillRect(45,600,645,220);x.fillStyle="#222";x.font="bold 34px sans-serif";x.fillText("This content isn't available",75,680);x.fillText("right now",75,730);
      x.fillStyle="#0866ff";x.fillRect(75,755,585,50);x.fillStyle="#fff";x.font="bold 28px sans-serif";x.fillText("OK",350,790);
      return bot.sendPhoto(msg.chat.id,c.toBuffer("image/jpeg"),{caption:"Suspend-style mockup • "+name,reply_to_message_id:msg.message_id});
    }catch(e){return bot.sendMessage(msg.chat.id,"❌ Mockup তৈরি করা যায়নি: "+e.message);}
  }
};
