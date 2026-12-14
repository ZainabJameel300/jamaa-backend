const mongoose = require("mongoose");

const questionsSchema = new mongoose.Schema(
  {
    question: {
      type: String
    },
    personality: {
      type: String
    }
  },
  { timestamps: true },
);

const Questions = mongoose.model("Questions", questionsSchema);

module.exports = Questions;
