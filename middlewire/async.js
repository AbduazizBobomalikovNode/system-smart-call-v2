// Express 4 async handlerdagi xatolarni ushlamaydi: rad etilgan promise butun jarayonni
// yiqitishi mumkin. Bu yordamchi router ichidagi har bir handlerni o'rab, xatoni next() ga uzatadi.
function safeAsync(router) {
    for (const layer of router.stack) {
        if (!layer.route) continue;
        for (const l of layer.route.stack) {
            const fn = l.handle;
            if (fn.length > 3 || fn.__safe) continue;
            l.handle = (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
            l.handle.__safe = true;
        }
    }
    return router;
}

module.exports = safeAsync;
