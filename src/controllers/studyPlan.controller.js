const { generateAIResponse } = require("../utils/aiService");
const StudyPlan = require("../models/studyPlan.model");

const generatePlan = async (req, res) => {
  try {
    const { topic, weakAreas, days } = req.body;

    // Basic validation
    if (!topic || !weakAreas || !Array.isArray(weakAreas) || !days) {
      return res.status(400).json({
        success: false,
        message: "Topic, weakAreas array, and days are required"
      });
    }

    const prompt = `
Create a ${days}-day study plan for weak areas in ${topic}: ${weakAreas.join(", ")}.

IMPORTANT RULES:
- Return ONLY a valid JSON object
- Keys must be exactly "Day 1", "Day 2", etc.
- Values must be a single plain string
- No markdown
- No code blocks
- No explanations

Example:
{
  "Day 1": "Study auto keyword and practice 2 questions.",
  "Day 2": "Focus on const and static variables."
}
`;

    let responseText = await generateAIResponse(prompt);

    // Clean AI response
    responseText = responseText
      .replace(/```json/gi, "")
      .replace(/```/g, "")
      .trim();

    let plan;

    // Safe JSON parsing
    try {
      plan = JSON.parse(responseText);
    } catch (parseError) {
      console.error("Invalid AI JSON Response:", responseText);
      return res.status(500).json({
        success: false,
        message: "AI returned invalid JSON format",
        error: parseError.message
      });
    }

    // Save to database
    const newPlan = await StudyPlan.create({
      user: req.user.id,
      title: `${topic} - ${days} Day Recovery Plan`,
      plan
    });

    res.status(200).json({
      success: true,
      data: newPlan
    });

  } catch (error) {
    console.error("AI Fallback Error (Study Plan):", error);

    res.status(500).json({
      success: false,
      message: "Plan generation failed",
      error: error.message
    });
  }
};

const getStudyPlans = async (req, res) => {
  try {
    const plans = await StudyPlan.find({ user: req.user.id }).sort({ createdAt: -1 });
    res.status(200).json({ success: true, data: plans });
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch plans" });
  }
};


module.exports = { generatePlan, getStudyPlans };
