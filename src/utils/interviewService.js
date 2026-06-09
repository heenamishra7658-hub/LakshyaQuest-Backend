const { generateAIResponse } = require("./aiService");

// Generate interview questions based on job speciality, tech stacks, and difficulty
const generateInterviewQuestions = async (
  jobSpeciality,
  techStacks,
  numberOfQuestions,
) => {
  try {
    const techStackList = techStacks.join(", ");

    const prompt = `Generate ${numberOfQuestions} technical interview only verbal questions for a ${jobSpeciality} position with expertise in: ${techStackList}.

Format the response as a JSON array with the following structure:
[
  {
    "id": "q1",
    "question": "Question text here?",
    "difficulty": "Easy|Medium|Hard",
    "expectedKeywords": ["keyword1", "keyword2"],
    "idealAnswer": "Brief ideal answer"
  }
]

Make sure the questions are realistic, challenging but fair, and relevant to the role and technologies mentioned. Return ONLY the JSON array without any additional text, code blocks, or markdown formatting.`;

    const response = await generateAIResponse(prompt);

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
    const questionsData = JSON.parse(jsonString);

    return questionsData.map((q, index) => ({
      questionId: `q${index + 1}`,
      questionText: q.question,
      difficulty: q.difficulty || "Medium",
      expectedKeywords: q.expectedKeywords || [],
      idealAnswer: q.idealAnswer || "",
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
) => {
  try {
    const prompt = `You are an expert technical interviewer evaluating a candidate's answer for a ${jobSpeciality} position.

Question: "${question}"

Candidate's Answer: "${userAnswer}"

Expected Keywords/Topics: ${expectedKeywords && expectedKeywords.length > 0 ? expectedKeywords.join(", ") : "N/A"}

Please analyze the answer and provide:
1. A score from 0-10
2. Whether the answer is correct (true/false)
3. Detailed feedback on what was good and what could be improved
4. Specific suggestions for improvement

Format your response as JSON:
{
  "score": <number 0-10>,
  "isCorrect": <boolean>,
  "feedback": "Detailed feedback text",
  "strengths": ["strength1", "strength2"],
  "areasForImprovement": ["area1", "area2"],
  "suggestions": "Specific suggestions for improvement"
}

Return ONLY the JSON without any additional text, code blocks, or markdown formatting.`;

    const response = await generateAIResponse(prompt);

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
      feedback: "Unable to analyze the answer. Please try again.",
      strengths: [],
      areasForImprovement: [],
      suggestions: "",
    };
  }
};

// Calculate overall score and generate comprehensive feedback
const generateOverallFeedback = async (jobSpeciality, answers, techStacks) => {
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

    const response = await generateAIResponse(prompt);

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
