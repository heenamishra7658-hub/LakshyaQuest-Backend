const { generateAIResponse } = require("../utils/aiService");

const normalizeQuestion = (question) => {
  const options = Array.isArray(question?.options) ? question.options : [];
  const normalizedOptions = options.map((opt) => String(opt || "").trim());

  const extractOptionLetter = (value) => {
    const text = String(value || "").trim();
    const match = text.match(/^\s*([A-Za-z])(?=\s|[\)\.:]|$)/);
    return match ? match[1].toUpperCase() : "";
  };

  const normalizeOptionText = (value) => {
    const text = String(value || "").trim();
    const match = text.match(/^\s*[A-Za-z]\s*[\)\.:\-]\s*(.*)$/i);
    return match ? match[1].trim().toLowerCase() : text.toLowerCase();
  };

  let correctAnswer = String(question?.correctAnswer ?? "").trim();
  const answerLetter = extractOptionLetter(correctAnswer);

  if (answerLetter) {
    correctAnswer = answerLetter;
  } else {
    const targetText = normalizeOptionText(correctAnswer);
    const matchedIndex = normalizedOptions.findIndex(
      (opt) => normalizeOptionText(opt) === targetText,
    );

    if (matchedIndex >= 0) {
      correctAnswer = String.fromCharCode(65 + matchedIndex);
    }
  }

  return {
    ...question,
    options: normalizedOptions.slice(0, 4),
    correctAnswer,
  };
};

const generateQuestions = async (req, res) => {
  try {
    const { topic, difficulty, count } = req.body;

    const prompt = `Generate ${count} multiple-choice questions on ${topic} at ${difficulty} level. Return ONLY a valid JSON array. Each object inside the array must have: "questionText" (string), "options" (array of exactly 4 strings), and "correctAnswer" (string, must exactly match one of the options). For factual/date/important-day questions, verify the correct option against standard accepted facts. Ensure the option text and the correctAnswer are fully consistent. Do not include markdown or extra text.`;

    let responseText = await generateAIResponse(prompt);

    // Clean markdown if AI still adds it
    responseText = responseText
      .replace(/```json/gi, "")
      .replace(/```/g, "")
      .trim();

    // Try to extract JSON array or object
    let jsonStr = responseText;
    const arrayMatch = jsonStr.match(/\[[\s\S]*\]/);
    const objectMatch = jsonStr.match(/\{[\s\S]*\}/);

    if (arrayMatch) {
      jsonStr = arrayMatch[0];
    } else if (objectMatch) {
      jsonStr = objectMatch[0];
    }

    const parsedData = JSON.parse(jsonStr);

    // Extract array whether AI returned object with questions key or array directly
    const questions = (Array.isArray(parsedData)
      ? parsedData
      : parsedData.questions || []).map(normalizeQuestion);

    res.status(200).json({ success: true, data: questions });
  } catch (error) {
    console.error("AI Fallback Error (Questions):", error);
    res
      .status(500)
      .json({ message: "Failed to generate questions", error: error.message });
  }
};

async function generateQuestionsFromSyllabus(req, res) {
  try {
    const {
      syllabusId,
      selectedTopics,
      difficulty,
      count,
      includeExplanations,
      examTypeOverride,
    } = req.body;

    let examType = examTypeOverride || "AFCAT";
    let topicText = selectedTopics.join(", ");
    let syllabus = null;

    // Check if this is a manual entry (ID starts with "manual_") or is not a valid MongoDB ObjectId
    const isManualEntry =
      syllabusId && syllabusId.toString().startsWith("manual_");

    if (!isManualEntry) {
      // Fetch syllabus from database for PDF uploads
      const Syllabus = require("../models/syllabus.model");

      // Validate if it's a valid MongoDB ObjectId
      const mongoose = require("mongoose");
      if (!mongoose.Types.ObjectId.isValid(syllabusId)) {
        return res
          .status(400)
          .json({ success: false, message: "Invalid syllabus ID" });
      }

      syllabus = await Syllabus.findById(syllabusId);

      if (!syllabus || syllabus.userId !== req.user.id) {
        return res
          .status(403)
          .json({ success: false, message: "Not authorized" });
      }

      examType = examTypeOverride || syllabus.examType;
    }
    // For manual entries, use the provided topics and exam type directly

    // Build prompt using mcqGenerator
    const { buildMCQPrompt } = require("../utils/mcqGenerator");

    // For manual entries, use empty extractedText since no PDF was provided
    const extractedText = syllabus
      ? syllabus.extractedText
      : `Topics: ${topicText}`;
    const prompt = buildMCQPrompt(
      topicText,
      extractedText,
      difficulty,
      count,
      examType,
      includeExplanations,
    );

    // Generate questions
    const { generateAIResponse } = require("../utils/aiService");
    const response = await generateAIResponse(prompt);

    let questions = [];
    try {
      // Try to extract JSON from response (AI sometimes adds extra text)
      let jsonStr = response;

      // Remove markdown code blocks if present
      if (jsonStr.includes("```json")) {
        jsonStr = jsonStr.split("```json")[1].split("```")[0];
      } else if (jsonStr.includes("```")) {
        jsonStr = jsonStr.split("```")[1].split("```")[0];
      }

      // Find JSON array or object in response
      const arrayMatch = jsonStr.match(/\[[\s\S]*\]/);
      const objectMatch = jsonStr.match(/\{[\s\S]*\}/);

      if (arrayMatch) {
        jsonStr = arrayMatch[0];
      } else if (objectMatch) {
        jsonStr = objectMatch[0];
      }

      const parsed = JSON.parse(jsonStr.trim());
      questions = Array.isArray(parsed) ? parsed : parsed.questions || [];
      questions = questions.map(normalizeQuestion);

      if (!Array.isArray(questions) || questions.length === 0) {
        throw new Error("No questions in response");
      }
    } catch (error) {
      console.error("AI Response:", response);
      console.error("Parse error:", error.message);
      return res.status(500).json({
        success: false,
        message: "AI returned invalid format. Please try again.",
      });
    }

    res.json({
      success: true,
      data: questions,
      meta: {
        source: isManualEntry ? "manual" : "syllabus",
        syllabusId,
        examType,
        difficulty,
      },
    });
  } catch (error) {
    console.error("Generation error:", error);
    res.status(500).json({ success: false, message: error.message });
  }
}

module.exports = { generateQuestions, generateQuestionsFromSyllabus };
