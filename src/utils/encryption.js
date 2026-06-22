const crypto = require("crypto");

// Use environment variable or fallback to a default key (should be stored in .env)
const ENCRYPTION_KEY =
  process.env.ENCRYPTION_KEY || "your-256-bit-key-change-in-env";

// Ensure key is 32 bytes (256 bits)
const key = crypto.createHash("sha256").update(ENCRYPTION_KEY).digest();

/**
 * Encrypt API key
 * @param {string} plainText - The API key to encrypt
 * @returns {string} - Encrypted key in format: iv:encryptedData
 */
const encryptKey = (plainText) => {
  if (!plainText) return null;

  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv("aes-256-cbc", key, iv);

  let encrypted = cipher.update(plainText, "utf8", "hex");
  encrypted += cipher.final("hex");

  // Return iv:encrypted so we can extract iv during decryption
  return `${iv.toString("hex")}:${encrypted}`;
};

/**
 * Decrypt API key
 * @param {string} encryptedText - Encrypted key in format: iv:encryptedData
 * @returns {string} - Decrypted API key
 */
const decryptKey = (encryptedText) => {
  if (!encryptedText) return null;

  const [iv, encrypted] = encryptedText.split(":");
  const decipher = crypto.createDecipheriv(
    "aes-256-cbc",
    key,
    Buffer.from(iv, "hex"),
  );

  let decrypted = decipher.update(encrypted, "hex", "utf8");
  decrypted += decipher.final("utf8");

  return decrypted;
};

/**
 * Mask API key for display (show only first few characters)
 * @param {string} key - The API key to mask
 * @returns {string} - Masked key like "AIza****" or "sk-or****"
 */
const maskKey = (key) => {
  if (!key || key.length < 8) return "••••••••";
  return key.substring(0, Math.min(8, key.length)) + "•".repeat(24);
};

/**
 * Validate API key format (basic validation)
 * @param {string} key - The API key to validate
 * @param {string} provider - The provider name
 * @returns {boolean} - True if valid format
 */
const validateKeyFormat = (key, provider) => {
  if (!key || typeof key !== "string" || key.length < 10) {
    return false;
  }

  // Basic format validation for each provider
  const validations = {
    gemini: (k) => k.startsWith("AIza") || k.startsWith("AIzaSy"),
    groq: (k) => k.startsWith("gsk_"),
    openrouter: (k) => k.startsWith("sk-or"),
  };

  const validator = validations[provider];
  return validator ? validator(key) : key.length >= 10;
};

module.exports = {
  encryptKey,
  decryptKey,
  maskKey,
  validateKeyFormat,
};
