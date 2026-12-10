const axios = require("axios");
let canvas;
try { canvas = require("canvas"); } catch {}
const TEMPLATE_URL = "https://i.imgur.com/fT00fF4.jpeg";
const CAPTIONS = ["ওই টোকাই! ডাস্টবিনে সোনা খুঁজতে খুঁজতে ময়লা হয়ে গেলি","বস্তা হাতে নামছে টোকাই ভাই, কয় টাকার বোতল পাইলি?","টোকাই লেভেল ৯৯৯+, পুরো এলাকার ডাস্টবিন তোর চেনা","আজকের ইনকাম ২টা বোতল আর ১টা ছেঁড়া স্যান্ডেল","রিসাইকেল কিং ঘোষণা করা হইলো তোরে"];
module.exports = {
  config: { name: "tokai", aliases: ["toka"], version: "1.0.0", author: "𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍", role: 0, category: "fun", shortDescription: "Tokai meme image", countDown: 5 },
  onStart: async ({ bot, msg }) => {
    const target=msg.reply_to_message?.from || msg.from;
    const caption=CAPTIONS[Math.floor(Math.random()*CAPTIONS.length)];
    if(!canvas)return bot.sendMessage(msg.chat.id,caption,{reply_to_message_id:msg.message_id});
    try{
      const c=canvas.createCanvas(938,763),x=c.getContext("2d");
      try{const r=await axios.get(TEMPLATE_URL,{responseType:"arraybuffer",timeout:15000});const im=await canvas.loadImage(Buffer.from(r.data));x.drawImage(im,0,0,938,763);}catch{x.fillStyle="#d8c7a5";x.fillRect(0,0,938,763);}
      try{const p=await bot.getUserProfilePhotos(target.id,{limit:1});if(p.total_count){const arr=p.photos[0],url=await bot.getFileLink(arr[arr.length-1].file_id),r=await axios.get(url,{responseType:"arraybuffer",timeout:12000}),im=await canvas.loadImage(Buffer.from(r.data));x.save();x.beginPath();x.arc(428,84,65,0,Math.PI*2);x.clip();x.drawImage(im,363,19,130,130);x.restore();}}catch{}
      return bot.sendPhoto(msg.chat.id,c.toBuffer("image/jpeg"),{caption:caption+"\n👤 "+[target.first_name,target.last_name].filter(Boolean).join(" "),reply_to_message_id:msg.message_id});
    }catch(e){return bot.sendMessage(msg.chat.id,caption,{reply_to_message_id:msg.message_id});}
  }
};
