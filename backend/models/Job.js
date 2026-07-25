const mongoose = require('mongoose');

const jobSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Job title is required'],
    trim: true,
    index: true
  },
  company: {
    type: String,
    required: [true, 'Company name is required'],
    trim: true,
    index: true
  },
  companyLogo: String,
  companyWebsite: String,
  description: {
    type: String,
    required: [true, 'Job description is required']
  },
  shortDescription: {
    type: String,
    maxlength: 300
  },
  type: {
    type: String,
    enum: ['full-time', 'internship', 'contract', 'remote', 'government', 'hackathon', 'referral'],
    required: true,
    index: true
  },
  category: {
    type: String,
    enum: ['sde', 'data-science', 'ml-ai', 'web-dev', 'mobile-dev', 'devops', 'cybersecurity', 'iot', 'cloud', 'other'],
    default: 'other'
  },
  location: {
    type: String,
    trim: true
  },
  isRemote: {
    type: Boolean,
    default: false
  },
  salary: {
    min: Number,
    max: Number,
    currency: { type: String, default: 'INR' },
    period: { type: String, enum: ['yearly', 'monthly', 'stipend'], default: 'yearly' },
    // Exact compensation text published by the source, retained for auditing.
    raw: String
  },
  eligibility: {
    branches: [{
      type: String,
      enum: ['CSE', 'IT', 'ECE', 'EEE', 'ME', 'CE', 'All', 'Other']
    }],
    graduationYears: [Number],
    // No default: zero and "not disclosed" have different meanings.
    minCGPA: Number,
    maxBacklogs: Number,
    batch: [String],
    // Tracks fields actually found in the posting (also disambiguates legacy
    // zero defaults from an explicit "no active backlogs" requirement).
    disclosedFields: [{
      type: String,
      enum: ['branches', 'graduationYears', 'minCGPA', 'maxBacklogs', 'batch']
    }]
  },
  skills: [{
    name: String,
    required: { type: Boolean, default: false },
    proficiency: { type: String, enum: ['beginner', 'intermediate', 'advanced'] }
  }],
  applicationLink: {
    type: String,
    required: true
  },
  // Primary email used by existing email automation flows.
  applicationEmail: String,
  // All public emails discovered for the company/job. This can include HR,
  // recruiters, founders/CEO, CTO, hiring managers, general contact, etc.
  contactEmails: [{
    email: {
      type: String,
      lowercase: true,
      trim: true
    },
    name: String,
    role: String,
    department: String,
    sourceUrl: String,
    sourceType: {
      type: String,
      enum: ['job-post', 'company-site', 'manual', 'import', 'existing', 'applicationEmail'],
      default: 'company-site'
    },
    confidence: {
      type: String,
      enum: ['high', 'medium', 'low'],
      default: 'medium'
    },
    discoveredBy: String,
    discoveredAt: {
      type: Date,
      default: Date.now
    }
  }],
  contactDiscovery: {
    lastRun: Date,
    status: {
      type: String,
      enum: ['found', 'not_found', 'error', 'skipped'],
      default: 'skipped'
    },
    domain: String,
    sourcesScanned: [String],
    emailsFound: { type: Number, default: 0 },
    error: String
  },
  applicationDeadline: {
    type: Date,
    index: true
  },
  process: {
    steps: [{
      name: String,
      description: String,
      date: Date
    }],
    oaPattern: {
      sections: [String],
      duration: String,
      difficulty: String,
      platform: String
    }
  },
  interview: {
    questions: [{
      question: String,
      type: { type: String, enum: ['technical', 'hr', 'behavioral', 'coding'] },
      difficulty: { type: String, enum: ['easy', 'medium', 'hard'] },
      answer: String
    }],
    experiences: [{
      user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
      content: String,
      rating: Number,
      date: { type: Date, default: Date.now }
    }],
    tips: [String]
  },
  source: {
    platform: String,
    url: String,
    scrapedAt: { type: Date, default: Date.now }
  },
  stats: {
    views: { type: Number, default: 0 },
    applications: { type: Number, default: 0 },
    saves: { type: Number, default: 0 }
  },
  isActive: {
    type: Boolean,
    default: true,
    index: true
  },
  isVerified: {
    type: Boolean,
    default: false
  },
  tags: [String],
  postedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes for efficient querying
