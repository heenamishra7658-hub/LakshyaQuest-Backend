const { generateAIResponse } = require("./aiServiceEnhanced");

// Generate interview questions based on job speciality, tech stacks, and difficulty
const generateInterviewQuestions = async (
  jobSpeciality,
  techStacks,
  numberOfQuestions,
  userId = null,
) => {
  try {
    const techStackList = techStacks.join(", ");

    const prompt = `You are a senior technical expert. Generate ${numberOfQuestions} technical interview questions for a ${jobSpeciality} position. Tech stack: ${techStackList}.

CRITICAL: For each idealAnswer:
- Only include VERIFIED, ACCURATE information
- Avoid speculation or hallucinated details
- Focus on core concepts, proven best practices, and standard implementations
- Include specific technical terminology but keep it factual
- If unsure about something, mention it with "typically" or "generally"
- 2-3 sentences with accurate technical details

Return ONLY this JSON (no markdown, no explanation):
[
  {
    "id": "q1",
    "question": "Question here?",
    "difficulty": "Easy|Medium|Hard",
    "expectedKeywords": ["keyword1", "keyword2"],
    "idealAnswer": "Accurate, verified answer based on industry standards and documentation."
  }
]`;

    const response = await generateAIResponse(prompt, userId);

    // Extract JSON from response - remove markdown formatting if present
    let jsonString = response.trim();

    // Remove markdown code blocks if present
    if (jsonString.includes("```json")) {
      jsonString = jsonString
        .replace(/```json\n?/g, "")
        .replace(/```\n?/g, "")
        .trim();
    } else if (jsonString.includes("```")) {
      jsonString = jsonString.replace(/```\n?/g, "").trim();
    }

    // Try to extract JSON array from text
    const jsonMatch = jsonString.match(/\[[\s\S]*\]/);
    if (jsonMatch) {
      jsonString = jsonMatch[0];
    }

    // Parse the JSON response
    let questionsData;
    try {
      questionsData = JSON.parse(jsonString);
    } catch (parseError) {
      console.error("JSON Parse Error:", parseError);
      console.error("Attempted to parse:", jsonString.substring(0, 500));
      throw new Error("Failed to parse AI response as JSON");
    }

    return questionsData.map((q, index) => ({
      questionId: `q${index + 1}`,
      questionText: q.question || "Question not available",
      difficulty: q.difficulty || "Medium",
      expectedKeywords: q.expectedKeywords || [],
      idealAnswer: q.idealAnswer || "To be determined during evaluation",
    }));
  } catch (error) {
    console.error("Error generating interview questions:", error);
    throw new Error("Failed to generate interview questions");
  }
};

// Analyze user's voice answer and provide feedback
const analyzeAnswer = async (
  question,
  userAnswer,
  expectedKeywords,
  jobSpeciality,
  userId = null,
) => {
  try {
    const prompt = `You are an expert technical interviewer for a ${jobSpeciality} position.

Question: "${question}"

Candidate's Answer: "${userAnswer}"

CRITICAL INSTRUCTIONS FOR ACCURACY:
- Base correctness ONLY on industry standards, documentation, and proven best practices
- Do NOT hallucinate or invent details
- If the candidate mentions incorrect concepts, clearly identify what's wrong
- Score 0-10: 9-10 (excellent, covers all key points), 7-8 (good, minor gaps), 5-6 (partial understanding), 0-4 (poor or incorrect)
- correctAnswer should be what a SENIOR developer would say - factual and verifiable
- Do NOT make up technical details that aren't part of standard knowledge

Respond with ONLY this JSON (no markdown):
{
  "score": <0-10>,
  "isCorrect": <true if mostly correct, false if has major errors>,
  "correctAnswer": "What the correct/ideal answer should be based on proven standards",
  "feedback": "Specific feedback on their answer quality",
  "strengths": ["what they did well"],
  "areasForImprovement": ["specific areas to improve"],
  "suggestions": "How to improve their answer"
}`;

    const response = await generateAIResponse(prompt, userId);

    // Extract JSON from response - remove markdown formatting if present
    let jsonString = response.trim();

    // Remove markdown code blocks if present
    if (jsonString.includes("```json")) {
      jsonString = jsonString
        .replace(/```json\n?/g, "")
        .replace(/```\n?/g, "")
        .trim();
    } else if (jsonString.includes("```")) {
      jsonString = jsonString.replace(/```\n?/g, "").trim();
    }

    // Try to extract JSON object from text
    const jsonMatch = jsonString.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      jsonString = jsonMatch[0];
    }

    const analysis = JSON.parse(jsonString);

    return {
      score: Math.min(10, Math.max(0, analysis.score || 0)),
      isCorrect: analysis.isCorrect || false,
      correctAnswer: analysis.correctAnswer || "",
      feedback: analysis.feedback || "Unable to analyze",
      strengths: Array.isArray(analysis.strengths) ? analysis.strengths : [],
      areasForImprovement: Array.isArray(analysis.areasForImprovement)
        ? analysis.areasForImprovement
        : [],
      suggestions: analysis.suggestions || "",
    };
  } catch (error) {
    console.error("Error analyzing answer:", error);
    return {
      score: 5,
      isCorrect: false,
      correctAnswer: "Unable to determine the correct answer",
      feedback: "Unable to analyze the answer. Please try again.",
      strengths: [],
      areasForImprovement: [],
      suggestions: "",
    };
  }
};

// Calculate overall score and generate comprehensive feedback
const generateOverallFeedback = async (
  jobSpeciality,
  answers,
  techStacks,
  userId = null,
) => {
  try {
    const averageScore =
      answers.reduce((sum, a) => sum + a.score, 0) / answers.length;

    const strengths = answers
      .filter((a) => a.score >= 7)
      .map((a) => a.questionText);

    const weaknesses = answers
      .filter((a) => a.score < 5)
      .map((a) => a.questionText);

    const prompt = `You are an expert technical interviewer. Based on the following interview performance, generate a comprehensive interview feedback report.

Job Position: ${jobSpeciality}
Technologies: ${techStacks.join(", ")}
Average Score: ${averageScore.toFixed(1)}/10
Number of Questions: ${answers.length}

Topics where candidate excelled:
${strengths.length > 0 ? strengths.join(", ") : "None"}

Topics where candidate struggled:
${weaknesses.length > 0 ? weaknesses.join(", ") : "None"}

Please provide:
1. Overall assessment
2. Key strengths
3. Areas needing improvement
4. Specific action items for improvement
5. Recommended learning resources or topics
6. Hiring recommendation (Excellent/Good/Average/Need Improvement)

Format as JSON:
{
  "overallAssessment": "text",
  "keyStrengths": ["strength1", "strength2"],
  "areasForImprovement": ["area1", "area2"],
  "actionItems": ["item1", "item2"],
  "recommendedResources": ["resource1", "resource2"],
  "hiringRecommendation": "text"
}

Return ONLY the JSON without any additional text, code blocks, or markdown formatting.`;

    const response = await generateAIResponse(prompt, userId);

    // Extract JSON from response - remove markdown formatting if present
    let jsonString = response.trim();

    // Remove markdown code blocks if present
    if (jsonString.includes("```json")) {
      jsonString = jsonString
        .replace(/```json\n?/g, "")
        .replace(/```\n?/g, "")
        .trim();
    } else if (jsonString.includes("```")) {
      jsonString = jsonString.replace(/```\n?/g, "").trim();
    }

    // Try to extract JSON object from text
    const jsonMatch = jsonString.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      jsonString = jsonMatch[0];
    }

    const feedback = JSON.parse(jsonString);

    return {
      overallScore: averageScore,
      overallFeedback: feedback.overallAssessment || "Interview completed",
      notes: [
        {
          title: "Key Strengths",
          content: (Array.isArray(feedback.keyStrengths)
            ? feedback.keyStrengths
            : []
          ).join(", "),
          category: "Strength",
        },
        {
          title: "Areas for Improvement",
          content: (Array.isArray(feedback.areasForImprovement)
            ? feedback.areasForImprovement
            : []
          ).join(", "),
          category: "Weakness",
        },
        {
          title: "Action Items",
          content: (Array.isArray(feedback.actionItems)
            ? feedback.actionItems
            : []
          ).join(", "),
          category: "Improvement",
        },
        {
          title: "Recommended Learning Resources",
          content: (Array.isArray(feedback.recommendedResources)
            ? feedback.recommendedResources
            : []
          ).join(", "),
          category: "Resources",
        },
        {
          title: "Hiring Recommendation",
          content: feedback.hiringRecommendation || "",
          category: "Recommendation",
        },
      ],
    };
  } catch (error) {
    console.error("Error generating overall feedback:", error);
    return {
      overallScore: 0,
      overallFeedback: "Unable to generate feedback",
      notes: [],
    };
  }
};

module.exports = {
  generateInterviewQuestions,
  analyzeAnswer,
  generateOverallFeedback,
};
