const examSpecificPrompts = {
  AFCAT:
    "Follow actual AFCAT style. Mix conceptual, factual and application-based questions.",
  SSC: "Follow SSC CGL/CHSL style. Include close options and common traps.",
  UPSC: "Follow UPSC Prelims style. Use statement-based, assertion-reason and analytical questions where appropriate.",
  Banking:
    "Follow IBPS/SBI PO style. Emphasize analytical thinking and practical scenarios.",
  Railway:
    "Follow RRB NTPC/Group D style. Direct and syllabus-oriented questions.",
  JEE: "Follow JEE Main/Advanced style. Numerical and concept-heavy questions.",
  NEET: "Follow NEET UG style. Strict NCERT alignment.",
};

function buildMCQPrompt(
  topics,
  syllabusText,
  difficulty,
  count,
  examType,
  includeExplanations,
) {
  const jsonTemplate = includeExplanations
    ? `{
  "questionText": "string",
  "options": ["A. option", "B. option", "C. option", "D. option"],
  "correctAnswer": "A",
  "explanation": "string",
  "difficulty": "${difficulty}",
  "topic": "topic name"
}`
    : `{
  "questionText": "string",
  "options": ["A. option", "B. option", "C. option", "D. option"],
  "correctAnswer": "A",
  "difficulty": "${difficulty}",
  "topic": "topic name"
}`;

  return `
You are an expert exam setter.

EXAM TYPE: ${examType}

DIFFICULTY: ${difficulty}

TOPICS:
${topics}

SOURCE SYLLABUS:
${syllabusText.substring(0, 6000)}

STRICT RULES:
1. Generate ONLY from provided topics.
2. Generate ONLY from syllabus.
3. Never generate random science/GK questions unless the topic explicitly requires general knowledge.
4. Never use information outside syllabus.
5. Every question must have exactly one correct answer.
6. For factual/date/important day questions, double-check the correct option against standard, widely accepted facts before finalizing.
7. Ensure the option text and the correctAnswer match exactly and are consistent.
8. Generate EXACTLY ${count} questions.
9. Return ONLY valid JSON array - no markdown, no extra text.

Return response as valid JSON array of question objects:

[
  ${jsonTemplate},
  ...
]

Do not add markdown code blocks or any text before or after JSON.`;
}

module.exports = { buildMCQPrompt };
