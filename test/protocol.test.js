// Qurilma protokoli integratsion testi: haqiqiy HTTP + Socket.io, DB esa xotiradagi soxta.
// Ishga tushirish: npm test
const test = require("node:test");
const assert = require("node:assert/strict");
const { io } = require("socket.io-client");
const { createServer } = require("../index");

function makeDb() {
  const devices = [
    { id: 1, token: "tok-A", update: false, wifi_login: "wifiA", wifi_password: "passA" },
    { id: 2, token: "tok-B", update: false, wifi_login: "wifiB", wifi_password: "passB" },
    { id: 3, token: "tok-C", update: false, wifi_login: "wifiC", wifi_password: "passC" },
  ];
  // ataylab tartibsiz: server kun, keyin vaqt bo'yicha saralashi kerak (DB shuni qiladi)
  const tasks = [
    { iddevice: 1, day: 2, time: "08:30" },
    { iddevice: 1, day: 1, time: "09:15" },
    { iddevice: 1, day: 1, time: "08:30" },
    { iddevice: 2, day: 3, time: "10:00" },
  ];
  const stats = { getSchedule: 0, getTokens: 0, updates: [] };
  const db = {
    device: {
      getTokens: async () => { stats.getTokens++; return devices.map(({ id, token, update }) => ({ id, token, update })); },
      getDeviceObj: async ({ token }) => devices.filter((d) => d.token === token),
      update: async (id, patch) => { stats.updates.push([id, patch]); Object.assign(devices.find((d) => d.id === id), patch); },
    },
    task: {
      getSchedule: async () => {
        stats.getSchedule++;
        return tasks.slice().sort((a, b) => a.day - b.day || a.time.localeCompare(b.time));
      },
    },
  };
  return { db, devices, stats };
}

async function boot() {
  const fake = makeDb();
  const srv = createServer(async () => fake.db, { refreshMs: 3600 * 1000 });
  const port = await srv.start(0);
  const base = `http://127.0.0.1:${port}`;
  const post = async (path, token) => {
    const r = await fetch(base + path, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ token }) });
    return { status: r.status, text: await r.text() };
  };
  const ring = (deviceToken) => new Promise((resolve) => {
    const s = io(base);
    s.on("connect", () => { s.emit("rington", { deviceToken, text: "c" }); setTimeout(() => { s.close(); resolve(); }, 100); });
  });
  return { ...fake, srv, base, post, ring };
}

test("jadval: bitta so'rovda, 'kun:vaqt' formatida", async (t) => {
  const { srv, post, stats } = await boot();
  t.after(() => srv.stop());
  assert.equal(stats.getSchedule, 1);
  assert.equal(stats.getTokens, 1);
  assert.deepEqual(JSON.parse((await post("/update", "tok-A")).text), ["1:08:30", "1:09:15", "2:08:30"]);
  assert.deepEqual(JSON.parse((await post("/update", "tok-B")).text), ["3:10:00"]);
  assert.equal((await post("/update", "tok-C")).text, "[]");
  assert.equal((await post("/update", "yoq-token")).text, "[]");
});

test("oddiy javoblar: /, /time, bo'sh poll", async (t) => {
  const { srv, base, post } = await boot();
  t.after(() => srv.stop());
  assert.equal(await (await fetch(base + "/")).text(), "sever ishlamoqada");
  const time = await (await fetch(base + "/time")).json();
  assert.match(String(time.time), /^\d{13}$/);
  assert.equal((await post("/", "tok-A")).text, "sever ishlamoqada");
});

test("qo'ng'iroq faqat maqsadli qurilmaga boradi va tugaydi", async (t) => {
  const { srv, post, ring } = await boot();
  t.after(() => srv.stop());
  await ring("tok-A");
  assert.equal((await post("/", "tok-A")).text, "true");
  assert.equal((await post("/", "tok-B")).text, "sever ishlamoqada");
  await new Promise((r) => setTimeout(r, 1100));
  assert.equal((await post("/", "tok-A")).text, "sever ishlamoqada");
});

test("update bayrog'i to'g'ri qurilmaga yetadi va faqat bir marta", async (t) => {
  const { srv, post, devices, stats } = await boot();
  t.after(() => srv.stop());
  devices[1].update = true; // B
  await srv.reflesh();
  assert.equal((await post("/", "tok-A")).text, "sever ishlamoqada");
  assert.equal((await post("/", "tok-B")).text, "update");
  assert.deepEqual(stats.updates, [[2, { update: false }]]);
  assert.equal(devices[0].update, false);
  assert.equal((await post("/", "tok-B")).text, "sever ishlamoqada");
  await srv.reflesh();
  assert.equal((await post("/", "tok-B")).text, "sever ishlamoqada");
});

test("noma'lum token update kutilayotganda serverni yiqitmaydi", async (t) => {
  const { srv, post, devices } = await boot();
  t.after(() => srv.stop());
  devices[1].update = true;
  await srv.reflesh();
  assert.equal((await post("/", "noma'lum")).text, "sever ishlamoqada");
  assert.equal((await post("/", "tok-B")).text, "update");
});

test("new_password: sehrli token qurilmalarga alohida yetkaziladi; parol endpointi", async (t) => {
  const { srv, post } = await boot();
  t.after(() => srv.stop());
  assert.equal((await post("/update", "new_password")).text, "[]");
  assert.equal((await post("/", "tok-A")).text, "new_password");
  assert.equal((await post("/", "tok-A")).text, "sever ishlamoqada");
  assert.equal((await post("/", "tok-B")).text, "new_password");
  assert.equal((await post("/update/password", "tok-A")).text, "wifiA;passA");
  assert.equal((await post("/update/password", "yoq")).text, "esp8266;12341234");
});
