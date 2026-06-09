const { GoogleGenerativeAI } = require("@google/generative-ai");
const Groq = require("groq-sdk");
const axios = require("axios");

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// ==========================================
// STANDARD RESPONSES (No Streaming)
// ==========================================

const askGroq = async (prompt) => {
  const res = await groq.chat.completions.create({
    messages: [{ role: "user", content: prompt }],
    model: "llama-3.1-8b-instant",
  });
  return res.choices[0].message.content;
};

const askGemini = async (prompt) => {
  const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
  const res = await model.generateContent(prompt);
  return res.response.text();
};

const askOpenRouter = async (prompt) => {
  const res = await axios.post(
    "https://openrouter.ai/api/v1/chat/completions",
    {
      model: "meta-llama/llama-3-8b-instruct:free",
      messages: [{ role: "user", content: prompt }],
    },
    { headers: { Authorization: `Bearer ${process.env.OPENROUTER_API_KEY}` } },
  );
  return res.data.choices[0].message.content;
};

const generateAIResponse = async (prompt) => {
  const providers = [askGemini, askGroq, askOpenRouter]; // Prefer Gemini first for more reliable factual MCQs

  for (const provider of providers) {
    try {
      return await provider(prompt);
    } catch (error) {
      console.log(`${provider.name} failed, switching to next...`);
    }
  }
  throw new Error("All AI APIs exhausted/failed.");
};

// ==========================================
// STREAMING RESPONSES (With Fallbacks)
// ==========================================

const generateAIStream = async function* (prompt) {
  // ATTEMPT 1: Groq Stream
  try {
    const stream = await groq.chat.completions.create({
      messages: [{ role: "user", content: prompt }],
      model: "llama-3.1-8b-instant",
      stream: true,
    });

    // We must extract the plain text from Groq's chunk objects
    for await (const chunk of stream) {
      const content = chunk.choices[0]?.delta?.content || "";
      if (content) yield content;
    }
    return; // Exit generator if successful
  } catch (error) {
    console.log("Groq streaming failed, falling back to Gemini Stream...");
  }

  // ATTEMPT 2: Gemini Stream
  try {
    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
    const result = await model.generateContentStream(prompt);

    // Extract plain text from Gemini's chunk objects
    for await (const chunk of result.stream) {
      yield chunk.text();
    }
    return; // Exit generator if successful
  } catch (error) {
    console.log("Gemini streaming failed, falling back to OpenRouter...");
  }

  // ATTEMPT 3: OpenRouter (Fake stream fallback)
  try {
    // OpenRouter free models might not support streaming well,
    // so we fetch the whole standard response and yield it at once.
    const response = await askOpenRouter(prompt);
    yield response;
    return;
  } catch (error) {
    console.log("OpenRouter fallback failed.");
    throw new Error("All AI Streaming APIs exhausted/failed.");
  }
};

module.exports = { generateAIResponse, generateAIStream };
