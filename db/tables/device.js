var searchError = require('../../resurs/functions/erors');

function Device(table) {
    this.getDeviceObj = async(obj) => {
        const result = await table.find(obj, {
            projection: { _id: 0 }
        }).toArray();
        return result;
    }
    this.getDevice = async(id) => {
        const result = await table.findOne({ id: id }, { projection: { _id: 0 } })
            .then(result => {
                return result;
            })
            .catch(err => {
                console.error(`Qurilma topilmadi: ${err}`)
                return false;
            })
        return result;
    }
    this.getDeviceAll = async() => {
        const result = await table.find({}, { projection: { _id: 0 } })
            .sort({ name: 1 }).toArray()
        return result;
    }
    // Qurilma protokoli uchun yengil ro'yxat: faqat id, token va update bayrog'i.
    this.getTokens = async() => {
        return table.find({}, { projection: { _id: 0, id: 1, token: 1, update: 1 } }).toArray();
    }
    this.addDevice = async(device) => { 
        const result = await table
            .insertOne(device)
            .catch((err) => {
                let error = { error: [] };
                searchError(err, null, error);
                return error;
            });
        return result;
    }
    this.update = async(id, device) => {
        const result = await table
            .updateMany({ id: id }, {
                $set: device,
                $currentDate: { lastModified: true }
            }).catch(err => {
                let error = { error: [] };
                searchError(err, null, error);
                return error;
            });
        const devicex = await this.getDevice(id);
        return devicex;
    }
    this.delete = async(id) => {
        const result = await table.deleteOne({ id: id })
        return result;
    }
}


module.exports = Device;
/*
getDevice()
getDeviceAll()
addDevice()
update()
delete()
*/