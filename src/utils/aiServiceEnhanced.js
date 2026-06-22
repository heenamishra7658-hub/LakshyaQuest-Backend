const { GoogleGenerativeAI } = require("@google/generative-ai");
const Groq = require("groq-sdk");
const axios = require("axios");
const User = require("../models/user.model");
const { decryptKey } = require("./encryption");

/**
 * Get available providers for a user
 * Returns array of enabled providers in priority order
 */
const getUserAvailableProviders = async (userId) => {
  try {
    const user = await User.findOne({ clerkId: userId });
    if (!user) return [];

    const providers = [];

    // Check gemini
    if (user.aiKeys?.gemini?.encryptedKey && user.aiKeys.gemini.enabled) {
      providers.push({
        name: "gemini",
        key: decryptKey(user.aiKeys.gemini.encryptedKey),
        source: "user",
      });
    }

    // Check groq
    if (user.aiKeys?.groq?.encryptedKey && user.aiKeys.groq.enabled) {
      providers.push({
        name: "groq",
        key: decryptKey(user.aiKeys.groq.encryptedKey),
        source: "user",
      });
    }

    // Check openrouter
    if (
      user.aiKeys?.openrouter?.encryptedKey &&
      user.aiKeys.openrouter.enabled
    ) {
      providers.push({
        name: "openrouter",
        key: decryptKey(user.aiKeys.openrouter.encryptedKey),
        source: "user",
      });
    }

    return providers;
  } catch (error) {
    console.error("Error getting user providers:", error);
    return [];
  }
};

/**
 * Get default providers (from ENV, with fallback)
 */
const getDefaultProviders = () => {
  const providers = [];

  if (process.env.GEMINI_API_KEY) {
    providers.push({
      name: "gemini",
      key: process.env.GEMINI_API_KEY,
      source: "default",
    });
  }

  if (process.env.GROQ_API_KEY) {
    providers.push({
      name: "groq",
      key: process.env.GROQ_API_KEY,
      source: "default",
    });
  }

  if (process.env.OPENROUTER_API_KEY) {
    providers.push({
      name: "openrouter",
      key: process.env.OPENROUTER_API_KEY,
      source: "default",
    });
  }

  return providers;
};

/**
 * Make request to Gemini
 */
const askGemini = async (prompt, apiKey) => {
  const genAI = new GoogleGenerativeAI(apiKey);
  const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
  const res = await model.generateContent(prompt);
  return res.response.text();
};

/**
 * Make request to Groq
 */
const askGroq = async (prompt, apiKey) => {
  const groq = new Groq({ apiKey });
  const res = await groq.chat.completions.create({
    messages: [{ role: "user", content: prompt }],
    model: "llama-3.1-8b-instant",
  });
  return res.choices[0].message.content;
};

/**
 * Make request to OpenRouter
 */
const askOpenRouter = async (prompt, apiKey) => {
  const res = await axios.post(
    "https://openrouter.ai/api/v1/chat/completions",
    {
      model: "meta-llama/llama-3-8b-instruct:free",
      messages: [{ role: "user", content: prompt }],
    },
    { headers: { Authorization: `Bearer ${apiKey}` } },
  );
  return res.data.choices[0].message.content;
};

/**
 * Determine if an error is retriable (rate limit, timeout, etc.)
 */
const isRetriableError = (error, provider) => {
  const message = error.message || "";
  const status = error.status || error.response?.status;

  // Rate limit or quota errors
  if (status === 429 || message.includes("quota") || message.includes("rate")) {
    return true;
  }

  // Timeout or network errors
  if (
    message.includes("timeout") ||
    message.includes("ECONNREFUSED") ||
    message.includes("ENOTFOUND")
  ) {
    return true;
  }

  // Service unavailable
  if (status === 503 || status === 502 || status === 500) {
    return true;
  }

  return false;
};

/**
 * Main AI response function with user key support and automatic failover
 * Priority: User keys first → Default ENV keys → Error
 */
const generateAIResponse = async (prompt, userId = null) => {
  const providers = [];
  let userProviders = [];
  let defaultProviders = getDefaultProviders();

  // If userId provided, get user's keys first (highest priority)
  if (userId) {
    userProviders = await getUserAvailableProviders(userId);
    providers.push(...userProviders);
  }

  // Add default providers as fallback
  providers.push(...defaultProviders);

  // If no providers at all
  if (providers.length === 0) {
    throw new Error(
      "No AI providers available. Please configure API keys or contact support.",
    );
  }

  let lastError = null;

  // Try each provider in order
  for (const provider of providers) {
    try {
      console.log(
        `[AI Service] Attempting ${provider.name} (source: ${provider.source})...`,
      );

      let response;
      if (provider.name === "gemini") {
        response = await askGemini(prompt, provider.key);
      } else if (provider.name === "groq") {
        response = await askGroq(prompt, provider.key);
      } else if (provider.name === "openrouter") {
        response = await askOpenRouter(prompt, provider.key);
      }

      console.log(`[AI Service] ✅ Success with ${provider.name}`);
      return response;
    } catch (error) {
      lastError = error;
      console.log(`[AI Service] ❌ ${provider.name} failed: ${error.message}`);

      // Check if error is retriable, if not, skip to next provider
      if (!isRetriableError(error, provider.name)) {
        console.log(
          `[AI Service] Non-retriable error from ${provider.name}, trying next...`,
        );
      } else {
        console.log(
          `[AI Service] Retriable error from ${provider.name}, trying next...`,
        );
      }
    }
  }

  // All providers failed
  throw new Error(
    `All AI providers failed. Last error: ${lastError?.message || "Unknown error"}`,
  );
};

/**
 * Stream response with fallback
 */
const generateAIStream = async function* (prompt, userId = null) {
  const providers = [];
  let userProviders = [];
  let defaultProviders = getDefaultProviders();

  // Get user providers first
  if (userId) {
    userProviders = await getUserAvailableProviders(userId);
    providers.push(...userProviders);
  }

  providers.push(...defaultProviders);

  if (providers.length === 0) {
    throw new Error("No AI providers available.");
  }

  let lastError = null;

  // Try Groq stream (best for streaming)
  for (const provider of providers) {
    try {
      console.log(
        `[AI Stream] Attempting ${provider.name} (${provider.source})...`,
      );

      if (provider.name === "groq") {
        const groq = new Groq({ apiKey: provider.key });
        const stream = await groq.chat.completions.create({
          messages: [{ role: "user", content: prompt }],
          model: "llama-3.1-8b-instant",
          stream: true,
        });

        for await (const chunk of stream) {
          const content = chunk.choices[0]?.delta?.content || "";
          if (content) yield content;
        }
        return;
      }
    } catch (error) {
      lastError = error;
      console.log(`[AI Stream] ${provider.name} stream failed`);
    }
  }

  // Fallback to Gemini stream
  for (const provider of providers) {
    try {
      if (provider.name === "gemini") {
        const genAI = new GoogleGenerativeAI(provider.key);
        const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
        const result = await model.generateContentStream(prompt);

        for await (const chunk of result.stream) {
          yield chunk.text();
        }
        return;
      }
    } catch (error) {
      lastError = error;
    }
  }

  // Fallback to non-streaming response
  try {
    const response = await generateAIResponse(prompt, userId);
    yield response;
  } catch (error) {
    throw new Error(
      `All streaming attempts failed: ${error.message || "Unknown error"}`,
    );
  }
};

module.exports = {
  generateAIResponse,
  generateAIStream,
  getUserAvailableProviders,
  getDefaultProviders,
};
