const Syllabus = require('../models/syllabus.model');
const { extractTextFromPDF } = require('../utils/pdfProcessor');
const { detectExamType } = require('../utils/examDetector');
const { extractTopics, getDefaultTopics } = require('../utils/topicExtractor');

async function uploadSyllabus(req, res) {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No file uploaded' });
    }

    // Extract text from PDF
    const extractedText = await extractTextFromPDF(req.file.buffer);
    if (!extractedText || extractedText.trim().length < 100) {
      return res.status(400).json({ success: false, message: 'Cannot read PDF. Please try another file' });
    }

    // Detect exam type
    const detectionResult = await detectExamType(extractedText);
    const examType = detectionResult.examType;

    // Extract topics
    let topics = extractTopics(extractedText);
    if (topics.length === 0) { 
      topics = getDefaultTopics(examType);
    }

    // Create exam pattern (default)
    const examPattern = {
      totalQuestions: 100,
      duration: 120,
      sections: topics.map(t => t.name),
      markingScheme: '+1 for correct, 0 for wrong',
    };

    // Save to database
    const syllabus = new Syllabus({
      userId: req.user.id,
      examType,
      examTypeDetectionMethod: detectionResult.method,
      syllabusPDF: req.file.buffer,
      fileName: req.file.originalname,
      extractedText,
      topics,
      examPattern,
    });

    await syllabus.save();

    res.json({
      success: true,
      syllabusId: syllabus._id,
      examType,
      confidence: detectionResult.confidence,
      topics,
      examPattern,
    });
  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
}

async function getSyllabusList(req, res) {
  try {
    const syllabi = await Syllabus.find({ userId: req.user.id }).select('-syllabusPDF -extractedText');
    res.json({ success: true, data: syllabi });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
}

async function getSyllabusDetails(req, res) {
  try {
    const syllabus = await Syllabus.findById(req.params.syllabusId);
    
    if (!syllabus || syllabus.userId !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    res.json({ success: true, data: syllabus });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
}

async function deleteSyllabus(req, res) {
  try {
    const syllabus = await Syllabus.findById(req.params.syllabusId);
    
    if (!syllabus || syllabus.userId !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    await Syllabus.deleteOne({ _id: req.params.syllabusId });
    res.json({ success: true, message: 'Syllabus deleted' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
}

module.exports = {
  uploadSyllabus,
  getSyllabusList,
  getSyllabusDetails,
  deleteSyllabus,
};