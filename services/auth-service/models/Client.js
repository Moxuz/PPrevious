const mongoose = require('mongoose');

const clientSchema = new mongoose.Schema({
    client_id: {
        type: String,
        required: true,
        unique: true
    },
    client_secret: {
        type: String,
        required: true
    },
    name: {
        type: String,
        required: true
    },
    redirect_uris: [{
        type: String,
        required: true
    }],
    scopes: [{
        type: String,
        required: true
    }],
    createdAt: {
        type: Date,
        default: Date.now
    }
});

module.exports = mongoose.model('Client', clientSchema); 