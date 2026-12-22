const mongoose = require("mongoose");
const Chat = require("../models/chat");
const Room = require("../models/room");

const formatMessage = (message) => ({
  id: message._id.toString(),
  username: message.author.username,
  text: message.text,
  createdAt: message.createdAt,
});

async function getRoomMessages(req, res, next) {
  try {
    const { roomId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(roomId)) {
      return res.status(400).json({ err: "Invalid room ID." });
    }

    const room = await Room.findById(roomId);
    if (!room) {
      return res.status(404).json({ err: "Room not found." });
    }

    const messages = await Chat.find({ _id: { $in: room.chats } })
      .sort({ createdAt: 1 })
      .populate("author", "username");
    res.status(200).json(messages.map(formatMessage));
  } catch (error) {
    next(error);
  }
}

async function createMessage(req, res, next) {
  try {
    const { roomId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(roomId)) {
      return res.status(400).json({ err: "Invalid room ID." });
    }

    const text = typeof req.body?.text === "string"
      ? req.body.text.trim()
      : "";

    if (!text) {
      return res.status(400).json({
        err: "Message cannot be empty.",
      });
    }

    const room = await Room.findById(roomId);
    if (!room) {
      return res.status(404).json({ err: "Room not found." });
    }

    const author = req.user._id;
    const newMessage = await Chat.create({ author, text });
    room.chats.push(newMessage._id);
    await room.save();

    const populatedMessage = await newMessage.populate("author", "username");
    const response = formatMessage(populatedMessage);

    req.app.get("io").to(roomId).emit("chat message", response);

    res.status(201).json(response);
  } catch (error) {
    next(error);
  }
}

module.exports = { getRoomMessages, createMessage };