const express = require('express');
const Note = require('../models/Note');
const Quiz = require('../models/Quiz');
const Subject = require('../models/Subject');
const router = express.Router();

// Get all subjects (public)
router.get('/subjects', async (req, res) => {
  const subjects = await Subject.find();
  res.json(subjects);
});

// Public notes (filtered isPublic:true)
router.get('/notes', async (req, res) => {
  const { subject } = req.query;
  const filter = { isPublic: true };
  if (subject) filter.subject = subject;
  const notes = await Note.find(filter).populate('subject', 'name');
  res.json(notes);
});

// Public quizzes (filtered isPublic:true)
router.get('/quizzes', async (req, res) => {
  const { subject } = req.query;
  const filter = { isPublic: true };
  if (subject) filter.subject = subject;
  const quizzes = await Quiz.find(filter).populate('subject', 'name');
  res.json(quizzes);
});

module.exports = router;
