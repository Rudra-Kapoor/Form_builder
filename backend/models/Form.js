const mongoose = require('mongoose');

const fieldSchema = new mongoose.Schema({
  id: { type: String, required: true },
  type: { 
    type: String, 
    required: true,
    enum: ['text', 'textarea', 'number', 'email', 'date', 'select', 'radio', 'checkbox', 'rating', 'scale']
  },
  label: { type: String, required: true },
  placeholder: String,
  required: { type: Boolean, default: false },
  options: [String],
  min: Number,
  max: Number,
  step: Number,
  rows: Number,
  config: mongoose.Schema.Types.Mixed
}, { _id: false });

const formSchema = new mongoose.Schema({
  title: { type: String, required: true },
  description: String,
  purpose: String, // For AI suggestions
  fields: [fieldSchema],
  createdBy: String,
  shareableLink: { type: String, unique: true },
  settings: {
    allowMultipleResponses: { type: Boolean, default: true },
    themeColor: { type: String, default: '#3b82f6' },
    showProgressBar: { type: Boolean, default: true }
  },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

formSchema.pre('save', function(next) {
  if (!this.shareableLink) {
    this.shareableLink = `form-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }
  this.updatedAt = Date.now();
  next();
});

module.exports = mongoose.model('Form', formSchema);