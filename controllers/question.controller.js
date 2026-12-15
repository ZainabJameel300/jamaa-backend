const Questions = require("../models/Questions");

const getAllQuestions = async (req, res) => {
  try {
    const questions = await Questions.find().sort({ createdAt: 1 });
    res.status(200).json(questions);
  } catch (err) {
    res.status(500).json({ err: err.message });
  }
};

const createQuestion = async (req, res) => {
  try {
    const { question, personality } = req.body;

    if (!question || !personality) {
      return res
        .status(400)
        .json({ err: "question and personality are required" });
    }

    const newQuestion = await Questions.create({ question, personality });
    res.status(201).json(newQuestion);
  } catch (err) {
    res.status(500).json({ err: err.message });
  }
};

module.exports = {
  getAllQuestions,
  createQuestion,
};