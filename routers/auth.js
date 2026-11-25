const express = require('express');
const Auth = express.Router();
const jwt = require('jsonwebtoken');
const config = require('config');
const jwt_my_key = config.get('Customer.JWT_MY_KEY');
const getDb = require('../db/mongodb');


Auth.post('/login', async (req, res) => {
    const auth = req.body;

    if (auth && typeof auth.login === 'string' && typeof auth.password === 'string') {
        const user = (await (await getDb()).user.getUserForObj({ login: auth.login }));
        if(user.length<1){
            return res.status(400).json({ error: "parol yoki login  xato!." });
        }
        const role = await (await getDb()).role.getRole(user[0].idrole);
        if(!role){
            return res.status(400).json({ error: "o'chirilgan hisob!." });
        }
        user[0].licence = JSON.parse(`${role.licence}`.replaceAll("'",'"'));;
        // console.log(user)
        user[0].role = role.name;
        if (user && user[0].password === auth.password) {
            const token = jwt.sign({ ...user[0]}, jwt_my_key);
            let device = await (await getDb()).device.getDevice(user[0].iddevice);
            if (user) {
                return res
                  .header('x-web-token', token)
                  .status(200)
                  .json({ 
                    info: 'hisobga kirish mufaqiyatli.',
                    deviceToken:device.token
                  });
            }
        } else {
            return res.status(400).json({ error: "parol yoki login  xato!." });
        }
    } else {
        return res.status(400).json({ error: "malumotlar  xato!." });
    }
});

module.exports = Auth;
















