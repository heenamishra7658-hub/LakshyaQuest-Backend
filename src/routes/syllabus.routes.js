const express = require('express');
const multer = require('multer');
const router = express.Router();
const { protect } = require('../middlewares/auth.middleware');
const {
  uploadSyllabus,
  getSyllabusList,
  getSyllabusDetails,
  deleteSyllabus,
} = require('../controllers/syllabus.controller');

const upload = multer({
  limits: { fileSize: 50 * 1024 * 1024 }, // 50MB
  fileFilter: (req, file, cb) => {
    if (file.mimetype === 'application/pdf') {
      cb(null, true);
    } else {
      cb(new Error('Only PDF files allowed'));
    }
  },
});

router.post('/upload', protect, upload.single('pdf'), uploadSyllabus);
router.get('/list', protect, getSyllabusList);
router.get('/:syllabusId', protect, getSyllabusDetails);
router.delete('/:syllabusId', protect, deleteSyllabus);

module.exports = router;