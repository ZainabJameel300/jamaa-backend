const mongoose = require('mongoose')

const roomSchema = new mongoose.Schema({
    chats: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: "Chat",
        required: true,
    }],
    event: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Event",
    }
}, { timestamps: true })

module.exports = mongoose.model('Room', roomSchema)