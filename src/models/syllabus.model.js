const mongoose = require("mongoose");

const syllabusSchema = new mongoose.Schema(
  {
    userId: {
      type: String,
      required: true,
    },
    examType: {
      type: String,
      enum: [
        "AFCAT",
        "SSC",
        "UPSC",
        "Banking",
        "Railway",
        "JEE",
        "NEET",
        "Custom",
        "Verbal English",
        "Maths Reasoning",
        "Current Affairs",
      ],
      required: true,
    },
    examTypeDetectionMethod: {
      type: String,
      enum: ["auto", "manual"],
      default: "auto",
    },
    syllabusPDF: {
      type: Buffer,
      required: true,
    },
    fileName: {
      type: String,
      required: true,
    },
    extractedText: {
      type: String,
      required: true,
    },
    syllabusSummary: {
  type: String,
  default: "",
},
    topics: [
      {
        name: String,
        subtopics: [String],
        estimatedWeightage: Number,
      },
    ],
    examPattern: {
      totalQuestions: Number,
      duration: Number,
      sections: [String],
      markingScheme: String,
    },
  },
  { timestamps: true },
);

module.exports = mongoose.model("Syllabus", syllabusSchema);
