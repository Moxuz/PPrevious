const mongoose = require('mongoose');

const authorizationCodeSchema = new mongoose.Schema({
    code: {
        type: String,
        required: true,
        unique: true
    },
    client_id: {
        type: String,
        required: true
    },
    user_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    redirect_uri: {
        type: String,
        required: true
    },
    scope: {
        type: String,
        required: true
    },
    expires_at: {
        type: Date,
        required: true
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

module.exports = mongoose.model('AuthorizationCode', authorizationCodeSchema); 