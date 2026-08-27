require('dotenv').config();
const express = require("express");
const app = express();
var http = require("http").Server(app);
var io = require("socket.io")(http, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"],
  },
});

const config = require('config');
const PORT = config.get('Customer.PORT');

var db = require("./db/mongodb");
setTimeout(async () => {
  db = await db;
}, 100);



const taskRouter = require("./routers/task");
const userRouter = require("./routers/user");
const roleRouter = require("./routers/role");
const deviceRouter = require("./routers/device");
const historyRouter = require("./routers/history");
const authRouter = require("./routers/auth");


app.use(express.json());
app.use("/api/task", taskRouter);
app.use("/api/user", userRouter);
app.use("/api/role", roleRouter);
app.use("/api/device", deviceRouter);
app.use("/api/history", historyRouter);
app.use("/api/auth", authRouter);

var task = [];
const rington = [];
let device_update = false;
let device_wifi_update = false;
let device_rington = false;

// const reflesh = async () => {
//   task = [];
//   let tasks = await (await db).task.getTaskObj({ day: (new Date()).getDay() });
//   console.log(`${task.length} ta task topildi   ${(new Date()).getDay()} - kun uchun.`);
//   if (tasks.length > 0) {
//     let devices = await (await db).device.getDeviceAll();
//     for (let index = 0; index < devices.length; index++) {
//       const element = devices[index];
//       devices[`f${element.id}`] = element;
//       delete devices[index];
//     }
//     if (tasks.length > 0) {
//       const sparseKeys = Object.keys(devices);
//       for (const iterator of tasks) {
//         if (sparseKeys.includes(`f${iterator.iddevice}`)) { 
//           let index = devices[`f${iterator.iddevice}`].token;
//           task[index] = task[index] ? task[index] : [];
//           if (!task.includes(iterator.time)) {
//             task[index].push(iterator.time);
//           }
//         }
//       }
//       console.log(task);
//     }
//   }
// };

const reflesh = async () => {
  task = [];
  let devices =await (await db).device.getDeviceAll();
  for (let index = 0; index < devices.length; index++) {
    const element = devices[index];
    if(element.update){
      //console.log(element);
      device_update = true;
    }
    let tasks = await (await db).task.getTaskObj({iddevice:element.id});
    let time = [];
    for (let index = 0; index < tasks.length; index++) {
      const j = tasks[index];
      time.push(j.day + ":" +j.time); 
    }
    task[element.token]= time;
  }
  console.log(task);
};

setInterval(reflesh, 1000 * 5);

app.get("/", (req, res) => {
  res.send("sever ishlamoqada");
});

app.post("/",async (req, res) => {
   //console.log("sever ishlamoqada");
  let token = req.body.token;
  // console.log("index.js get devise:",devise);
  if (device_update) {
      let devise =  await (await db).device.getDeviceObj({token:token});
      let devise1 =  await (await db).device.update(devise[0].id, {update:false});
      console.log("index.js update  devise:",devise);
      device_update = false;
      return res.send("update");
  } 
  if (rington[token]) {
    device_rington = rington[token].time > new Date().valueOf();
    if (device_rington) {
      return res.send("true");
    }
  }
  if (device_wifi_update) {
      device_wifi_update = false;
      return res.send("new_password");
  }
  
  res.send("sever ishlamoqada");
});

app.get("/time",(req, res) => {
    let time = (new Date()).valueOf();
    res.status(200).json({time:time});
});

app.post("/update",async (req, res) => {
  let token = req.body.token;
  console.log("update data device:",token);
  if (token == "reflash") {
    device_update = true;
  } else if (task[token]) {
    
    return res.json(task[token]);
  }else if (token == "new_password") {
    device_wifi_update = true;
  }
  console.log(token);
  res.json([]);
});

app.post("/update/password",async (req, res) => {
  let token = req.body.token;
  let device = await (await db).device.getDeviceObj({token:token})
  if (device.length>0) {
    return res.send(`${device[0].wifi_login};${device[0].wifi_password}`);
  }
  res.send("esp8266;12341234");
});

io.on("connection", (socket) => {
  console.log("Foydalanuvchi ulandi: ", socket.id);
  socket.on("rington", async (message) => {
    if (message.deviceToken) {
      rington[message.deviceToken] = rington[message.deviceToken] ? rington[message.deviceToken] : {
        time:new Date().valueOf(),
        message:0,
        is_read:false,
        rington:0
    };
      if (message.text === "c") {
        rington[message.deviceToken].time = new Date().valueOf() + 1000;
        rington[message.deviceToken].message += 1;
        rington[message.deviceToken].is_read = true;
        console.log(rington[message.deviceToken],message.deviceToken);
        
      }
    }
  });
  socket.on("disconnect", () => {
    console.log("Foydalanuvchi chiqdi:", socket.id);
  });
});
setInterval(() => {
  for (const key in rington) {
    if (Object.hasOwnProperty.call(rington, key)) {
      const element = rington[key];
      if (element.is_read && element.time < new Date().valueOf()) {
        rington[key].rington++;
        rington[key].is_read = false;
      }
    }
  }
}, 1000);



http.listen(PORT || 8080, function () {
  console.log((PORT || 8080) + " port eshtilyapti.");
  process.env.TZ = "Asia/Tashkent";      
  reflesh();
});