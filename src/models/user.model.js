const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true },
    targetExam: { type: String, default: "" },
    aiKeys: {
      gemini: {
        encryptedKey: { type: String, default: null },
        enabled: { type: Boolean, default: false },
      },
      groq: {
        encryptedKey: { type: String, default: null },
        enabled: { type: Boolean, default: false },
      },
      openrouter: {
        encryptedKey: { type: String, default: null },
        enabled: { type: Boolean, default: false },
      },
    },
  },
  { timestamps: true },
);

module.exports = mongoose.model("User", userSchema);
