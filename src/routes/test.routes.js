const express = require("express");
const {
  submitTest,
  getTestHistory,
  getTestDetail,
  getRecentTests,
  updateTest,
  deleteTest,
} = require("../controllers/test.controller");
const { protect } = require("../middlewares/auth.middleware");

const router = express.Router();

router.post("/submit", protect, submitTest);
router.get("/history", protect, getTestHistory);
router.get("/recent", protect, getRecentTests); // Get last 3 tests for dashboard
router.get("/:testId", protect, getTestDetail); // Get specific test with full details
router.put("/:testId", protect, updateTest); // Update test (for retakes)
router.delete("/:testId", protect, deleteTest); // Delete test

module.exports = router;
