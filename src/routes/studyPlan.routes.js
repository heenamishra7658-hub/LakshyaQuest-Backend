const express = require("express");
const { generatePlan, getStudyPlans } = require("../controllers/studyPlan.controller");
const { protect } = require("../middlewares/auth.middleware");

const router = express.Router();

router.post("/generate", protect, generatePlan);
router.get("/history", protect, getStudyPlans);

module.exports = router;