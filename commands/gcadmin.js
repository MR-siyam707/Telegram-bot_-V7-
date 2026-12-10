module.exports = {
  config: { name: "gcadmin", aliases: ["gca"], version: "1.0.0", author: "𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍", role: 1, category: "admin", shortDescription: "Promote/demote group admins", countDown: 5 },
  onStart: async ({ bot, msg, args }) => {
    const chatId=msg.chat.id;if(!["group","supergroup"].includes(msg.chat.type))return bot.sendMessage(chatId,"এই কমান্ডটি শুধু গ্রুপে ব্যবহার করা যাবে।");
    const action=String(args[0]||"").toLowerCase(),target=msg.reply_to_message?.from?.id||args[1];
    if(!["add","promote","remove","demote"].includes(action)||!target||!/^-?\d+$/.test(String(target)))return bot.sendMessage(chatId,"ব্যবহার: সদস্যের মেসেজে reply করে /gcadmin add অথবা /gcadmin remove");
    try{
      if(action==="add"||action==="promote")await bot.promoteChatMember(chatId,Number(target),{can_manage_chat:true,can_delete_messages:true,can_manage_video_chats:true,can_restrict_members:true,can_promote_members:false,can_change_info:true,can_invite_users:true,can_pin_messages:true});
      else await bot.promoteChatMember(chatId,Number(target),{can_manage_chat:false,can_delete_messages:false,can_manage_video_chats:false,can_restrict_members:false,can_promote_members:false,can_change_info:false,can_invite_users:false,can_pin_messages:false});
      return bot.sendMessage(chatId,action==="add"||action==="promote"?"✅ সদস্যকে Admin করা হয়েছে।":"✅ Admin permission সরানো হয়েছে।");
    }catch(e){return bot.sendMessage(chatId,"❌ কাজটি করা যায়নি। Bot ও আপনার account-এর প্রয়োজনীয় admin permission আছে কি না দেখুন।");}
  }
};
