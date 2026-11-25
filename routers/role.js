const express = require("express");
const router = express.Router();

const getDb = require('../db/mongodb');
var generateId = require('../resurs/functions/getid');
const validate = require("../resurs/validate/role");
var auth = require("../middlewire/auth");




router.get("/get/role/:id", auth, async (req, res) => {
    let id = parseInt(req.params.id);
    if (!id) {
        return res.status(400).json({ error: 'id xato berildi, id butun son qiymat bo\'lishi shart' });
    }
    let role = await (await getDb()).role.getRole(id);
    if (!role) {
        return res.status(404).json({ error: 'ushbu idga mos role to\'pilmadi!' });
    }
    res.json(
        role
    );
})

router.get('/get/all', auth, async (req, res) => {
    let roles = await (await getDb()).role.getRoleAll();
    res.json(
        roles
    );
})

router.post('/add', auth, async (req, res) => {
    const { error } = validate(req.body, "add");
    if (error) {
        return res.status(400).send(error.details[0].message)
    }
    let body = req.body;
    let role_int = await (await getDb()).role.getRoleForObj({ name: body.name });
    if (role_int.length > 0) {
        return res.status(400).json({ error: 'ushbu  qiymatlar allaqachon kritilgan' });
    }
    let role = {
        id: generateId(),
        ...body
    };
    let result = await (await getDb()).role.addRole(role);
    if (result.hasOwnProperty('error')) {
        return res.status(400).json(
            result
        );
    }
    console.log(result);
    res.json(
        role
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

    let role = await (await getDb()).role.getRole(id);

    if (body.hasOwnProperty("name") && role.name != body.name) {
        let role_int = await (await getDb()).role.getRoleForObj({ name: body.name });
        if (role_int.length > 0) {
            return res.status(400).json({ error: 'ushbu  qiymatlar allaqachon kritilgan' });
        }
    }


    if (!role) {
        return res.status(404).json({ error: 'ushbu idga mos role to\'pilmadi!' });
    }

    let result = await (await getDb()).role.update(id, body);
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

    let role = await (await getDb()).role.getRole(id);
    if (!role) {
        return res.status(404).json({ error: 'ushbu idga mos role to\'pilmadi!' });
    }
    let result = await (await getDb()).role.delete(id);
    res.json(
        role
    );
})

module.exports = router;