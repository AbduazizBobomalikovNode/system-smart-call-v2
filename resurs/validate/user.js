const Joi = require('joi');

function Validate(xabar, method) {
    const sxema1 = Joi.object({
        login: Joi.string().min(3).max(30).required(),
        password: Joi.string().min(6).max(150).required(),
        phone: Joi.string().min(5).max(30).required(),
        iddevice: Joi.number().required(),
        idrole: Joi.number().required(),
    });
    const sxema2 = Joi.object({
        login: Joi.string().min(3).max(30),
        password: Joi.string().min(6).max(150),
        phone: Joi.string().min(5).max(30),
        iddevice: Joi.number(),
        idrole: Joi.number(),
    });

    if (method == 'add')
        return sxema1.validate(xabar);


    return sxema2.validate(xabar);
}

module.exports = Validate;