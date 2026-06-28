const express = require('express');
const multer = require('multer');
const path = require('path');
const authenticate = require('../middleware/auth');
const roleCheck = require('../middleware/role');
const Subject = require('../models/Subject');
const Note = require('../models/Note');
const Quiz = require('../models/Quiz');
const Question = require('../models/Question');
const Attempt = require('../models/Attempt');

const router = express.Router();
router.use(authenticate, roleCheck('admin'));

// Multer setup
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, 'uploads/');
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9) + path.extname(file.originalname);
    cb(null, uniqueSuffix);
  }
});
const upload = multer({ storage, fileFilter: (req, file, cb) => {
  if (file.mimetype === 'application/pdf') cb(null, true);
  else cb(new Error('Only PDF files are allowed'), false);
}});

// ================= SUBJECTS =================
router.get('/subjects', async (req, res) => {
  const subjects = await Subject.find();
  res.json(subjects);
});

router.post('/subjects', async (req, res) => {
  try {
    const { name, description } = req.body;
    const subject = new Subject({ name, description });
    await subject.save();
    res.status(201).json(subject);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

router.put('/subjects/:id', async (req, res) => {
  try {
    const subject = await Subject.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json(subject);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

router.delete('/subjects/:id', async (req, res) => {
  await Subject.findByIdAndDelete(req.params.id);
  res.json({ message: 'Subject deleted' });
});

// ================= NOTES =================
router.get('/notes', async (req, res) => {
  const notes = await Note.find().populate('subject', 'name');
  res.json(notes);
});

router.post('/notes', upload.single('pdf'), async (req, res) => {
  try {
    const { title, subject, isPublic } = req.body;
    const note = new Note({
      title,
      subject,
      pdf_url: req.file ? `/uploads/${req.file.filename}` : undefined,
      isPublic: isPublic === 'true'
    });
    await note.save();
    res.status(201).json(note);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

router.put('/notes/:id', async (req, res) => {
  try {
    const note = await Note.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json(note);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

router.delete('/notes/:id', async (req, res) => {
  await Note.findByIdAndDelete(req.params.id);
  res.json({ message: 'Note deleted' });
});

// ================= QUIZZES =================
router.get('/quizzes', async (req, res) => {
  const quizzes = await Quiz.find().populate('subject', 'name');
  res.json(quizzes);
});

router.post('/quizzes', async (req, res) => {
  try {
    const { title, subject, timeLimit, isPublic } = req.body;
    const quiz = new Quiz({ title, subject, timeLimit, isPublic });
    await quiz.save();
    res.status(201).json(quiz);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

router.put('/quizzes/:id', async (req, res) => {
  try {
    const quiz = await Quiz.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json(quiz);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

router.delete('/quizzes/:id', async (req, res) => {
  await Question.deleteMany({ quiz: req.params.id });
  await Quiz.findByIdAndDelete(req.params.id);
  res.json({ message: 'Quiz and questions deleted' });
});

// ================= QUESTIONS =================
router.post('/quizzes/:quizId/questions', async (req, res) => {
  try {
    const quiz = await Quiz.findById(req.params.quizId);
    if (!quiz) return res.status(404).json({ message: 'Quiz not found' });
    const question = new Question({ ...req.body, quiz: quiz._id });
    await question.save();
    res.status(201).json(question);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

router.put('/questions/:id', async (req, res) => {
  try {
    const question = await Question.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json(question);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

router.delete('/questions/:id', async (req, res) => {
  await Question.findByIdAndDelete(req.params.id);
  res.json({ message: 'Question deleted' });
});

router.get('/quizzes/:quizId/questions', async (req, res) => {
  try {
    const questions = await Question.find({ quiz: req.params.quizId });
    res.json(questions);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ================= ATTEMPTS =================
router.get('/attempts', async (req, res) => {
  const { quiz } = req.query;
  const filter = {};
  if (quiz) filter.quiz = quiz;
  const attempts = await Attempt.find(filter)
    .populate('student', 'name email')
    .populate('quiz', 'title');
  res.json(attempts);
});

module.exports = router;
