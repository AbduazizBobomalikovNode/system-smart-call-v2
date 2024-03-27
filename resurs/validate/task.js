const Joi = require('joi');

function Validate(xabar, method) {
    const sxema1 = Joi.object({
        name: Joi.string().min(1).max(50).required(),
        day: Joi.number().required(),
        time: Joi.string().min(1).max(35).required(),
    });
    const sxema2 = Joi.object({
        is_disabled: Joi.boolean()
    });

    if (method == 'add')
        return sxema1.validate(xabar);


    return sxema2.validate(xabar);
}

module.exports = Validate;