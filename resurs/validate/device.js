const Joi = require('joi');

function Validate(xabar, method) {
    const sxema1 = Joi.object({
        name: Joi.string().min(3).max(50).required(),
        token: Joi.string().min(3).max(70).required(),
    });
    const sxema2 = Joi.object({
        name: Joi.string().min(3).max(50),
        token: Joi.string().min(3).max(70),
        update: Joi.bool(),
        wifi_update: Joi.bool(),
        wifi_login: Joi.string().max(20),
        wifi_password: Joi.string().max(16),
    });

    if (method == 'add')
        return sxema1.validate(xabar);


    return sxema2.validate(xabar);
}

module.exports = Validate;