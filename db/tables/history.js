var searchError = require('../../resurs/functions/erors');

function History(table) {
    this.getHistoryObj = async (obj) => {
        const result = await table.find(obj, {
            projection: { _id: 0 }
        }).toArray();
        return result;
    };
    this.getHistory = async (id) => {
        const result = await table.findOne({ id: id }, { projection: { _id: 0 } })
            .then(result => {
                return result;
            })
            .catch(err => {
                console.error(`Task topilmadi: ${err}`)
                return false;
            })
        return result;
    };
    this.getHistoryDevice = async (id) => {
        const result = await table.find({ iddevice: id }, { projection: { _id: 0 } })
            .sort({ date: 1, iddevice: 1 }).toArray()
        return result;
    };
    this.getHistoryAll = async () => {
        const result = await table.find({}, { projection: { _id: 0 } })
            .sort({ date: 1 }).toArray()
        return result;
    };
    this.addHistory = async (history) => {
        const result = await table
            .insertOne(history)
            .catch((err) => {
                let error = { error: [] };
                searchError(err, null, error);
                return error;
            });
        return result;
    };
    this.update = async (id, history) => {
        const result = await table
            .updateMany({ id: id }, {
                $set: history,
                $currentDate: { lastModified: true }
            }).catch(err => {
                let error = { error: [] };
                searchError(err, null, error);
                return error;
            });
        const history_demo = await this.getHistory(id);
        return history_demo;
    };
    this.delete = async (id) => {
        const result = await table.deleteOne({ id: id })
        return result;
    }
}

module.exports = History;
/*
getHistory()
getHistoryUser()
getHistoryAll()
addHistory()
update()
delete()
*/