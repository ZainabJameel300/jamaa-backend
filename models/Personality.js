const mongoose = require("mongoose");

const personalitySchema = new mongoose.Schema(
  {
    personality: {
      type: String
    },
    description: {
      type: String,
      required: true,
      trim: true
    }
  },
  { timestamps: true },
);

const Personality = mongoose.model("Personality", personalitySchema);

module.exports = Personality;
