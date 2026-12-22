const Booking  = require('../models/Booking')
const Event = require("../models/Event")
const QRCode = require('qrcode')
const crypto = require("crypto");

async function createBooking(req, res) {
  try {
    const event = await Event.findById(req.params.eventId);

    if (!event) {
      return res.status(404).json({
        message: "Event not found"
      });
    }

    if (event.organizer.toString() === req.user._id.toString()) {
      return res.status(400).json({
        message: "You cannot book your own event"
      });
    }

    const existingBooking = await Booking.findOne({
      user: req.user._id,
      event: event._id,
      status: { $in: ["Pending", "Approved"] }
    });

    if (existingBooking) {
      return res.status(409).json({
        message: "You have already booked this event"
      });
    }

    const bookingCount = await Booking.countDocuments({
      event: event._id,
      status: { $in: ["Pending", "Approved"] }
    });

    if (bookingCount >= event.capacity) {
      return res.status(400).json({
        message: "This event is fully booked"
      });
    }

    const createdBooking = await Booking.create({
    user: req.user._id,
    event: event._id,
    status: event.isPublic ? "Approved" : "Pending"
});

    res.status(201).json(createdBooking);

  } catch (err) {
    console.log(err);
    res.status(500).json({ message: "Internal Server Error" });
  }
}

async function getMyBookings(req, res) {
  try {
    const myBookings = await Booking.find({
      user: req.user._id
    })
      .populate("event")
      .sort({ createdAt: -1 });

    const seenEvents = new Set();
    const recentBookings = myBookings.filter((booking) => {
      const eventId = booking.event?._id?.toString();

      if (!eventId) {
        return true;
      }

      if (seenEvents.has(eventId)) {
        return false;
      }

      seenEvents.add(eventId);
      return true;
    });

    res.status(200).json(recentBookings);

  } catch (err) {
    console.log(err);
    res.status(500).json({ message: "Internal Server Error" });
  }
}

async function getBookingById(req, res) {
  try {
    const booking = await Booking.findById(req.params.bookingId)
      .populate({
        path: "event",
        populate:[
          {path: "organizer", select: "fullName username avatar bio"},
          {path: "category"}
        ]
      })
      .populate("user","fullName username avatar")
    if (!booking) {
      return res.status(404).json({
        message: "Booking not found"
      });
    }

    if (!booking.event) {
      return res.status(404).json({
        message: "Event not found"
      });
    }

    if (
      booking.user?._id.toString() !== req.user._id.toString() &&
      booking.event.organizer?._id.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({
        message: "Unauthorized"
      });
    }

    res.status(200).json(booking);

  } catch (err) {
    console.log(err);
    res.status(500).json({ message: "Internal Server Error" });
  }
}

async function cancelBooking(req, res) {
  try {
    const booking = await Booking.findById(req.params.bookingId);

    if (!booking) {
      return res.status(404).json({
        message: "Booking not found"
      });
    }

    if (booking.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        message: "Unauthorized"
      });
    }

    if (booking.status === "Cancelled" || booking.status === "Rejected") {
      return res.status(400).json({
        message: "This booking cannot be cancelled"
      });
    }

    booking.status = "Cancelled";

    await booking.save();

    res.status(200).json(booking);

  } catch (err) {
    console.log(err);
    res.status(500).json({ message: "Internal Server Error" });
  }
}

async function getEventBookings(req, res) {
  try {
    const event = await Event.findById(req.params.eventId);

    if (!event) {
      return res.status(404).json({
        message: "Event not found"
      });
    }

    if (event.organizer.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        message: "Unauthorized"
      });
    }

    const bookings = await Booking.find({
      event: event._id
    })
      .populate("user", "fullName username profileImage")
      .sort({ createdAt: -1 });

    res.status(200).json(bookings);

  } catch (err) {
    console.log(err);
    res.status(500).json({ message: "Internal Server Error" });
  }
}

async function updateBookingStatus(req, res) {
  try {
    const { status } = req.body;

    const booking = await Booking.findById(req.params.bookingId)
      .populate("event");

    if (!booking || !booking.event) {
      return res.status(404).json({
        message: "Booking or event not found"
      });
    }

    if (
      booking.event.organizer.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({
        message: "Unauthorized"
      });
    }

    if (status !== "Approved" && status !== "Rejected") {
      return res.status(400).json({
        message: "Invalid booking status"
      });
    }

    if (booking.status !== "Pending") {
      return res.status(400).json({
        message: "Only pending bookings can be updated"
      });
    }

    booking.status = status;

    await booking.save();

    res.status(200).json(booking);

  } catch (err) {
    console.log(err);
    res.status(500).json({ message: "Internal Server Error" });
  }
}

async function getEventRequests(req, res) {
    try {

        const myEvents = await Event.find({
            organizer: req.user._id
        });

        const eventIds = myEvents.map(event => event._id);

        const requests = await Booking.find({
            event: { $in: eventIds },
            status: "Pending"
        })
        .populate("user", "fullName username avatar")
        .populate("event")
        .sort({ createdAt: -1 });

        res.status(200).json(requests);

    } catch (err) {
        console.log(err);
        res.status(500).json({
            message: "Internal Server Error"
        });
    }
}

async function getBookingQRCode(req, res) {
    try {
        const booking = await Booking.findOne({
            _id: req.params.bookingId,
            user: req.user._id
        });

        if (!booking) {
            return res.status(404).json({
                message: "Booking not found"
            });
        }

        if (booking.status !== "Approved") {
            return res.status(400).json({
                message: "Booking is not approved"
            });
        }

        // This is to handle old bookings
        if (booking.$isDefault("qrToken") || !booking.qrToken) {
            booking.qrToken = crypto.randomUUID();
            await booking.save();
        }

        const qrCode = await QRCode.toDataURL(booking.qrToken);

        res.status(200).json({ qrCode });

    } catch (err) {
        console.log(err);

        res.status(500).json({
            message: "Internal Server Error"
        });
    }
}

module.exports = {
  createBooking,
  getMyBookings,
  getBookingById,
  cancelBooking,
  getEventBookings,
  updateBookingStatus,
  getEventRequests,
  getBookingQRCode
};
