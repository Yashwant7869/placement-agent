const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  type: {
    type: String,
    enum: [
      'new-job',
      'deadline-reminder',
      'application-update',
      'interview-reminder',
      'hr-reply',
      'community-mention',
      'system',
      'achievement',
      'streak',
      'oa-schedule'
    ],
    required: true
  },
  title: {
    type: String,
    required: true
  },
  message: {
    type: String,
    required: true
  },
  data: {
    jobId: { type: mongoose.Schema.Types.ObjectId, ref: 'Job' },
    postId: { type: mongoose.Schema.Types.ObjectId, ref: 'CommunityPost' },
    link: String,
    actionRequired: Boolean
  },
  isRead: {
    type: Boolean,
    default: false,
    index: true
  },
  readAt: Date,
  priority: {
    type: String,
    enum: ['low', 'medium', 'high', 'urgent'],
    default: 'medium'
  },
  channel: {
    type: String,
    enum: ['in-app', 'email', 'push', 'all'],
    default: 'in-app'
  },
  sentAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

// Index for efficient querying
notificationSchema.index({ user: 1, isRead: 1, createdAt: -1 });
notificationSchema.index({ user: 1, type: 1 });

module.exports = mongoose.model('Notification', notificationSchema);
