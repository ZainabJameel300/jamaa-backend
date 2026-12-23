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

    const isPaidEvent = event.isPaid === true;
    const amountText = String(event.price);
    if (
      isPaidEvent &&
      (
        !/^\d+(?:\.\d{1,3})?$/.test(amountText) ||
        !Number.isFinite(event.price) ||
        event.price <= 0
      )
    ) {
      return res.status(400).json({
        message: "This paid event must have a positive price with up to 3 decimal places"
      });
    }

    const activeStatuses = ["Pending", "Approved", "Payment Pending"];
    const existingBooking = await Booking.findOne({
      user: req.user._id,
      event: event._id,
      status: { $in: activeStatuses }
    });

    if (existingBooking) {
      return res.status(409).json({
        message: "You have already booked this event"
      });
    }

    const bookingCount = await Booking.countDocuments({
      event: event._id,
      status: { $in: activeStatuses }
    });

    if (bookingCount >= event.capacity) {
      return res.status(400).json({
        message: "This event is fully booked"
      });
    }

    if (isPaidEvent) {
      const apiKey = process.env.VENPAYS_API_KEY;
      const apiBaseUrl = process.env.VENPAYS_API_BASE_URL;
      if (!apiKey || !apiBaseUrl) {
        return res.status(503).json({
          message: "Payment service is not configured"
        });
      }

      let initiateEndpoint;
      try {
        const baseUrl = new URL(apiBaseUrl);
        if (baseUrl.protocol !== "https:") {
          return res.status(500).json({
            message: "VenPays API URL must use HTTPS"
          });
        }
        initiateEndpoint = new URL("/merchant/initiate-payment", baseUrl).toString();
      } catch (error) {
        return res.status(500).json({
          message: "Payment service URL configuration is invalid"
        });
      }

      const createdBooking = await Booking.create({
        user: req.user._id,
        event: event._id,
        status: "Payment Pending",
        paymentStatus: "Pending",
        paymentAmount: event.price
      });

      let venpaysResponse;
      try {
        venpaysResponse = await fetch(initiateEndpoint, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-API-KEY": apiKey,
            "Idempotency-Key": createdBooking._id.toString()
          },
          body: JSON.stringify({
            amount: event.price,
            currency: "BHD",
            payment_provider: "mastercard"
          })
        });
      } catch (error) {
        createdBooking.status = "Cancelled";
        createdBooking.paymentStatus = "Failed";
        await createdBooking.save();
        console.error("Unable to connect to VenPays:", error.message);
        return res.status(502).json({
          message: "Unable to connect to the payment provider"
        });
      }

      let paymentData;
      try {
        paymentData = await venpaysResponse.json();
      } catch (error) {
        createdBooking.status = "Cancelled";
        createdBooking.paymentStatus = "Failed";
        await createdBooking.save();
        console.error("VenPays returned an invalid payment response.");
        return res.status(502).json({
          message: "Payment provider returned an invalid response"
        });
      }

      if (!venpaysResponse.ok) {
        createdBooking.status = "Cancelled";
        createdBooking.paymentStatus = "Failed";
        await createdBooking.save();
        console.error(`VenPays payment initiation failed with status ${venpaysResponse.status}.`);
        return res.status(502).json({
          message: "Payment provider could not start the payment"
        });
      }

      if (paymentData.success === false) {
        createdBooking.status = "Cancelled";
        createdBooking.paymentStatus = "Failed";
        await createdBooking.save();
        console.error("VenPays did not accept the payment initiation request.");
        return res.status(502).json({
          message: "Payment provider could not start the payment"
        });
      }

      let paymentUrl;
      try {
        paymentUrl = new URL(paymentData.payment_url);
      } catch (error) {
        createdBooking.status = "Cancelled";
        createdBooking.paymentStatus = "Failed";
        await createdBooking.save();
        console.error("VenPays response did not include a valid payment URL.");
        return res.status(502).json({
          message: "Payment provider returned an invalid payment URL"
        });
      }

      if (
        paymentUrl.protocol !== "https:" ||
        typeof paymentData.track_id !== "string" ||
        !paymentData.track_id
      ) {
        createdBooking.status = "Cancelled";
        createdBooking.paymentStatus = "Failed";
        await createdBooking.save();
        console.error("VenPays response is missing a secure payment URL or track ID.");
        return res.status(502).json({
          message: "Payment provider returned incomplete payment details"
        });
      }

      createdBooking.paymentTrackId = paymentData.track_id;
      await createdBooking.save();

      return res.status(201).json({
        booking_id: createdBooking._id,
        payment_required: true,
        payment_url: paymentUrl.toString()
      });
    }

    const createdBooking = await Booking.create({
      user: req.user._id,
      event: event._id,
      status: event.isPublic ? "Approved" : "Pending"
    });

    return res.status(201).json(createdBooking);

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Internal Server Error" });
  }
}

