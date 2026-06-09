const TestHistory = require("../models/testHistory.model");

const submitTest = async (req, res) => {
  try {
    const {
      topic,
      totalQuestions,
      correctAnswers,
      weakTopics,
      questionsWithAnswers,
      timePerQuestion,
      totalTimeAllocated,
      actualTimeTaken,
    } = req.body;

    const scoreFraction = `${correctAnswers}/${totalQuestions}`;
    const accuracy = Math.round((correctAnswers / totalQuestions) * 100);

    const testResult = new TestHistory({
      user: req.user.id,
      topic,
      totalQuestions,
      correctAnswers,
      score: scoreFraction,
      weakTopics: weakTopics || [],
      questionsWithAnswers: questionsWithAnswers || [],
      accuracy,
      timePerQuestion: timePerQuestion || 1,
      totalTimeAllocated: totalTimeAllocated || 0,
      actualTimeTaken: actualTimeTaken || 0,
    });

    await testResult.save();
    res.status(201).json({
      success: true,
      data: testResult,
      message: "Test submitted successfully",
    });
  } catch (error) {
    res
      .status(500)
      .json({ message: "Test submission failed", error: error.message });
  }
};

const getTestHistory = async (req, res) => {
  try {
    const history = await TestHistory.find({ user: req.user.id })
      .sort({ createdAt: -1 })
      .select("-questionsWithAnswers"); // Don't return full details in list

    res.status(200).json({ success: true, data: history });
  } catch (error) {
    res.status(500).json({ message: "Failed to fetch history" });
  }
};

// Get specific test with all details including questions and answers
const getTestDetail = async (req, res) => {
  try {
    const { testId } = req.params;

    const test = await TestHistory.findOne({
      _id: testId,
      user: req.user.id,
    });

    if (!test) {
      return res.status(404).json({
        success: false,
        message: "Test not found",
      });
    }

    res.status(200).json({
      success: true,
      data: test,
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch test details",
      error: error.message,
    });
  }
};

// Get recent tests for dashboard (last 3 tests)
const getRecentTests = async (req, res) => {
  try {
    const recentTests = await TestHistory.find({ user: req.user.id })
      .sort({ createdAt: -1 })
      .limit(3)
      .select("-questionsWithAnswers");

    res.status(200).json({
      success: true,
      data: recentTests,
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch recent tests",
      error: error.message,
    });
  }
};

// Update existing test (for retakes)
const updateTest = async (req, res) => {
  try {
    const { testId } = req.params;
    const {
      topic,
      totalQuestions,
      correctAnswers,
      weakTopics,
      questionsWithAnswers,
      timePerQuestion,
      totalTimeAllocated,
      actualTimeTaken,
    } = req.body;

    // Find test and verify ownership
    const test = await TestHistory.findOne({
      _id: testId,
      user: req.user.id,
    });

    if (!test) {
      return res.status(404).json({
        success: false,
        message: "Test not found",
      });
    }

    // Calculate new accuracy
    const accuracy = Math.round((correctAnswers / totalQuestions) * 100);
    const scoreFraction = `${correctAnswers}/${totalQuestions}`;

    // Update test fields
    test.topic = topic || test.topic;
    test.totalQuestions = totalQuestions || test.totalQuestions;
    test.correctAnswers = correctAnswers || test.correctAnswers;
    test.score = scoreFraction;
    test.accuracy = accuracy;
    test.weakTopics = weakTopics || [];
    test.questionsWithAnswers = questionsWithAnswers || [];
    test.timePerQuestion = timePerQuestion || test.timePerQuestion;
    test.totalTimeAllocated = totalTimeAllocated || test.totalTimeAllocated;
    test.actualTimeTaken = actualTimeTaken || test.actualTimeTaken;
    test.updatedAt = new Date(); // Update timestamp

    await test.save();

    res.status(200).json({
      success: true,
      data: test,
      message: "Test updated successfully",
    });
  } catch (error) {
    res.status(500).json({
      message: "Test update failed",
      error: error.message,
    });
  }
};

// Delete test
const deleteTest = async (req, res) => {
  try {
    const { testId } = req.params;

    // Find test and verify ownership
    const test = await TestHistory.findOne({
      _id: testId,
      user: req.user.id,
    });

    if (!test) {
      return res.status(404).json({
        success: false,
        message: "Test not found",
      });
    }

    // Delete the test
    await TestHistory.findByIdAndDelete(testId);

    res.status(200).json({
      success: true,
      message: "Test deleted successfully",
    });
  } catch (error) {
    res.status(500).json({
      message: "Test deletion failed",
      error: error.message,
    });
  }
};

module.exports = {
  submitTest,
  getTestHistory,
  getTestDetail,
  getRecentTests,
  updateTest,
  deleteTest,
};
