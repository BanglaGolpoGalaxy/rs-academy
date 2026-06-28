const express = require('express');
const authenticate = require('../middleware/auth');
const roleCheck = require('../middleware/role');
const Note = require('../models/Note');
const Quiz = require('../models/Quiz');
const Question = require('../models/Question');
const Attempt = require('../models/Attempt');
const Subject = require('../models/Subject');
const router = express.Router();

router.use(authenticate, roleCheck('student'));

// All subjects
router.get('/subjects', async (req, res) => {
  const subjects = await Subject.find();
  res.json(subjects);
});

// All notes (no public filter)
router.get('/notes', async (req, res) => {
  const { subject } = req.query;
  const filter = {};
  if (subject) filter.subject = subject;
  const notes = await Note.find(filter).populate('subject', 'name');
  res.json(notes);
});

// All quizzes
router.get('/quizzes', async (req, res) => {
  const { subject } = req.query;
  const filter = {};
  if (subject) filter.subject = subject;
  const quizzes = await Quiz.find(filter).populate('subject', 'name');
  res.json(quizzes);
});

// Get quiz questions (without correct_option)
router.get('/quiz/:quizId/questions', async (req, res) => {
  try {
    const quiz = await Quiz.findById(req.params.quizId);
    if (!quiz) return res.status(404).json({ message: 'Quiz not found' });
    const questions = await Question.find({ quiz: quiz._id }).select('-correct_option');
    res.json({ quiz, questions });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Submit quiz answers
router.post('/quiz/:quizId/submit', async (req, res) => {
  try {
    const quizId = req.params.quizId;
    const { answers } = req.body;

    const questions = await Question.find({ quiz: quizId });
    if (questions.length === 0) return res.status(404).json({ message: 'No questions' });

    let score = 0;
    const total = questions.length;

    answers.forEach(ans => {
      const question = questions.find(q => q._id.toString() === ans.questionId);
      if (question && question.correct_option === ans.selectedOption) {
        score++;
      }
    });

    const attempt = new Attempt({
      student: req.user._id,
      quiz: quizId,
      score,
      total
    });
    await attempt.save();

    res.json({ score, total, message: 'Quiz submitted successfully' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Get my attempts
router.get('/attempts', async (req, res) => {
  const attempts = await Attempt.find({ student: req.user._id })
    .populate('quiz', 'title subject')
    .sort({ attemptedAt: -1 });
  res.json(attempts);
});

module.exports = router;
