const router = require("express").Router();
const questionsController = require("../controllers/question.controller");

router.get("/", questionsController.getAllQuestions);
router.post("/", questionsController.createQuestion);

module.exports = router;