async function verifyBookingPayment(req, res) {
  try {
    let bookingSelector;
    if (req.params.bookingId) {
      bookingSelector = { _id: req.params.bookingId };
    } else if (typeof req.body?.track_id === "string" && req.body.track_id.trim()) {
      bookingSelector = { paymentTrackId: req.body.track_id.trim() };
    } else {
      return res.status(400).json({ message: "Payment track ID is required" });
    }

    const booking = await Booking.findOne({
      ...bookingSelector,
      user: req.user._id
    })
      .select("+paymentTrackId")
      .populate("event", "isPublic");

    if (!booking) {
      return res.status(404).json({ message: "Booking not found" });
    }

    if (booking.paymentStatus === "Paid") {
      return res.status(200).json({
        paid: true,
        status: "success",
        booking_id: booking._id
      });
    }

    if (
      booking.status !== "Payment Pending" ||
      booking.paymentStatus !== "Pending" ||
      !booking.paymentTrackId
    ) {
      return res.status(409).json({
        message: "This booking is not awaiting payment confirmation"
      });
    }

    const apiKey = process.env.VENPAYS_API_KEY;
    const apiBaseUrl = process.env.VENPAYS_API_BASE_URL;
    if (!apiKey || !apiBaseUrl) {
      return res.status(503).json({
        message: "Payment service is not configured"
      });
    }

    let statusEndpoint;
    try {
      const baseUrl = new URL(apiBaseUrl);
      if (baseUrl.protocol !== "https:") {
        return res.status(500).json({
          message: "VenPays API URL must use HTTPS"
        });
      }
      statusEndpoint = new URL("/merchant/payment-status", baseUrl).toString();
    } catch (error) {
      return res.status(500).json({
        message: "VenPays API URL is invalid"
      });
    }

    const venpaysResponse = await fetch(statusEndpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-API-KEY": apiKey
      },
      body: JSON.stringify({ track_id: booking.paymentTrackId })
    });

    let paymentData;
    try {
      paymentData = await venpaysResponse.json();
    } catch (error) {
      console.error("VenPays returned an invalid payment status response.");
      return res.status(502).json({
        message: "Payment provider returned an invalid response"
      });
    }

    if (!venpaysResponse.ok) {
      console.error(`VenPays payment status check failed with status ${venpaysResponse.status}.`);
      return res.status(502).json({
        message: "Unable to verify payment with the payment provider"
      });
    }

    if (paymentData.track_id !== booking.paymentTrackId) {
      console.error("VenPays payment status response did not match the booking track ID.");
      return res.status(502).json({
        message: "Payment provider returned mismatched payment details"
      });
    }

    if (paymentData.status !== "success") {
      return res.status(200).json({
        paid: false,
        status: paymentData.status || "pending",
        booking_id: booking._id
      });
    }

    const nextBookingStatus = booking.event.isPublic ? "Approved" : "Pending";
    const updatedBooking = await Booking.findOneAndUpdate(
      {
        _id: booking._id,
        user: req.user._id,
        status: "Payment Pending",
        paymentStatus: "Pending"
      },
      {
        $set: {
          status: nextBookingStatus,
          paymentStatus: "Paid"
        }
      },
      { new: true }
    );

    if (!updatedBooking) {
      const latestBooking = await Booking.findOne({
        _id: booking._id,
        user: req.user._id
      });
      if (latestBooking?.paymentStatus === "Paid") {
        return res.status(200).json({
          paid: true,
          status: "success",
          booking_id: booking._id
        });
      }
      return res.status(409).json({
        message: "Booking changed before payment confirmation was saved"
      });
    }

    return res.status(200).json({
      paid: true,
      status: "success",
      booking_id: booking._id
    });
  } catch (err) {
    console.error("Unable to verify VenPays payment:", err);
    return res.status(502).json({
      message: "Unable to verify payment with the payment provider"
    });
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
  verifyBookingPayment,
  getMyBookings,
  getBookingById,
  cancelBooking,
  getEventBookings,
  updateBookingStatus,
  getEventRequests,
  getBookingQRCode
};
