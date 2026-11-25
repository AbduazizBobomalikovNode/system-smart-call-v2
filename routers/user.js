const express = require("express");
const router = express.Router();

const getDb = require('../db/mongodb');
var generateId = require('../resurs/functions/getid');
const validate = require("../resurs/validate/user");
var auth = require("../middlewire/auth");


router.get("/get/user/:id", auth, async (req, res) => {
    let id = parseInt(req.params.id);
    if (!id) {
        return res.status(400).json({ error: 'id xato berildi, id butun son qiymat bo\'lishi shart' });
    }
    let user = await (await getDb()).user.getUser(id);
    if (!user) {
        return res.status(404).json({ error: 'ushbu idga mos foydalanuvchi to\'pilmadi!' });
    }
    res.json(
        user
    );
})
// router.get("/get/profile",  async (req, res) => {
//     let user_id = req.user.id;
//     let country_id = req.user.idcountry;
//     let profile = { ...req.user };
//     {
//         delete profile.idcountry;
//         delete profile.exp;
//         delete profile.limit;
//         delete profile.iat;
//         delete profile.licence;
//     }
//     let partners = await db.partner.getPartnerUser(user_id);
//     profile.partners = partners;

//     let myCard = await db.cardHasUser.getCardHasUserForUser(user_id);
//     profile.cards = myCard;

//     let Country = await db.country.getCountry(country_id);
//     profile.country = Country;

//     let documents = await db.document.getDocumentUser(user_id);
//     profile.documents = documents;

//     let devices = await db.device.getDeviceUser(user_id);
//     profile.devices = devices;

//     let payments = await db.payments.getPaymentsUser(user_id);
//     profile.payments = payments;

//     logger.action(db, "user  router ", req.originalUrl, req.user.id);
//     res.status(200).json(
//         profile
//     );
// })


router.get("/get/role/:id", auth, async (req, res) => {
    let id = parseInt(req.params.id);
    if (!id) {
        return res.status(400).json({ error: 'id xato berildi, id butun son qiymat bo\'lishi shart' });
    }
    const role = await (await getDb()).role.getRole(id);
    if (!role) {
        return res.status(404).json({ error: 'ushbu idga mos role to\'pilmadi!' });
    }
    let users = await (await getDb()).user.getUserRole(id);
    res.json(
        users
    );
})

router.get("/get/device/:id", auth, async (req, res) => {
    let id = parseInt(req.params.id);
    if (!id) {
        return res.status(400).json({ error: 'id xato berildi, id butun son qiymat bo\'lishi shart' });
    }
    const device = await (await getDb()).device.getDevice(id);
    if (!device) {
        return res.status(404).json({ error: 'ushbu idga mos qurilma to\'pilmadi!' });
    }
    let devices = await (await getDb()).user.getUserDevice(id);
    res.json(
        devices
    );
})

router.get('/get/all', auth, async (req, res) => {
    let users = await (await getDb()).user.getUserAll();
    res.json(
        users
    );
})

router.post('/add', auth, async (req, res) => {
    const { error } = validate(req.body, "add");
    if (error) {
        return res.status(400).send(error.details[0].message)
    }
    req.body.iddevice = parseInt(req.body.iddevice);
    req.body.idrole = parseInt(req.body.idrole);
    let body = req.body;

    let users_int = await (await getDb()).user.getUserForObj({ phone: body.phone });
    if (users_int.length > 0) {
        return res.status(400).json({ error: 'ushbu  qiymatlar allaqachon kritilgan' });
    }

    let user = {
        id: generateId(),
        ...body
    };

    const role = await (await getDb()).role.getRole(req.body.idrole);
    const device = await (await getDb()).device.getDevice(req.body.iddevice);
    if (!role || !device) {
        return res.status(404).json(!role && !device ? {
            error: 'yuborilgan idga mos role va qurilma topilmadi to\'pilmadi!'
        } : !role ? {
            error: 'yuborilgan idga mos role topilmadi to\'pilmadi!'
        } : {
            error: 'yuborilgan idga mos qurilma topilmadi to\'pilmadi!'
        });
    }

    let result = await (await getDb()).user.addUser(user);
    if (result.hasOwnProperty('error')) {
        return res.status(400).json(
            result
        );
    }
    console.log(result);
    res.json(
        user
    );
})

router.put('/update/:id', auth, async (req, res) => {
    const { error } = validate(req.body);
    if (error) {
        return res.status(400).send(error.details[0].message)
    }
    let body = req.body;
    if (body.hasOwnProperty("idrole")) {
        req.body.idrole = parseInt(req.body.idrole);
    }
    if (body.hasOwnProperty("iddevice")) {
        req.body.iddevice = parseInt(req.body.iddevice);
    }
   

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

    let user = await (await getDb()).user.getUser(id);
    if (!user) {
        return res.status(404).json({ error: 'ushbu idga mos foydalanuvchi to\'pilmadi!' });
    }
    if (body.hasOwnProperty("phone") && user.phone != body.phone) {
        let users_int = await (await getDb()).user.getUserForObj({ phone: body.phone });
        if (users_int.length > 0) {
            return res.status(400).json({ error: 'ushbu  qiymatlar allaqachon kritilgan' });
        }
    }
    if (body.hasOwnProperty("idrole")) {
        const role = await (await getDb()).role.getRole(req.body.idrole);
        if (!role) {
            return res.status(404).json({ error: 'ushbu idga mos role to\'pilmadi!' });
        }
    }
    if (body.hasOwnProperty("iddevice")) {
        const country = await (await getDb()).device.getDevice(req.body.iddevice);
        if (!country) {
            return res.status(404).json({ error: 'ushbu idga mos qurilma to\'pilmadi!' });
        }
    }
    let result = await (await getDb()).user.update(id, body);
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
    let user = await (await getDb()).user.getUser(id);
    if (!user) {
        return res.status(404).json({ error: 'ushbu idga mos user to\'pilmadi!' });
    }
    let result = await (await getDb()).user.delete(id);
    res.json(
        user
    );
})

module.exports = router;