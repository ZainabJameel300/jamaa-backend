const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      trim: true,
      lowercase: true
    },
    hashedPassword: {
      type: String,
      required: true
    },
    fullName: {
      type: String,
<<<<<<< HEAD
      // required: true,
    },
    email: {
      type: String,
      // required: true,
=======

    },
    email: {
      type: String,
>>>>>>> 5005382e5e4e632047c7bded6cca77135b1de9a7
      // unique: true,
      trim: true,
      lowercase: true
    },
    role: {
      type: String,
      enum: ['user', 'admin', 'organizer'],
      default: 'user'
    },
    bio: {
      type: String,
      default: ''
    },
    avatar: {
      type: String,
      default: ''
    },
    personality: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Personality'
    },
    adventurous: {
      type: Number,
      min: 0,
      max: 100,
      default: 50
    },
    social: {
      type: Number,
      min: 0,
      max: 100,
      default: 50
    },
    creative: {
      type: Number,
      min: 0,
      max: 100,
      default: 50
    },
    energetic: {
      type: Number,
      min: 0,
      max: 100,
      default: 50
    },
  },
  { timestamps: true },
);

userSchema.set("toJSON", {
  transform: (document, returnedObject) => {
    delete returnedObject.hashedPassword;
  },
});

const User = mongoose.model("User", userSchema);

module.exports = User;
