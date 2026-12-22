const mongoose = require('mongoose')

// Save each chat message with the user who sent it.
const chatSchema = new mongoose.Schema({
    author: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
        index: true,
    },

    text: {
        type: String,
        required: true,
    },
}, { timestamps: true })

module.exports = mongoose.model('Chat', chatSchema)