const { MongoClient, ServerApiVersion } = require('mongodb');
const config = require('config');
//...
const URL_MONGO = config.get('Customer.URL_MONGO');

const uri = URL_MONGO?URL_MONGO : '';
const client = new MongoClient(uri, {
    serverApi: {
        version: ServerApiVersion.v1,
        strict: true,
        deprecationErrors: true,
    }
});

var db = null;
const role = require("./tables/role");
const user = require("./tables/user");
const task = require("./tables/task");
const device = require("./tables/device");
const history = require("./tables/history");


class Db {
    constructor() {
        this.buffer = (async function () {
            await client.connect();
            db = await client.db('smart_call');
            // await sxema(db);
            return {
                role: new role(db.collection("role")),
                user: new user(db.collection("user")),
                task: new task(db.collection("task")),
                device: new device(db.collection("device")),
                history: new history(db.collection("history")),
                close: function () {
                    client.close();
                }
            }
        })();
    }
    async Main() {
        return this.buffer;
    }
}

module.exports = new Db().Main();


