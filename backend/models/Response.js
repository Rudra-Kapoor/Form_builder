const mongoose = require('mongoose');

const answerSchema = new mongoose.Schema({
  fieldId: { type: String, required: true },
  fieldType: String,
  value: mongoose.Schema.Types.Mixed,
  label: String
}, { _id: false });

const responseSchema = new mongoose.Schema({
  formId: { type: mongoose.Schema.Types.ObjectId, ref: 'Form', required: true },
  answers: [answerSchema],
  submittedAt: { type: Date, default: Date.now },
  metadata: {
    userAgent: String,
    ipAddress: String,
    duration: Number // Time taken to complete in seconds
  }
});

module.exports = mongoose.model('Response', responseSchema);