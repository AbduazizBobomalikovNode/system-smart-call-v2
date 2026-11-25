const { MongoClient, ServerApiVersion } = require('mongodb');
const config = require('config');
//...
const URL_MONGO = config.get('Customer.URL_MONGO');

const role = require("./tables/role");
const user = require("./tables/user");
const task = require("./tables/task");
const device = require("./tables/device");
const history = require("./tables/history");

let buffer = null;

async function connect() {
    const client = new MongoClient(URL_MONGO ? URL_MONGO : '', {
        serverApi: {
            version: ServerApiVersion.v1,
            strict: true,
            deprecationErrors: true,
        }
    });
    await client.connect();
    const db = client.db('smart_call');
    // Qurilma protokoli har 5 soniyada va har so'rovda shu maydonlar bo'yicha qidiradi.
    try {
        await Promise.all([
            db.collection("device").createIndex({ token: 1 }),
            db.collection("device").createIndex({ id: 1 }),
            db.collection("task").createIndex({ iddevice: 1, day: 1, time: 1 }),
            db.collection("task").createIndex({ id: 1 }),
        ]);
    } catch (err) {
        console.error("Indeks yaratib bo'lmadi (davom etiladi):", err.message);
    }
    return {
        role: new role(db.collection("role")),
        user: new user(db.collection("user")),
        task: new task(db.collection("task")),
        device: new device(db.collection("device")),
        history: new history(db.collection("history")),
        close: function () {
            return client.close();
        }
    };
}

// Birinchi chaqiruvda ulanadi, keyingilarida shu natijani qaytaradi.
// Ulanish xato bo'lsa keyingi chaqiruvda qayta urinadi.
function getDb() {
    if (!buffer) {
        buffer = connect().catch((err) => {
            buffer = null;
            throw err;
        });
    }
    return buffer;
}

module.exports = getDb;
