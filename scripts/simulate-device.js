#!/usr/bin/env node
/*
 * Dev tool: ESP8266 qurilmasini va panelni taqlid qiladi (maxfiy ma'lumotlarsiz).
 *
 * Qurilma rejimi (har `--interval` ms da server so'raladi):
 *   node scripts/simulate-device.js --url http://localhost:4000 --token TOKEN [--name A-sinf] [--interval 1000] [--duration 0]
 *     GET  /time             -> server vaqti
 *     POST /update           -> jadval ["kun:vaqt", ...]
 *     POST /                 -> "true" (qo'ng'iroq), "update", "new_password" yoki bo'sh javob
 *     POST /update/password  -> "wifi_login;wifi_password"
 *
 * Panel rejimi (Socket.io "rington" hodisasi, socket.io-client kerak: npm install):
 *   node scripts/simulate-device.js --url http://localhost:4000 --ring TOKEN
 */
const args = {};
for (let i = 2; i < process.argv.length; i++) {
  const a = process.argv[i];
  if (a.startsWith("--")) {
    const next = process.argv[i + 1];
    if (next === undefined || next.startsWith("--")) args[a.slice(2)] = true;
    else { args[a.slice(2)] = next; i++; }
  }
}

if (args.help || args.h || (!args.token && !args.ring)) {
  console.log("Foydalanish:\n  node scripts/simulate-device.js --url URL --token TOKEN [--name NOM] [--interval ms] [--duration sek]\n  node scripts/simulate-device.js --url URL --ring TOKEN");
  process.exit(args.help || args.h ? 0 : 1);
}

const url = String(args.url || "http://localhost:4000").replace(/\/+$/, "");
const name = String(args.name || args.token || "panel");
const pad = (n, l = 2) => String(n).padStart(l, "0");
const stamp = () => {
  const d = new Date();
  return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}.${pad(d.getMilliseconds(), 3)}`;
};
const log = (who, msg) => console.log(`${stamp()} [${who}] ${msg}`);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function post(path, token) {
  const res = await fetch(url + path, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ token }),
  });
  return res.text();
}

async function fetchSchedule(token, who) {
  const list = JSON.parse(await post("/update", token));
  log(who, `jadval: ${list.length} ta yozuv ${JSON.stringify(list)}`);
}

async function runDevice() {
  const token = String(args.token);
  const who = name;
  const interval = Number(args.interval || 1000);
  const until = args.duration ? Date.now() + Number(args.duration) * 1000 : Infinity;
  const t = JSON.parse(await (await fetch(url + "/time")).text());
  log(who, `ulandi, server vaqti ${new Date(t.time).toISOString()}`);
  await fetchSchedule(token, who);
  let idle = 0;
  while (Date.now() < until) {
    let text;
    try {
      text = await post("/", token);
    } catch (err) {
      log(who, `server javob bermadi: ${err.cause ? err.cause.code : err.message}`);
      await sleep(interval);
      continue;
    }
    if (text === "true") {
      idle = 0;
      log(who, "RING! qo'ng'iroq chalindi");
    } else if (text === "update") {
      idle = 0;
      log(who, "server: update -> jadval qayta yuklanadi");
      await fetchSchedule(token, who);
    } else if (text === "new_password") {
      idle = 0;
      const [login] = (await post("/update/password", token)).split(";");
      log(who, `server: new_password -> wifi login "${login}", parol yangilandi`);
    } else {
      if (idle % 4 === 0) log(who, `poll -> bo'sh (${text})`);
      idle++;
    }
    await sleep(interval);
  }
}

async function runPanel() {
  let io;
  try {
    ({ io } = require("socket.io-client"));
  } catch {
    console.error("socket.io-client topilmadi: `npm install` ni ishga tushiring.");
    process.exit(1);
  }
  const token = String(args.ring);
  const socket = io(url, { reconnection: false });
  socket.on("connect_error", (err) => {
    log("panel", `ulanib bo'lmadi: ${err.message}`);
    process.exit(1);
  });
  socket.on("connect", () => {
    log("panel", "Socket.io ulandi");
    socket.emit("rington", { deviceToken: token, text: "c" });
    log("panel", `rington yuborildi -> ${token}`);
    setTimeout(() => { socket.close(); process.exit(0); }, 300);
  });
}

(args.ring ? runPanel() : runDevice()).catch((err) => {
  console.error(err.cause ? err.cause.code || err.message : err.message);
  process.exit(1);
});