jobSchema.index({ title: 'text', company: 'text', description: 'text', tags: 'text' });
jobSchema.index({ 'eligibility.graduationYears': 1 });
jobSchema.index({ 'eligibility.branches': 1 });
jobSchema.index({ 'contactEmails.email': 1 });
// jobSchema.index({ applicationDeadline: 1 });
jobSchema.index({ createdAt: -1 });

// Virtual for days until deadline
jobSchema.virtual('daysUntilDeadline').get(function() {
  if (!this.applicationDeadline) return null;
  const now = new Date();
  const deadline = new Date(this.applicationDeadline);
  const diffTime = deadline - now;
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  return diffDays > 0 ? diffDays : 0;
});

// Virtual for deadline status
jobSchema.virtual('deadlineStatus').get(function() {
  const days = this.daysUntilDeadline;
  if (days === null) return 'no-deadline';
  if (days === 0) return 'today';
  if (days <= 3) return 'urgent';
  if (days <= 7) return 'soon';
  return 'normal';
});

// Static method to find matching jobs for a user
jobSchema.statics.findMatchingJobs = async function(user, filters = {}) {
  const query = {
    isActive: true,
    $or: [
      { applicationDeadline: { $gte: new Date() } },
      { applicationDeadline: null }
    ]
  };

  // Filter by graduation year
  if (user.graduationYear) {
    query['$or'] = [
      { 'eligibility.graduationYears': { $in: [user.graduationYear] } },
      { 'eligibility.graduationYears': { $size: 0 } }
    ];
  }

  // Filter by branch
  if (user.branch) {
    query['$or'] = [
      ...((query['$or'] || []).map(condition => condition)),
      { 'eligibility.branches': { $in: [user.branch, 'All'] } },
      { 'eligibility.branches': { $size: 0 } }
    ];
  }

  // Filter by CGPA
  if (user.cgpa) {
    query['eligibility.minCGPA'] = { $lte: user.cgpa };
  }

  // Apply additional filters
  if (filters.type) query.type = filters.type;
  if (filters.category) query.category = filters.category;
  if (filters.isRemote !== undefined) query.isRemote = filters.isRemote;
  if (filters.location) query.location = new RegExp(filters.location, 'i');

  return this.find(query).sort({ createdAt: -1 });
};

// Method to calculate match score for a user
jobSchema.methods.calculateMatchScore = function(user) {
  let score = 0;
  let maxScore = 0;

  // Skills match (40% weight)
  const jobSkills = this.skills.map(s => s.name.toLowerCase());
  const userSkills = (user.skills || []).map(s => s.toLowerCase());
  const matchedSkills = jobSkills.filter(s => userSkills.includes(s));
  const skillScore = jobSkills.length > 0 ? (matchedSkills.length / jobSkills.length) * 40 : 20;
  score += skillScore;
  maxScore += 40;

  // CGPA match (20% weight)
  if (this.eligibility.minCGPA && user.cgpa) {
    if (user.cgpa >= this.eligibility.minCGPA) score += 20;
    maxScore += 20;
  }

  // Branch match (15% weight)
  if (this.eligibility.branches?.length > 0) {
    if (this.eligibility.branches.includes(user.branch) || this.eligibility.branches.includes('All')) {
      score += 15;
    }
    maxScore += 15;
  }

  // Graduation year match (15% weight)
  if (this.eligibility.graduationYears?.length > 0) {
    if (this.eligibility.graduationYears.includes(user.graduationYear)) {
      score += 15;
    }
    maxScore += 15;
  }

  // Preference match (10% weight)
  if (user.preferences?.jobTypes?.includes(this.type)) {
    score += 10;
  }
  maxScore += 10;

  return maxScore > 0 ? Math.round((score / maxScore) * 100) : 50;
};

module.exports = mongoose.model('Job', jobSchema);
