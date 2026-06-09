const express = require("express");
const interviewController = require("../controllers/interview.controller");
const { protect } = require("../middlewares/auth.middleware");

const router = express.Router();

// Protect all routes with authentication
router.use(protect);

// Start a new interview
router.post("/start", interviewController.startInterview);

// Get all interviews for the user (must be before /:interviewId routes)
router.get("/", interviewController.getUserInterviews);

// Get interview by ID
router.get("/:interviewId", interviewController.getInterview);

// Get interview results (must be before /:interviewId/submit-answer)
router.get("/:interviewId/results", interviewController.getInterviewResults);

// Submit an answer for a question
router.post("/:interviewId/submit-answer", interviewController.submitAnswer);

// Complete interview and generate feedback
router.post("/:interviewId/complete", interviewController.completeInterview);

// Retake interview (reset for re-answering)
router.post("/:interviewId/retake", interviewController.retakeInterview);

// Delete interview
router.delete("/:interviewId", interviewController.deleteInterview);

module.exports = router;
