const express = require("express");
const router = express.Router();

const getDb = require('../db/mongodb');
var generateId = require('../resurs/functions/getid');
const validate = require("../resurs/validate/history");
var auth = require("../middlewire/auth");



router.get("/get/history/:id",  auth,async(req, res) => {
    let id = parseInt(req.params.id);
    if (!id) {
        return res.status(400).json({ error: 'id xato berildi, id butun son qiymat bo\'lishi shart' });
    }
    let history = await (await getDb()).history.getHistory(id);
    if (!history) {
        return res.status(404).json({ error: 'ushbu idga mos tarix to\'pilmadi!' });
    }
    res.json(
        history
    );
})

router.get("/get/device/:id",  auth,async (req, res) => {
    let id = parseInt(req.params.id);
    if (!id) {
        return res.status(400).json({ error: 'id xato berildi, id butun son qiymat bo\'lishi shart' });
    }
    const device = await (await getDb()).device.getDevice(id);
    if (!device) {
        return res.status(404).json({ error: 'ushbu idga mos qurilma to\'pilmadi!' });
    }
    let users = await (await getDb()).history.getHistoryDevice(id);
    res.json(
        users
    );
})


router.get('/get/all', auth,async(req, res) => {
    let history = await (await getDb()).history.getHistoryAll();
    res.json(
        history
    );
})

router.post('/add',  auth,async(req, res) => {
    const { error } = validate(req.body, "add");
    if (error) {
        return res.status(400).send(error.details[0].message)
    }
    let body = req.body;
    let history = {
        id: generateId(),
        ...body
    }

    let result = await (await getDb()).history.addHistory(history);
    if (result.hasOwnProperty('error')) {
        return res.status(400).json(
            result
        );
    }
    console.log(result);
    res.json(
        history
    );
})

router.put('/update/:id',  auth,async(req, res) => {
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

    let history = await (await getDb()).history.getHistory(id);
    if (!history) {
        return res.status(404).json({ error: 'ushbu idga mos tarix to\'pilmadi!' });
    }

    let result = await (await getDb()).history.update(id, body);
    if (result.hasOwnProperty('error')) {
        return res.status(400).json(
            result
        );
    }
    res.json(
        result
    );
})

router.delete('/delete/:id',  auth,async(req, res) => {
    let id = parseInt(req.params.id);
    if (!id) {
        return res.status(400).json({ error: 'id xato berildi, id butun son qiymat bo\'lishi shart' });
    }
    let history = await (await getDb()).history.getHistory(id);
    if (!history) {
        return res.status(404).json({ error: 'ushbu idga mos tarix to\'pilmadi!' });
    }
    let result = await (await getDb()).history.delete(id);
    res.json(
        history
    );
})

module.exports = router;