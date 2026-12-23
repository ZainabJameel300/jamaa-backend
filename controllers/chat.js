const mongoose = require("mongoose");
const Chat = require("../models/chat");
const Room = require("../models/room");
const Event = require("../models/Event");
const Booking = require("../models/Booking");

const formatMessage = (message) => ({
  id: message._id.toString(),
  userId: message.author?._id?.toString(),
  fullName: message.author?.fullName || "User",
  avatar: message.author?.avatar || "",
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
      .populate("author", "fullName avatar");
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

    const populatedMessage = await newMessage.populate("author", "fullName avatar");
    const response = formatMessage(populatedMessage);

    req.app.get("io").to(roomId).emit("chat message", response);

    res.status(201).json(response);
  } catch (error) {
    next(error);
  }
}

async function getOrCreateRoom(req, res, next) {
    try {
        const { eventId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(eventId)) {
            return res.status(400).json({
                message: "Invalid event ID."
            });
        }

        const event = await Event.findById(eventId);

        if (!event) {
            return res.status(404).json({
                message: "Event not found."
            });
        }

        const isOrganizer =
            event.organizer.toString() === req.user._id.toString();

        const booking = await Booking.findOne({
            event: eventId,
            user: req.user._id,
            status: "Approved"
        });

        if (!isOrganizer && !booking) {
            return res.status(403).json({
                message: "You are not authorized to join this chat."
            });
        }

        const room = await Room.findOneAndUpdate(
            { event: eventId },
            {
                $setOnInsert: {
                    event: eventId,
                    chats: []
                }
            },
            {
                upsert: true,
                new: true
            }
        );

        res.status(200).json(room);

    } catch (error) {
        next(error);
    }
}

module.exports = { getRoomMessages, createMessage,getOrCreateRoom };