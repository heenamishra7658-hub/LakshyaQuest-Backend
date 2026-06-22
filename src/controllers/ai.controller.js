// ai.controller.js
const { generateAIResponse } = require("../utils/aiServiceEnhanced");

const chatTutor = async (req, res) => {
  try {
    const { message, conversationHistory } = req.body;
    const userId = req.user?.id; // Get userId from auth middleware

    if (!message || message.trim() === "") {
      return res.status(400).json({
        success: false,
        message: "Please provide a message",
      });
    }

    // Build context from conversation history (Limited to last 6 messages to stay focused)
    let conversationContext = "";
    if (
      conversationHistory &&
      Array.isArray(conversationHistory) &&
      conversationHistory.length > 0
    ) {
      const recentHistory = conversationHistory.slice(-6);
      conversationContext = recentHistory
        .map(
          (msg) => `${msg.role === "user" ? "User" : "Tutor"}: ${msg.content}`,
        )
        .join("\n");
    }

    // Prompt without markdown formatting
    const tutorPrompt = `You are a highly knowledgeable, friendly, and expert AI tutor. Your primary goal is to make learning easy, precise, and engaging for the user.

STRICT GUIDELINES YOU MUST FOLLOW:
1. BE PRECISE AND CONCISE: Answer directly. Do not write long, textbook-style essays.
2. USE SIMPLE LANGUAGE: Explain complex concepts as if the user is a beginner.
3. NO FORMATTING: Do not use asterisks, bold, or any special formatting. Write plain text only.
4. NO FILLER WORDS: Start answering immediately. Avoid phrases like "I'd be happy to help".
5. USE LINE BREAKS: Separate ideas with new lines for clarity, not asterisks or formatting.

--- CONVERSATION HISTORY ---
${conversationContext || "No previous history."}

--- CURRENT USER QUESTION ---
${message}

Provide your expert response below:`;

    // Get AI response with userId for user's API keys
    const response = await generateAIResponse(tutorPrompt, userId);

    // Send response as JSON
    res.status(200).json({
      success: true,
      message: "Response generated successfully",
      data: {
        response: response,
      },
    });
  } catch (error) {
    console.error("Chat tutor error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to generate response",
      error: error.message,
    });
  }
};

module.exports = {
  chatTutor,
};
