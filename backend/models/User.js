const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Name is required'],
    trim: true,
    maxlength: [100, 'Name cannot exceed 100 characters']
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/, 'Please enter a valid email']
  },
  password: {
    type: String,
    required: [true, 'Password is required'],
    minlength: [8, 'Password must be at least 8 characters'],
    select: false
  },
  avatar: {
    type: String,
    default: ''
  },
  role: {
    type: String,
    enum: ['student', 'admin', 'recruiter'],
    default: 'student'
  },
  college: {
    type: String,
    trim: true
  },
  branch: {
    type: String,
    enum: ['CSE', 'IT', 'ECE', 'EEE', 'ME', 'CE', 'Other'],
    default: 'CSE'
  },
  graduationYear: {
    type: Number
  },
  cgpa: {
    type: Number,
    min: 0,
    max: 10
  },
  skills: [{
    type: String,
    trim: true
  }],
  links: {
    linkedin: String,
    github: String,
    leetcode: String,
    portfolio: String,
    codechef: String,
    codeforces: String
  },
  profileCompleteness: {
    type: Number,
    default: 0,
    min: 0,
    max: 100
  },
  preferences: {
    jobTypes: {
      type: [String],
      enum: ['full-time', 'internship', 'contract', 'remote', 'government'],
      default: ['full-time', 'internship']
    },
    preferredLocations: [String],
    expectedSalary: {
      min: Number,
      max: Number
    },
    notificationEmail: {
      type: Boolean,
      default: true
    },
    notificationPush: {
      type: Boolean,
      default: true
    },
    dailyJobLimit: {
      type: Number,
      default: 20
    }
  },
  gamification: {
    points: { type: Number, default: 0 },
    level: { type: Number, default: 1 },
    streak: { type: Number, default: 0 },
    lastActive: { type: Date },
    badges: [{
      name: String,
      description: String,
      earnedAt: { type: Date, default: Date.now },
      icon: String
    }],
    challenges: [{
      title: String,
      description: String,
      completed: Boolean,
      points: Number,
      deadline: Date
    }]
  },
  applications: [{
    job: { type: mongoose.Schema.Types.ObjectId, ref: 'Job' },
    status: {
      type: String,
      enum: ['applied', 'oa', 'interview', 'hr-round', 'offer', 'rejected', 'withdrawn'],
      default: 'applied'
    },
    appliedAt: { type: Date, default: Date.now },
    notes: String,
    resumeVersion: String,
    nextStep: String,
    nextStepDate: Date
  }],
  savedJobs: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Job'
  }],
  resumeVersions: [{
    name: { type: String, required: true },
    fileUrl: String,
    fileType: { type: String, default: 'pdf' },
    targetRole: String,
    atsScore: Number,
    uploadedAt: { type: Date, default: Date.now },
    isActive: { type: Boolean, default: false }
  }],
  emailConfig: {
    provider: { type: String, enum: ['gmail', 'outlook', 'other'] },
    isConnected: { type: Boolean, default: false },
    accessToken: String,
    refreshToken: String,
    lastSynced: Date
  },
  isVerified: {
    type: Boolean,
    default: false
  },
  verificationToken: String,
  resetPasswordToken: String,
  resetPasswordExpire: Date
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Encrypt password using bcrypt
userSchema.pre('save', async function(next) {
  if (!this.isModified('password')) {
    next();
  }
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

// Sign JWT and return
userSchema.methods.getSignedJwtToken = function() {
  return jwt.sign({ id: this._id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE
  });
};

// Match user entered password to hashed password in database
userSchema.methods.matchPassword = async function(enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

// Calculate profile completeness
userSchema.methods.calculateProfileCompleteness = function() {
  let score = 0;
  const fields = [
    { field: 'name', weight: 10 },
    { field: 'email', weight: 10 },
    { field: 'college', weight: 10 },
    { field: 'branch', weight: 5 },
    { field: 'graduationYear', weight: 5 },
    { field: 'cgpa', weight: 10 },
    { field: 'skills', weight: 15, isArray: true },
    { field: 'resumeVersions', weight: 20, isArray: true },
    { field: 'links.github', weight: 5 },
    { field: 'links.linkedin', weight: 5 },
    { field: 'links.leetcode', weight: 5 }
  ];

  fields.forEach(({ field, weight, isArray }) => {
    const value = field.split('.').reduce((obj, key) => obj?.[key], this);
    if (isArray && Array.isArray(value) && value.length > 0) score += weight;
    else if (!isArray && value) score += weight;
  });

  this.profileCompleteness = Math.min(score, 100);
  return this.profileCompleteness;
};

// Virtual for application count
userSchema.virtual('applicationCount').get(function() {
  return this.applications?.length || 0;
});

module.exports = mongoose.model('User', userSchema);
