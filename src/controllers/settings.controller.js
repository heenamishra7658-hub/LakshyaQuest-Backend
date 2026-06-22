const User = require("../models/user.model");
const {
  encryptKey,
  decryptKey,
  maskKey,
  validateKeyFormat,
} = require("../utils/encryption");

/**
 * GET /api/settings/ai-keys
 * Returns masked AI keys and their connection status
 */
const getAIKeys = async (req, res) => {
  try {
    const userId = req.user.id;
    const user = await User.findOne({ clerkId: userId }); // or find by _id depending on your auth setup

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    // Get masked keys and status
    const maskedKeys = {
      gemini: {
        masked: user.aiKeys?.gemini?.encryptedKey
          ? maskKey(decryptKey(user.aiKeys.gemini.encryptedKey))
          : null,
        enabled: user.aiKeys?.gemini?.enabled || false,
        status: user.aiKeys?.gemini?.encryptedKey ? "✓ Connected" : "Not Added",
      },
      groq: {
        masked: user.aiKeys?.groq?.encryptedKey
          ? maskKey(decryptKey(user.aiKeys.groq.encryptedKey))
          : null,
        enabled: user.aiKeys?.groq?.enabled || false,
        status: user.aiKeys?.groq?.encryptedKey ? "✓ Connected" : "Not Added",
      },
      openrouter: {
        masked: user.aiKeys?.openrouter?.encryptedKey
          ? maskKey(decryptKey(user.aiKeys.openrouter.encryptedKey))
          : null,
        enabled: user.aiKeys?.openrouter?.enabled || false,
        status: user.aiKeys?.openrouter?.encryptedKey
          ? "✓ Connected"
          : "Not Added",
      },
    };

    res.status(200).json({
      success: true,
      data: maskedKeys,
    });
  } catch (error) {
    console.error("Error fetching AI keys:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching AI keys",
    });
  }
};

/**
 * POST /api/settings/ai-keys
 * Save or add a new AI API key for a provider
 */
const saveAIKey = async (req, res) => {
  try {
    const userId = req.user.id;
    const { provider, apiKey } = req.body;

    // Validation
    if (!provider || !apiKey) {
      return res.status(400).json({
        success: false,
        message: "Provider and API key are required",
      });
    }

    const validProviders = ["gemini", "groq", "openrouter"];
    if (!validProviders.includes(provider)) {
      return res.status(400).json({
        success: false,
        message: `Invalid provider. Must be one of: ${validProviders.join(", ")}`,
      });
    }

    // Validate key format
    if (!validateKeyFormat(apiKey, provider)) {
      return res.status(400).json({
        success: false,
        message: `Invalid ${provider} API key format`,
      });
    }

    // Find user
    const user = await User.findOne({ clerkId: userId });
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    // Encrypt and save the key
    const encryptedKey = encryptKey(apiKey);
    user.aiKeys[provider] = {
      encryptedKey,
      enabled: true,
    };

    await user.save();

    res.status(200).json({
      success: true,
      message: `✅ API key saved successfully for ${provider}`,
      data: {
        provider,
        masked: maskKey(apiKey),
        enabled: true,
      },
    });
  } catch (error) {
    console.error("Error saving AI key:", error);
    res.status(500).json({
      success: false,
      message: "Error saving API key",
    });
  }
};

/**
 * PUT /api/settings/ai-keys/:provider
 * Update an existing AI API key
 */
const updateAIKey = async (req, res) => {
  try {
    const userId = req.user.id;
    const { provider } = req.params;
    const { apiKey } = req.body;

    if (!apiKey) {
      return res.status(400).json({
        success: false,
        message: "API key is required",
      });
    }

    const validProviders = ["gemini", "groq", "openrouter"];
    if (!validProviders.includes(provider)) {
      return res.status(400).json({
        success: false,
        message: `Invalid provider. Must be one of: ${validProviders.join(", ")}`,
      });
    }

    // Validate key format
    if (!validateKeyFormat(apiKey, provider)) {
      return res.status(400).json({
        success: false,
        message: `Invalid ${provider} API key format`,
      });
    }

    const user = await User.findOne({ clerkId: userId });
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    const encryptedKey = encryptKey(apiKey);
    user.aiKeys[provider] = {
      encryptedKey,
      enabled: true,
    };

    await user.save();

    res.status(200).json({
      success: true,
      message: `✅ API key updated for ${provider}`,
      data: {
        provider,
        masked: maskKey(apiKey),
        enabled: true,
      },
    });
  } catch (error) {
    console.error("Error updating AI key:", error);
    res.status(500).json({
      success: false,
      message: "Error updating API key",
    });
  }
};

/**
 * DELETE /api/settings/ai-keys/:provider
 * Remove an AI API key
 */
const deleteAIKey = async (req, res) => {
  try {
    const userId = req.user.id;
    const { provider } = req.params;

    const validProviders = ["gemini", "groq", "openrouter"];
    if (!validProviders.includes(provider)) {
      return res.status(400).json({
        success: false,
        message: `Invalid provider. Must be one of: ${validProviders.join(", ")}`,
      });
    }

    const user = await User.findOne({ clerkId: userId });
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    user.aiKeys[provider] = {
      encryptedKey: null,
      enabled: false,
    };

    await user.save();

    res.status(200).json({
      success: true,
      message: `✅ API key removed for ${provider}`,
    });
  } catch (error) {
    console.error("Error deleting AI key:", error);
    res.status(500).json({
      success: false,
      message: "Error deleting API key",
    });
  }
};

/**
 * PUT /api/settings/ai-keys/:provider/toggle
 * Enable/disable a provider
 */
const toggleAIProvider = async (req, res) => {
  try {
    const userId = req.user.id;
    const { provider } = req.params;
    const { enabled } = req.body;

    const validProviders = ["gemini", "groq", "openrouter"];
    if (!validProviders.includes(provider)) {
      return res.status(400).json({
        success: false,
        message: `Invalid provider. Must be one of: ${validProviders.join(", ")}`,
      });
    }

    const user = await User.findOne({ clerkId: userId });
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    if (!user.aiKeys[provider]?.encryptedKey) {
      return res.status(400).json({
        success: false,
        message: `No API key set for ${provider}`,
      });
    }

    user.aiKeys[provider].enabled = enabled;
    await user.save();

    res.status(200).json({
      success: true,
      message: `${provider} ${enabled ? "enabled" : "disabled"}`,
      data: {
        provider,
        enabled,
      },
    });
  } catch (error) {
    console.error("Error toggling AI provider:", error);
    res.status(500).json({
      success: false,
      message: "Error toggling provider",
    });
  }
};

module.exports = {
  getAIKeys,
  saveAIKey,
  updateAIKey,
  deleteAIKey,
  toggleAIProvider,
};
