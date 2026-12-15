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
      enum: ["Pending", "Approved", "Cancelled", "Rejected"],
      default: "Pending"
    }
  },
  { timestamps: true },
);

const Booking = mongoose.model("Booking", bookingSchema);

module.exports = Booking;
