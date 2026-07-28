const mongoose = require('mongoose');

const emailSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  type: {
    type: String,
    enum: ['application', 'follow-up', 'thank-you', 'inquiry', 'custom'],
    required: true
  },
  to: {
    type: String,
    required: true
  },
  from: {
    type: String,
    required: true
  },
  subject: {
    type: String,
    required: true
  },
  body: {
    type: String,
    required: true
  },
  htmlBody: String,
  status: {
    type: String,
    enum: ['draft', 'scheduled', 'sent', 'failed', 'archived'],
    default: 'draft'
  },
  scheduledAt: Date,
  sentAt: Date,
  job: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Job'
  },
  company: String,
  recruiterName: String,
  recruiterEmail: String,
  templateUsed: String,
  aiGenerated: {
    type: Boolean,
    default: false
  },
  aiPrompt: String,
  followUpOf: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Email'
  },
  followUpReminder: Date,
  tracking: {
    opened: { type: Boolean, default: false },
    openedAt: Date,
    clicked: { type: Boolean, default: false },
    replied: { type: Boolean, default: false },
    repliedAt: Date
  },
  attachments: [{
    name: { type: String },
    url: { type: String },
    type: { type: String },
    size: { type: Number }
  }],
  tags: [String],
  notes: String
}, {
  timestamps: true
});

// Indexes
emailSchema.index({ user: 1, status: 1, createdAt: -1 });
emailSchema.index({ user: 1, type: 1 });
emailSchema.index({ scheduledAt: 1, status: 1 });

module.exports = mongoose.model('Email', emailSchema);
