const mongoose = require("mongoose");

const bookingSchema = new mongoose.Schema(
  {
    user: {
      type:mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    event: {
      type:mongoose.Schema.Types.ObjectId,
      ref: 'Event'
    },
    status:{
      type: String,
      enum: ["Pending", "Approved", "Payment Pending", "Cancelled", "Rejected"],
      default: "Pending"
    },
    paymentStatus: {
      type: String,
      enum: ["Not Required", "Pending", "Paid", "Failed"],
      default: "Not Required"
    },
    paymentTrackId: {
      type: String,
      select: false
    },
    paymentAmount: {
      type: Number
    }
  },
  { timestamps: true },
);

const Booking = mongoose.model("Booking", bookingSchema);

module.exports = Booking;
