const express = require("express");
const router = express.Router();

const getDb = require('../db/mongodb');
var generateId = require('../resurs/functions/getid');
const validate = require("../resurs/validate/device");
var auth = require("../middlewire/auth");



router.get("/get/device/:id", auth, async (req, res) => {
    let id = parseInt(req.params.id);
    if (!id) {
        return res.status(400).json({ error: 'id xato berildi, id butun son qiymat bo\'lishi shart' });
    }
    let device = await (await getDb()).device.getDevice(id);
    if (!device) {
        return res.status(404).json({ error: 'ushbu idga mos qurilma to\'pilmadi!' });
    }
    res.json(
        device
    );
})



router.get('/get/all', auth, async (req, res) => {
    let device = await (await getDb()).device.getDeviceAll();
    res.json(
        device
    );
})

router.post('/add', auth, async (req, res) => {
    const { error } = validate(req.body, "add");
    if (error) {
        return res.status(400).send(error.details[0].message)
    }
    let body = req.body;
    let device_int = await (await getDb()).device.getDeviceObj({ ...body });
    if (device_int.length > 0) {
        return res.status(400).json({ error: 'ushbu  qiymatlar allaqachon kritilgan' });
    }
    let device = {
        id: generateId(),
        ...body,
        update:false,
        wifi_update:false,
        wifi_login:"esp8266",
        wifi_password:"12341234",
    }

    let result = await (await getDb()).device.addDevice(device);
    if (result.hasOwnProperty('error')) {
        return res.status(400).json(
            result
        );
    }
    console.log(result);
    res.json(
        device
    );
})

router.put('/update/:id', auth, async (req, res) => {
    const { error } = validate(req.body);
    if (error) {
        return res.status(400).send(error.details[0].message)
    }
    let body = req.body;

    let id = parseInt(req.params.id);

    if (!id) {
        return res.status(400).json({ error: 'id xato berildi, id butun son qiymat bo\'lishi shart' });
    }

    if (!body) {
        return res.status(400).json({ error: 'no\'tog\'ri so\'rov. bosh qiymat yuborilgan.' });
    }

    if (body.hasOwnProperty("id")) {
        return res.status(400).json({ error: 'id qiymatini o\'zgartirib bo\'lmaydi.' });
    }



    let device = await (await getDb()).device.getDevice(id);
    if (!device) {
        return res.status(404).json({ error: 'ushbu idga mos qurilma to\'pilmadi!' });
    }
    
    if (body.hasOwnProperty("name")) {
        let device_int = await (await getDb()).device.getDeviceObj({ ...body });
        if (device_int.length > 0 && device.name != device_int.name) {
            return res.status(400).json({ error: 'ushbu  qiymatlar allaqachon kritilgan' });
        }
    }
    if (body.hasOwnProperty("token")) {
        let device_int = await (await getDb()).device.getDeviceObj({ ...body });
        if (device_int.length > 0 && device.token != device_int.token) {
            return res.status(400).json({ error: 'ushbu  qiymatlar allaqachon kritilgan' });
        }
    }


    body.update = true;
    let result = await (await getDb()).device.update(id, body);
    if (result.hasOwnProperty('error')) {
        return res.status(400).json(
            result
        );
    }
    res.json(
        result
    );
})

router.delete('/delete/:id', auth, async (req, res) => {
    let id = parseInt(req.params.id);
    if (!id) {
        return res.status(400).json({ error: 'id xato berildi, id butun son qiymat bo\'lishi shart' });
    }

    let device = await (await getDb()).device.getDevice(id);
    if (!device) {
        return res.status(404).json({ error: 'ushbu idga mos qurilma to\'pilmadi!' });
    }

    let result = await (await getDb()).device.delete(id);
    res.json(
        device
    );
})

module.exports = router;