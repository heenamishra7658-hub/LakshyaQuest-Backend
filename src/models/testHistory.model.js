const mongoose = require("mongoose");

const questionAnswerSchema = new mongoose.Schema(
  {
    questionText: String,
    options: [String],
    correctAnswer: String,
    userAnswer: String,
    isCorrect: Boolean,
    topic: String,
    difficulty: String,
  },
  { _id: false },
);

const testHistorySchema = new mongoose.Schema(
  {
    user: {
      type: String,
      required: true,
    },

    topic: {
      type: String,
      required: true,
    },

    totalQuestions: {
      type: Number,
      required: true,
    },

    correctAnswers: {
      type: Number,
      required: true,
    },

    score: {
      type: String,
      required: true,
    }, // Example: "3/5"

    weakTopics: [
      {
        type: String,
      },
    ],

    syllabusId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Syllabus",
    },

    generatedFrom: {
      type: String,
      enum: ["text-input", "syllabus-pdf"],
      default: "text-input",
    },

    examTypeUsed: {
      type: String,
    },

    topicsSelected: [
      {
        type: String,
      },
    ],

    topicWiseScore: {
      type: Map,
      of: new mongoose.Schema(
        {
          attempted: Number,
          correct: Number,
          accuracy: Number,
        },
        { _id: false },
      ),
    },

    // NEW FIELDS FOR DETAILED RESULTS
    questionsWithAnswers: [questionAnswerSchema],

    accuracy: {
      type: Number,
      default: 0,
    },

    timePerQuestion: {
      type: Number,
      default: 1,
    },

    totalTimeAllocated: {
      type: Number,
      default: 0,
    },

    actualTimeTaken: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true },
);

module.exports = mongoose.model("TestHistory", testHistorySchema);
