require('dotenv').config();
const config = require('config');
// Vaqt mintaqasi har qanday Date ishlatilishidan oldin o'rnatiladi.
process.env.TZ = config.get('Customer.TZ') || "Asia/Tashkent";

const express = require("express");
const { Server } = require("socket.io");
const getDb = require("./db/mongodb");
const safeAsync = require("./middlewire/async");

const taskRouter = require("./routers/task");
const userRouter = require("./routers/user");
const roleRouter = require("./routers/role");
const deviceRouter = require("./routers/device");
const historyRouter = require("./routers/history");
const authRouter = require("./routers/auth");

const RING_MS = 1000; // "c" buyrug'idan keyin qo'ng'iroq shu muddat "true" qaytadi
const RING_KEEP_MS = 60 * 1000; // eskirgan rington yozuvlari shu muddatdan keyin o'chiriladi
const RING_MAX = 5000; // rington jadvalining yuqori chegarasi

/**
 * Serverni yig'adi. `getDb` - MongoDB jadvallarini qaytaruvchi async funksiya
 * (testda soxta DB berish mumkin). Qurilma protokoli (yo'llar, so'rov maydonlari,
 * javob matnlari) o'zgarmagan.
 */
function createServer(getDb, { refreshMs = 5000, ringTickMs = 1000 } = {}) {
  const app = express();
  const http = require("http").Server(app);
  const io = new Server(http, {
    cors: {
      origin: "*",
      methods: ["GET", "POST"],
    },
  });

  app.use(express.json());
  app.use("/api/task", safeAsync(taskRouter));
  app.use("/api/user", safeAsync(userRouter));
  app.use("/api/role", safeAsync(roleRouter));
  app.use("/api/device", safeAsync(deviceRouter));
  app.use("/api/history", safeAsync(historyRouter));
  app.use("/api/auth", safeAsync(authRouter));

  // --- xotiradagi holat ---
  let schedule = new Map(); // token -> ["kun:vaqt", ...]
  let tokenIds = new Map(); // token -> qurilma id (DB dagi update bayrog'ini tozalash uchun)
  const pendingUpdate = new Set(); // "update" kutayotgan qurilma tokenlari
  const pendingWifi = new Set(); // "new_password" kutayotgan qurilma tokenlari
  const lastCleared = new Map(); // token -> bayroq DB da tozalangan vaqt (eskirgan o'qishni yutish uchun)
  const rington = new Map(); // token -> { time, message, is_read, rington }

  let refreshing = false;
  let lastCounts = "";

  // Bitta so'rov qurilmalar uchun + bitta so'rov vazifalar uchun, xotirada guruhlanadi.
  const reflesh = async () => {
    if (refreshing) return;
    refreshing = true;
    const started = Date.now();
    try {
      const database = await getDb();
      const [devices, rows] = await Promise.all([
        database.device.getTokens(),
        database.task.getSchedule(),
      ]);
      const byDevice = new Map();
      for (const row of rows) {
        let list = byDevice.get(row.iddevice);
        if (!list) {
          list = [];
          byDevice.set(row.iddevice, list);
        }
        list.push(row.day + ":" + row.time);
      }
      const nextSchedule = new Map();
      const nextIds = new Map();
      for (const device of devices) {
        if (typeof device.token !== "string") continue;
        nextSchedule.set(device.token, byDevice.get(device.id) || []);
        nextIds.set(device.token, device.id);
        const cleared = lastCleared.get(device.token);
        if (device.update && !(cleared >= started)) {
          pendingUpdate.add(device.token);
        }
      }
      // o'chirilgan qurilmalarning kutayotgan buyruqlarini tozalaymiz
      for (const set of [pendingUpdate, pendingWifi]) {
        for (const token of set) if (!nextSchedule.has(token)) set.delete(token);
      }
      for (const token of lastCleared.keys()) if (!nextSchedule.has(token)) lastCleared.delete(token);
      schedule = nextSchedule;
      tokenIds = nextIds;
      const counts = `${nextSchedule.size} qurilma, ${rows.length} vazifa`;
      if (counts !== lastCounts) {
        lastCounts = counts;
        console.log("reflesh:", counts);
      }
    } catch (err) {
      console.error("reflesh xatosi:", err.message);
    } finally {
      refreshing = false;
    }
  };

  const route = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
  const bodyToken = (req) => (req.body ? req.body.token : undefined);

  app.get("/", (req, res) => {
    res.send("sever ishlamoqada");
  });

  app.post("/", route(async (req, res) => {
    const token = bodyToken(req);
    if (pendingUpdate.has(token)) {
      pendingUpdate.delete(token);
      lastCleared.set(token, Infinity);
      try {
        const id = tokenIds.get(token);
        if (id !== undefined) await (await getDb()).device.update(id, { update: false });
      } catch (err) {
        console.error("update bayrog'ini tozalab bo'lmadi:", err.message);
      }
      lastCleared.set(token, Date.now());
      return res.send("update");
    }
    const ring = rington.get(token);
    if (ring && ring.time > Date.now()) {
      return res.send("true");
    }
    if (pendingWifi.delete(token)) {
      return res.send("new_password");
    }

    res.send("sever ishlamoqada");
  }));

  app.get("/time", (req, res) => {
    let time = (new Date()).valueOf();
    res.status(200).json({ time: time });
  });

  app.post("/update", (req, res) => {
    const token = bodyToken(req);
    if (token === "reflash") {
      console.log("update: reflash - barcha qurilmalarga 'update' belgilandi");
      for (const t of schedule.keys()) pendingUpdate.add(t);
    } else if (schedule.has(token)) {
      return res.json(schedule.get(token));
    } else if (token === "new_password") {
      console.log("update: new_password - barcha qurilmalarga 'new_password' belgilandi");
      for (const t of schedule.keys()) pendingWifi.add(t);
    }
    res.json([]);
  });

  app.post("/update/password", route(async (req, res) => {
    const token = bodyToken(req);
    if (typeof token === "string") {
      const device = await (await getDb()).device.getDeviceObj({ token: token });
      if (device.length > 0) {
        return res.send(`${device[0].wifi_login};${device[0].wifi_password}`);
      }
    }
    res.send("esp8266;12341234");
  }));

  // Boshqa xatolar uchun (status yo'q bo'lsa) - 500; status bor xatolar (masalan noto'g'ri JSON)
  // avvalgidek express standart ishlovchisiga o'tadi.
  app.use((err, req, res, next) => {
    if (err.status || err.statusCode || res.headersSent) return next(err);
    console.error(err);
    res.status(500).json({ error: "server xatosi" });
  });

  io.on("connection", (socket) => {
    console.log("Foydalanuvchi ulandi: ", socket.id);
    socket.on("rington", (message) => {
      if (!message || typeof message !== "object") return;
      let key = message.deviceToken;
      if (typeof key === "number") key = String(key);
      if (typeof key !== "string" || !key || key.length > 200) return;
      if (message.text === "c") {
        let entry = rington.get(key);
        if (!entry) {
          if (rington.size >= RING_MAX) return;
          entry = { time: Date.now(), message: 0, is_read: false, rington: 0 };
          rington.set(key, entry);
        }
        entry.time = Date.now() + RING_MS;
        entry.message += 1;
        entry.is_read = true;
        console.log("rington:", key, entry.message);
      }
    });
    socket.on("disconnect", () => {
      console.log("Foydalanuvchi chiqdi:", socket.id);
    });
  });

  const ringTick = () => {
    const now = Date.now();
    for (const [key, entry] of rington) {
      if (entry.is_read && entry.time < now) {
        entry.rington++;
        entry.is_read = false;
      }
      if (entry.time + RING_KEEP_MS < now) rington.delete(key);
    }
  };

  let timers = [];

  // DB ulanishini va birinchi jadvalni tayyorlab, keyin tinglashni boshlaydi.
  async function start(port) {
    await getDb();
    await reflesh();
    await new Promise((resolve, reject) => {
      http.once("error", reject);
      http.listen(port, resolve);
    });
    timers = [setInterval(reflesh, refreshMs), setInterval(ringTick, ringTickMs)];
    const actual = http.address().port;
    console.log(actual + " port eshtilyapti.");
    return actual;
  }

  async function stop() {
    timers.forEach(clearInterval);
    timers = [];
    io.close();
    if (http.listening) await new Promise((resolve) => http.close(resolve));
  }

  return {
    app, http, io, start, stop, reflesh,
    state: { schedule: () => schedule, rington, pendingUpdate, pendingWifi },
  };
}

if (require.main === module) {
  process.on("unhandledRejection", (err) => {
    console.error("unhandledRejection:", err);
  });
  const PORT = config.get('Customer.PORT');
  createServer(getDb).start(PORT || 8080).catch((err) => {
    console.error("Server ishga tushmadi:", err);
    process.exit(1);
  });
}

module.exports = { createServer };
