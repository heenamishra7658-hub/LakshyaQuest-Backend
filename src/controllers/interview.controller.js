const Interview = require("../models/interview.model");
const {
  generateInterviewQuestions,
  analyzeAnswer,
  generateOverallFeedback,
} = require("../utils/interviewService");

// Start a new interview
exports.startInterview = async (req, res) => {
  try {
    const { jobSpeciality, techStacks, numberOfQuestions } = req.body;
    const userId = req.user?.id;

    // Validate input
    if (!jobSpeciality || !techStacks || !numberOfQuestions) {
      return res.status(400).json({
        success: false,
        message:
          "Please provide jobSpeciality, techStacks, and numberOfQuestions",
      });
    }

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "User not authenticated",
      });
    }

    if (numberOfQuestions < 1 || numberOfQuestions > 20) {
      return res.status(400).json({
        success: false,
        message: "Number of questions must be between 1 and 20",
      });
    }

    // Generate interview questions
    const questions = await generateInterviewQuestions(
      jobSpeciality,
      techStacks,
      numberOfQuestions,
    );

    // Create new interview record
    const interview = new Interview({
      userId,
      jobSpeciality,
      techStacks,
      numberOfQuestions,
      questions: questions.map((q) => ({
        questionId: q.questionId,
        questionText: q.questionText,
        difficulty: q.difficulty,
        idealAnswer: q.idealAnswer,
      })),
      status: "In Progress",
    });

    await interview.save();

    res.status(201).json({
      success: true,
      message: "Interview started successfully",
      data: {
        interviewId: interview._id,
        jobSpeciality: interview.jobSpeciality,
        techStacks: interview.techStacks,
        questions: interview.questions,
        numberOfQuestions: interview.numberOfQuestions,
      },
    });
  } catch (error) {
    console.error("Error starting interview:", error);
    res.status(500).json({
      success: false,
      message: "Failed to start interview",
      error: error.message,
    });
  }
};

// Get interview details by ID
exports.getInterview = async (req, res) => {
  try {
    const { interviewId } = req.params;
    const userId = req.user.id;

    const interview = await Interview.findOne({
      _id: interviewId,
      userId,
    });

    if (!interview) {
      return res.status(404).json({
        success: false,
        message: "Interview not found",
      });
    }

    res.status(200).json({
      success: true,
      data: interview,
    });
  } catch (error) {
    console.error("Error fetching interview:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch interview",
      error: error.message,
    });
  }
};

// Submit an answer for a question
exports.submitAnswer = async (req, res) => {
  try {
    const { interviewId } = req.params;
    const { questionId, questionText, userAnswer } = req.body;
    const userId = req.user.id;

    if (!userAnswer || !questionId) {
      return res.status(400).json({
        success: false,
        message: "Please provide questionId and userAnswer",
      });
    }

    const interview = await Interview.findOne({
      _id: interviewId,
      userId,
    });

    if (!interview) {
      return res.status(404).json({
        success: false,
        message: "Interview not found",
      });
    }

    // Find the question
    const question = interview.questions.find(
      (q) => q.questionId === questionId,
    );
    if (!question) {
      return res.status(404).json({
        success: false,
        message: "Question not found in this interview",
      });
    }

    // Generate immediate feedback for this answer
    const analysis = await analyzeAnswer(
      questionText || question.questionText,
      userAnswer,
      [],
      interview.jobSpeciality,
    );

    // Get correct answer - use idealAnswer from question, or use AI-generated one as fallback
    let correctAnswerText =
      question.idealAnswer || analysis.correctAnswer || "";

    // Create answer object WITH analysis and ideal answer from question
    const answerObj = {
      questionId,
      questionText: questionText || question.questionText,
      userAnswer,
      isCorrect: analysis.isCorrect,
      feedback: analysis.feedback,
      score: analysis.score,
      correctAnswer: correctAnswerText,
      strengths: analysis.strengths,
      areasForImprovement: analysis.areasForImprovement,
      suggestions: analysis.suggestions,
      analyzedAt: new Date(),
    };

    // Use atomic push operation to avoid version conflicts
    const updatedInterview = await Interview.findByIdAndUpdate(
      interviewId,
      { $push: { answers: answerObj } },
      { returnDocument: "after", runValidators: true },
    );

    if (!updatedInterview) {
      return res.status(404).json({
        success: false,
        message: "Failed to save answer",
      });
    }

    res.status(200).json({
      success: true,
      message: "Answer submitted successfully",
      feedback: analysis,
    });
  } catch (error) {
    console.error("Error submitting answer:", error);
    res.status(500).json({
      success: false,
      message: "Failed to submit answer",
      error: error.message,
    });
  }
};

