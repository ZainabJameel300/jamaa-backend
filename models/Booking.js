const mongoose = require("mongoose");
const crypto = require('crypto')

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
      enum: ["Pending", "Approved", "Cancelled", "Rejected"],
      default: "Pending"
    },
    qrToken:{
      type:String,
      unique: true,
      default: ()=> crypto.randomUUID()
    },
    reminderSent: {
    type: Boolean,
    default: false
}
  },
  { timestamps: true },
);

const Booking = mongoose.model("Booking", bookingSchema);

module.exports = Booking;
