const { generateAIResponse } = require("../utils/aiService");

const examKeywords = {
  AFCAT: [
    "Air Force",
    "Officers",
    "defense",
    "military",
    "AFCAT",
    "Indian Air Force",
  ],
  SSC: ["Staff Selection", "Combined", "Tier", "SSC", "government"],
  UPSC: ["Civil Services", "UPSC", "IAS", "preliminary", "mains"],
  Banking: ["Bank", "Clerk", "PO", "aptitude", "banking", "financial"],
  Railway: ["Railway", "RRB", "loco", "transport"],
  JEE: ["Joint Entrance", "Physics", "Chemistry", "Mathematics", "JEE"],
  NEET: ["Medical", "Biology", "NEET", "Botany", "Zoology", "NEET-UG"],
  "Verbal English": [
    "Verbal",
    "English",
    "Comprehension",
    "Grammar",
    "vocabulary",
  ],
  "Maths Reasoning": [
    "Maths",
    "Mathematics",
    "Reasoning",
    "Quantitative",
    "Numerical",
  ],
  "Current Affairs": [
    "Current",
    "Affairs",
    "News",
    "Events",
    "Politics",
    "Economics",
  ],
};

function detectExamByKeywords(text) {
  const textLower = text.toLowerCase();
  let maxMatches = 0;
  let detectedExam = "Custom";

  for (const [exam, keywords] of Object.entries(examKeywords)) {
    const matches = keywords.filter((kw) =>
      textLower.includes(kw.toLowerCase()),
    ).length;
    if (matches > maxMatches) {
      maxMatches = matches;
      detectedExam = exam;
    }
  }

  return maxMatches > 0 ? detectedExam : "Custom";
}

async function detectExamType(text) {
  try {
    // First try keyword matching
    const detectedExam = detectExamByKeywords(text);
    if (detectedExam !== "Custom") {
      return { examType: detectedExam, confidence: "high", method: "auto" };
    }

    // Fallback to AI detection
    const prompt = `Analyze this exam syllabus and identify the exam type. Return ONLY this JSON: {"examType":"AFCAT|SSC|UPSC|Banking|Railway|JEE|NEET|Verbal English|Maths Reasoning|Current Affairs|Custom","confidence":"high|medium|low"}

Syllabus text:
${text.substring(0, 2000)}`;

    const response = await generateAIResponse(prompt);
    const parsed = JSON.parse(response);
    return {
      examType: parsed.examType,
      confidence: parsed.confidence,
      method: "auto",
    };
  } catch (error) {
    console.error("Exam detection error:", error);
    return { examType: "Custom", confidence: "low", method: "auto" };
  }
}

module.exports = { detectExamType };
