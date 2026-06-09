const express = require("express");
const { generateQuestions,generateQuestionsFromSyllabus } = require("../controllers/question.controller");
const { protect } = require("../middlewares/auth.middleware");

const router = express.Router();

router.post("/generate", protect, generateQuestions);
router.post('/generate-from-syllabus', protect, generateQuestionsFromSyllabus);

module.exports = router;