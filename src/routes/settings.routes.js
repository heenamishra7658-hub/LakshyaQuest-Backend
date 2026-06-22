const express = require("express");
const {
  getAIKeys,
  saveAIKey,
  updateAIKey,
  deleteAIKey,
  toggleAIProvider,
} = require("../controllers/settings.controller");
const { protect } = require("../middlewares/auth.middleware");

const router = express.Router();

// All settings routes require authentication
router.use(protect);

// Get all AI keys (masked)
router.get("/ai-keys", getAIKeys);

// Save a new AI key
router.post("/ai-keys", saveAIKey);

// Update an existing AI key
router.put("/ai-keys/:provider", updateAIKey);

// Delete an AI key
router.delete("/ai-keys/:provider", deleteAIKey);

// Toggle enable/disable for a provider
router.put("/ai-keys/:provider/toggle", toggleAIProvider);

module.exports = router;