// Complete interview and generate feedback
exports.completeInterview = async (req, res) => {
  try {
    const { interviewId } = req.params;
    const userId = req.user.id;

    // First, fetch the interview to check if it exists and belongs to user
    let interview = await Interview.findOne({
      _id: interviewId,
      userId,
    });

    if (!interview) {
      return res.status(404).json({
        success: false,
        message: "Interview not found",
      });
    }

    if (interview.answers.length === 0) {
      return res.status(400).json({
        success: false,
        message: "No answers submitted yet",
      });
    }

    // Analyze each answer
    for (let i = 0; i < interview.answers.length; i++) {
      const answer = interview.answers[i];
      if (!answer.feedback || answer.feedback === "") {
        const analysis = await analyzeAnswer(
          answer.questionText,
          answer.userAnswer,
          [],
          interview.jobSpeciality,
        );

        answer.isCorrect = analysis.isCorrect;
        answer.score = analysis.score;
        answer.feedback = analysis.feedback;
        answer.strengths = analysis.strengths;
        answer.areasForImprovement = analysis.areasForImprovement;
        answer.suggestions = analysis.suggestions;
      }
    }

    // Generate overall feedback
    const feedbackData = await generateOverallFeedback(
      interview.jobSpeciality,
      interview.answers,
      interview.techStacks,
    );

    // Use findByIdAndUpdate to avoid version conflicts
    const updatedInterview = await Interview.findByIdAndUpdate(
      interviewId,
      {
        $set: {
          answers: interview.answers,
          overallScore: feedbackData.overallScore,
          overallFeedback: feedbackData.overallFeedback,
          notes: feedbackData.notes,
          status: "Completed",
          completedAt: new Date(),
        },
      },
      { returnDocument: "after", runValidators: true },
    );

    if (!updatedInterview) {
      return res.status(404).json({
        success: false,
        message: "Failed to update interview",
      });
    }

    res.status(200).json({
      success: true,
      message: "Interview completed successfully",
      data: {
        interviewId: updatedInterview._id,
        overallScore: updatedInterview.overallScore,
        overallFeedback: updatedInterview.overallFeedback,
        answers: updatedInterview.answers,
        notes: updatedInterview.notes,
        totalQuestions: updatedInterview.questions.length,
        answeredQuestions: updatedInterview.answers.length,
        completedAt: updatedInterview.completedAt,
      },
    });
  } catch (error) {
    console.error("Error completing interview:", error);
    res.status(500).json({
      success: false,
      message: "Failed to complete interview",
      error: error.message,
    });
  }
};

// Get all interviews for a user
exports.getUserInterviews = async (req, res) => {
  try {
    const userId = req.user.id;

    const interviews = await Interview.find({ userId })
      .select(
        "_id jobSpeciality techStacks numberOfQuestions overallScore status createdAt completedAt",
      )
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      data: interviews,
    });
  } catch (error) {
    console.error("Error fetching user interviews:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch interviews",
      error: error.message,
    });
  }
};

// Get interview results
exports.getInterviewResults = async (req, res) => {
  try {
    const { interviewId } = req.params;
    const userId = req.user.id;

    const interview = await Interview.findOne({
      _id: interviewId,
      userId,
    });

    if (!interview) {
      return res.status(404).json({
        success: false,
        message: "Interview not found",
      });
    }

    res.status(200).json({
      success: true,
      data: {
        jobSpeciality: interview.jobSpeciality,
        techStacks: interview.techStacks,
        overallScore: interview.overallScore,
        overallFeedback: interview.overallFeedback,
        notes: interview.notes,
        answers: interview.answers,
        totalQuestions: interview.questions.length,
        completedAt: interview.completedAt,
      },
    });
  } catch (error) {
    console.error("Error fetching interview results:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch interview results",
      error: error.message,
    });
  }
};

// Delete an interview
exports.deleteInterview = async (req, res) => {
  try {
    const { interviewId } = req.params;
    const userId = req.user.id;

    const interview = await Interview.findOneAndDelete({
      _id: interviewId,
      userId,
    });

    if (!interview) {
      return res.status(404).json({
        success: false,
        message: "Interview not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Interview deleted successfully",
    });
  } catch (error) {
    console.error("Error deleting interview:", error);
    res.status(500).json({
      success: false,
      message: "Failed to delete interview",
      error: error.message,
    });
  }
};

// Retake a previous interview (reset for re-answering)
exports.retakeInterview = async (req, res) => {
  try {
    const { interviewId } = req.params;
    const userId = req.user.id;

    const interview = await Interview.findOne({
      _id: interviewId,
      userId,
    });

    if (!interview) {
      return res.status(404).json({
        success: false,
        message: "Interview not found",
      });
    }

    // Reset interview for retake
    interview.answers = [];
    interview.status = "In Progress";
    interview.completedAt = null;
    interview.overallScore = 0;
    interview.overallFeedback = "";
    interview.notes = [];
    interview.startedAt = new Date();

    await interview.save();

    res.status(200).json({
      success: true,
      message: "Interview reset for retake",
      data: {
        interviewId: interview._id,
        jobSpeciality: interview.jobSpeciality,
        techStacks: interview.techStacks,
        questions: interview.questions,
        numberOfQuestions: interview.numberOfQuestions,
      },
    });
  } catch (error) {
    console.error("Error retaking interview:", error);
    res.status(500).json({
      success: false,
      message: "Failed to retake interview",
      error: error.message,
    });
  }
};
