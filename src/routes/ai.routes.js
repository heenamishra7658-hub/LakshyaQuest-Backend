const express = require("express");
const { chatTutor } = require("../controllers/ai.controller");
const { protect } = require("../middlewares/auth.middleware");

const router = express.Router();

// Chat Tutor endpoint
router.post("/chat-tutor", protect, chatTutor);

module.exports = router;
