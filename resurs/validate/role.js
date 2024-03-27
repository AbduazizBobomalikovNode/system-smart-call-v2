const Joi = require('joi');

function Validate(xabar, method) {
    const sxema1 = Joi.object({
        name: Joi.string().min(1).max(50).required(),
        licence: Joi.string().min(2).max(1000).required()
    });
    const sxema2 = Joi.object({
        name: Joi.string().min(1).max(50),
        licence: Joi.string().min(2).max(1000)
    });

    if (method == 'add')
        return sxema1.validate(xabar);


    return sxema2.validate(xabar);
}

module.exports = Validate;