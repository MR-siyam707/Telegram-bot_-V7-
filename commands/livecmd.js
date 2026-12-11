// AUTHOR: 𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍
const fs = require("fs");
const path = require("path");
const os = require("os");
const { execFileSync } = require("child_process");
const ROOT = path.join(__dirname, "..", "data", "live-commands");
const PENDING = path.join(ROOT, "pending");
const ACTIVE = path.join(ROOT, "active");
const PAGE = 30;
const MAX = 512 * 1024;
function dirs() { fs.mkdirSync(PENDING, { recursive: true }); fs.mkdirSync(ACTIVE, { recursive: true }); }
function safeName(value) {
  const input = String(value || "").trim(), name = path.basename(input);
  if (name !== input || !/^[a-z0-9_-]{1,64}\.js$/i.test(name)) throw new Error("শুধু সাধারণ .js ফাইলের নাম গ্রহণ করা হবে।");
  return name;
}
async function upload(bot, msg, fallback) {
  if (!msg.document) return null;
  const name = safeName(fallback || msg.document.file_name || "");
  const url = await bot.getFileLink(msg.document.file_id);
  const response = await fetch(url, { signal: AbortSignal.timeout(20000) });
  if (!response.ok) throw new Error("Telegram download failed: " + response.status);
  if (Number(response.headers.get("content-length") || 0) > MAX) throw new Error("ফাইল 512 KB-এর বেশি।");
  const data = Buffer.from(await response.arrayBuffer());
  if (!data.length || data.length > MAX) throw new Error("ফাইল খালি অথবা 512 KB-এর বেশি।");
  return { name, code: data.toString("utf8").replace(/^\uFEFF/, "") };
}
function check(name, code) {
  if (!code || !code.trim() || Buffer.byteLength(code, "utf8") > MAX) throw new Error("ফাইল খালি অথবা 512 KB-এর বেশি।");
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "tg-livecmd-")), file = path.join(dir, name);
  try {
    fs.writeFileSync(file, code, "utf8");
    execFileSync(process.execPath, ["--check", file], { stdio: "pipe", timeout: 12000 });
    if (!/module\.exports\s*=/.test(code) || !/(execute|onStart)\s*:/.test(code)) throw new Error("Telegram command format ভুল: module.exports এবং execute/onStart প্রয়োজন।");
  } catch (e) { throw new Error("Check failed: " + ((e.stderr && e.stderr.toString()) || (e.stdout && e.stdout.toString()) || e.message)); }
  finally { fs.rmSync(dir, { recursive: true, force: true }); }
}
function add(bot, value) {
  dirs();
  const name = safeName(value), pending = path.join(PENDING, name), active = path.join(ACTIVE, name), target = path.join(__dirname, name);
  if (!fs.existsSync(pending)) throw new Error(name + " Pending তালিকায় নেই।");
  if (fs.existsSync(active) || fs.existsSync(target)) throw new Error(name + " নামে ফাইল আগে থেকেই আছে; overwrite হবে না।");
  const code = fs.readFileSync(pending, "utf8"); check(name, code);
  fs.writeFileSync(active, code, { flag: "wx" });
  try {
    fs.writeFileSync(target, code, { flag: "wx" });
    delete require.cache[require.resolve(target)];
    const cmd = require(target), cmdName = String(cmd.name || (cmd.config && cmd.config.name) || "").toLowerCase();
    if (!cmdName || !(typeof cmd.execute === "function" || typeof cmd.onStart === "function")) throw new Error("name ও execute/onStart handler প্রয়োজন।");
    const raw = cmd.aliases || (cmd.config && cmd.config.aliases) || [], aliases = Array.isArray(raw) ? raw : [raw];
    if (bot.commands.has(cmdName) || bot.aliases.has(cmdName)) throw new Error("এই command name আগে থেকেই আছে: " + cmdName);
    for (const alias of aliases) { const key = String(alias || "").toLowerCase(); if (key && (bot.commands.has(key) || bot.aliases.has(key))) throw new Error("Alias আগে থেকেই আছে: " + key); }
    bot.commands.set(cmdName, cmd);
    for (const alias of aliases) { const key = String(alias || "").toLowerCase(); if (key) bot.aliases.set(key, cmdName); }
    fs.unlinkSync(pending);
    return cmdName;
  } catch (e) { fs.rmSync(active, { force: true }); fs.rmSync(target, { force: true }); throw e; }
}
function paginate(items, page) {
  const total = Math.max(1, Math.ceil(items.length / PAGE)), current = Math.min(Math.max(0, page), total - 1);
  return { current, total, lines: items.slice(current * PAGE, (current + 1) * PAGE).map((v, i) => (current * PAGE + i + 1) + ". " + v) };
}
module.exports = {
  name: "livecmd", aliases: ["lcmd"], version: "1.0", author: "𝐒𝐈𝐘𝐀𝐌-𝐇𝐀𝐒𝐀𝐍", role: 2, category: "system",
  shortDescription: "Persistent live command manager", longDescription: "Stage, check and add commands without restarting Telegram.",
  guide: "livecmd stage | check file.js | add file.js | bulkadd a.js b.js | pending | list [page]",
  execute: async (bot, msg, args = []) => {
    const action = String(args[0] || "help").toLowerCase();
    try {
      dirs();
      if (action === "help" || action === "menu") return bot.sendMessage(msg.chat.id, "LIVE COMMAND MANAGER\n/livecmd stage (JS file attach)\n/livecmd check file.js\n/livecmd add file.js\n/livecmd bulkadd a.js b.js\n/livecmd pending\n/livecmd list [page]\nপ্রতি পৃষ্ঠায় ৩০টি Active command।");
      if (action === "stage" || action === "upload") {
        const up = await upload(bot, msg, args[1]);
        if (!up) throw new Error("এই কমান্ডের সঙ্গে একটি .js ফাইল attach করো।");
        check(up.name, up.code);
        fs.writeFileSync(path.join(PENDING, up.name), up.code, "utf8");
        return bot.sendMessage(msg.chat.id, "✅ " + up.name + " Pending-এ রাখা হয়েছে।\n/livecmd check " + up.name, { reply_to_message_id: msg.message_id });
      }
      if (action === "check" || action === "test") {
        const name = safeName(args[1]); check(name, fs.readFileSync(path.join(PENDING, name), "utf8"));
        return bot.sendMessage(msg.chat.id, "✅ CHECK PASSED\n" + name + "\n/livecmd add " + name, { reply_to_message_id: msg.message_id });
      }
      if (action === "add") return bot.sendMessage(msg.chat.id, "✅ " + add(bot, args[1]) + " যোগ ও Hot Reload হয়েছে। Restart লাগেনি।", { reply_to_message_id: msg.message_id });
      if (action === "bulkadd") {
        const names = Array.from(new Set(args.slice(1).map(safeName))).slice(0, 30);
        if (!names.length) throw new Error("Pending filename দাও।");
        for (const name of names) check(name, fs.readFileSync(path.join(PENDING, name), "utf8"));
        const ok = [], bad = [];
        for (const name of names) { try { ok.push(add(bot, name)); } catch (e) { bad.push(name + ": " + e.message); } }
        return bot.sendMessage(msg.chat.id, "BULK ADD\nAdded: " + ok.length + "\n" + ok.join("\n") + (bad.length ? "\nFailed:\n" + bad.join("\n") : ""), { reply_to_message_id: msg.message_id });
      }
      if (action === "pending") {
        const p = paginate(fs.readdirSync(PENDING).filter(x => x.endsWith(".js")).sort(), Number(args[1] || 0));
        return bot.sendMessage(msg.chat.id, "PENDING FILES\n" + (p.lines.join("\n") || "কোনো Pending ফাইল নেই।") + "\nPage " + (p.current + 1) + "/" + p.total, { reply_to_message_id: msg.message_id });
      }
      if (action === "list") {
        const p = paginate(Array.from(bot.commands.keys()).sort(), Number(args[1] || 0));
        return bot.sendMessage(msg.chat.id, "ACTIVE COMMANDS (" + bot.commands.size + ")\n" + (p.lines.join("\n") || "কোনো command নেই।") + "\nPage " + (p.current + 1) + "/" + p.total + "\nNext: /livecmd list " + (p.current + 1), { reply_to_message_id: msg.message_id });
      }
      throw new Error("ব্যবহার: stage / check / add / bulkadd / pending / list");
    } catch (e) { return bot.sendMessage(msg.chat.id, "❌ LIVE CMD ERROR\n" + String(e.message || e).slice(0, 2000), { reply_to_message_id: msg.message_id }); }
  }
};
