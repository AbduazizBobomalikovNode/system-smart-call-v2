const express = require("express");
const router = express.Router();
const getDb = require('../db/mongodb');
var generateId = require("../resurs/functions/getid");
const validate = require("../resurs/validate/task");
var auth = require("../middlewire/auth");


router.get("/get/task/:id",  auth,async (req, res) => {
    let id = parseInt(req.params.id);
    if (!id) {
        return res.status(400).json({ error: 'id xato berildi, id butun son qiymat bo\'lishi shart' });
    }
    let task = await (await getDb()).task.getTask(id);
    if (!task) {
        return res.status(404).json({ error: 'ushbu idga mos vazifa to\'pilmadi!' });
    }
    res.json(
        task
    ); 
})

router.get("/get/user/:id",  auth,async (req, res) => {
    let id = parseInt(req.params.id);
    if (!id) {
        return res.status(400).json({ error: 'id xato berildi, id butun son qiymat bo\'lishi shart' });
    }
    const user = await (await getDb()).user.getUser(id);
    if (!user) {
        return res.status(404).json({ error: 'ushbu idga mos foydalanuvchi to\'pilmadi!' });
    }
    let tasks = await (await getDb()).task.getTaskUser(id);
    res.json(
        tasks
    );
});

router.get("/get/device/:id",  auth,async (req, res) => {
    let id = parseInt(req.params.id);
    if (!id) {
        return res.status(400).json({ error: 'id xato berildi, id butun son qiymat bo\'lishi shart' });
    }
    const device = await (await getDb()).device.getDevice(id);
    if (!device) {
        return res.status(404).json({ error: 'ushbu idga mos qurilma to\'pilmadi!' });
    }
    let tasks = await (await getDb()).task.getTaskDevice(id);
    res.json(
        tasks
    );
});


router.get("/get/device/token/:token",  auth,async (req, res) => {
    let token = req.params.token;
    if (!token) {
        return res.status(400).json({ error: 'token xato berildi, token bosh bolmasligi shart' });
    }
    const device = await (await getDb()).device.getDeviceObj({token:token});
    if (device.length<1) {
        return res.status(404).json({ error: 'ushbu tokenga mos qurilma to\'pilmadi!' });
    }
    console.log(device,token)
    let tasks = await (await getDb()).task.getTaskDevice(device[0].id);
    res.json(
        tasks
    );
});


router.get('/get/all',  auth,async (req, res) => {
    let task = await (await getDb()).task.getTaskAll();
    res.json(
        task
    );
});

router.post('/add',  auth,async (req, res) => {
    console.log(req.user);
    const { error } = validate(req.body, "add");
    if (error) {
        return res.status(400).send(error.details[0].message)
    }
    let body = req.body;

    let tasks =await (await getDb()).task.getTaskObj({...body});
    if(tasks.length > 0){
        return res.status(400).json({ error: 'ushbu  qiymatlar allaqachon kritilgan' });
    }
    
    let task = {
        id: generateId(),
        ...body
    };

    task.is_disabled = true;
    task.iduser = req.user.id;
    task.idrole = req.user.idrole;
    task.iddevice = req.user.iddevice;

    
    let devise =  await (await getDb()).device.update(task.iddevice, {update:true});
    console.log("task.jd  devise:",devise);
    let result = await (await getDb()).task.addTask(task);
    if (result.hasOwnProperty('error')) {
        return res.status(400).json(
            result
        );
    }
    console.log(result);

    res.json(
        task
    );
});

router.put('/update/:id',  auth,async (req, res) => {
    const { error } = validate(req.body);
    if (error) {
        return res.status(400).send(error.details[0].message)
    }
    let body = req.body;
    let id = Number(req.params.id);
    
    if (!id) {
        return res.status(400).json({ error: 'id xato berildi, id butun son qiymat bo\'lishi shart' });
    }

    if (!body) {
        return res.status(400).json({ error: 'no\'tog\'ri so\'rov. bosh qiymat yuborilgan.' });
    }

    if (body.hasOwnProperty("id")) {
        return res.status(400).json({ error: 'id qiymatini o\'zgartirib bo\'lmaydi.' });
    }

    let task = await (await getDb()).task.getTask(id);
    if (!task) {
        return res.status(404).json({ error: 'ushbu idga mos vazifa to\'pilmadi!' });
    }
    let result = await (await getDb()).task.update(id, body);
    if (result.hasOwnProperty('error')) {
        return res.status(400).json(
            result
        );
    }

    res.json(
        result
    );
});

router.delete('/delete/:id', auth, async (req, res) => {
    let id = parseInt(req.params.id);
    if (!id) {
        return res.status(400).json({ error: 'id xato berildi, id butun son qiymat bo\'lishi shart' });
    }
    let task = await (await getDb()).task.getTask(id);
    if (!task) {
        return res.status(404).json({ error: 'ushbu idga mos vazifa to\'pilmadi!' });
    }
    let result = await (await getDb()).task.delete(id);
    res.json(
        task
    );
});

module.exports = router;
