const mongoose = require('mongoose');

const quizSchema = new mongoose.Schema({
  title: { type: String, required: true },
  subject: { type: mongoose.Schema.Types.ObjectId, ref: 'Subject', required: true },
  timeLimit: { type: Number, default: 10 },
  isPublic: { type: Boolean, default: false }
});

module.exports = mongoose.model('Quiz', quizSchema);
