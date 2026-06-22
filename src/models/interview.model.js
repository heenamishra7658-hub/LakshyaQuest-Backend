const mongoose = require("mongoose");

const InterviewSchema = new mongoose.Schema(
  {
    userId: {
      type: String,
      required: true,
    },
    jobSpeciality: {
      type: String,
      required: true,
      example: "Frontend Developer, Backend Developer, Full Stack, etc.",
    },
    techStacks: {
      type: [String],
      required: true,
      example: ["React", "Node.js", "MongoDB"],
    },
    numberOfQuestions: {
      type: Number,
      required: true,
      min: 1,
      max: 20,
    },
    questions: [
      {
        questionId: String,
        questionText: String,
        difficulty: {
          type: String,
          enum: ["Easy", "Medium", "Hard"],
          default: "Medium",
        },
        idealAnswer: String, // The correct/ideal answer to this question
        createdAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],
    answers: [
      {
        questionId: String,
        questionText: String,
        userAnswer: String, // Transcribed voice answer
        audioUrl: String, // Optional: URL to stored audio
        isCorrect: Boolean,
        feedback: String,
        correctAnswer: String, // Expected/correct answer
        score: Number, // Score out of 10 for this answer
        strengths: [String], // What the user did well
        areasForImprovement: [String], // Areas to improve
        suggestions: String, // Specific suggestions
        analyzedAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],
    overallScore: {
      type: Number,
      min: 0,
      max: 10,
      default: 0,
    },
    overallFeedback: String,
    notes: [
      {
        title: String,
        content: String,
        category: String, // "Strength", "Weakness", "Improvement", etc.
      },
    ],
    status: {
      type: String,
      enum: ["In Progress", "Completed", "Submitted"],
      default: "In Progress",
    },
    totalDuration: Number, // In seconds
    startedAt: {
      type: Date,
      default: Date.now,
    },
    completedAt: Date,
    createdAt: {
      type: Date,
      default: Date.now,
    },
    updatedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { versionKey: false },
);

// Update the updatedAt timestamp on save
InterviewSchema.pre("save", function () {
  this.updatedAt = new Date();
});

module.exports = mongoose.model("Interview", InterviewSchema);
