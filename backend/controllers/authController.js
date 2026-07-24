const User = require('../models/User');
const Job = require('../models/Job');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');

// @desc    Register user
// @route   POST /api/auth/register
exports.register = async (req, res, next) => {
  try {
    const { name, email, password, college, branch, graduationYear } = req.body;

    // Check if user exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({
        success: false,
        error: 'Email already registered'
      });
    }

    // Create user
    const user = await User.create({
      name,
      email,
      password,
      college,
      branch,
      graduationYear
    });

    // Calculate initial profile completeness
    user.calculateProfileCompleteness();
    await user.save();

    // Generate token
    const token = user.getSignedJwtToken();

    res.status(201).json({
      success: true,
      data: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        college: user.college,
        branch: user.branch,
        profileCompleteness: user.profileCompleteness
      },
      token
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Login user
// @route   POST /api/auth/login
exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    // Validate email & password
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        error: 'Please provide email and password'
      });
    }

    // Check for user
    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      return res.status(401).json({
        success: false,
        error: 'Invalid credentials'
      });
    }

    // Check password
    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        error: 'Invalid credentials'
      });
    }

    // Update streak
    const now = new Date();
    const lastActive = user.gamification.lastActive;
    if (lastActive) {
      const diffDays = Math.floor((now - lastActive) / (1000 * 60 * 60 * 24));
      if (diffDays === 1) {
        user.gamification.streak += 1;
      } else if (diffDays > 1) {
        user.gamification.streak = 1;
      }
    } else {
      user.gamification.streak = 1;
    }
    user.gamification.lastActive = now;
    await user.save();

    // Generate token
    const token = user.getSignedJwtToken();

    res.status(200).json({
      success: true,
      data: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        college: user.college,
        branch: user.branch,
        avatar: user.avatar,
        profileCompleteness: user.profileCompleteness,
        gamification: user.gamification,
        preferences: user.preferences
      },
      token
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get current logged in user
// @route   GET /api/auth/me
exports.getMe = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id)
      .populate('applications.job', 'title company type location')
      .populate('savedJobs', 'title company type location applicationDeadline');

    // Recalculate profile completeness
    user.calculateProfileCompleteness();
    await user.save();

    res.status(200).json({
      success: true,
      data: user
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Update user profile
// @route   PUT /api/auth/profile
exports.updateProfile = async (req, res, next) => {
  try {
    const fieldsToUpdate = {
      name: req.body.name,
      college: req.body.college,
      branch: req.body.branch,
      graduationYear: req.body.graduationYear,
      cgpa: req.body.cgpa,
      skills: req.body.skills,
      links: req.body.links,
      preferences: req.body.preferences,
      avatar: req.body.avatar
    };

    // Remove undefined fields
    Object.keys(fieldsToUpdate).forEach(key => 
      fieldsToUpdate[key] === undefined && delete fieldsToUpdate[key]
    );

    const user = await User.findByIdAndUpdate(
      req.user.id,
      fieldsToUpdate,
      { new: true, runValidators: true }
    );

    // Recalculate profile completeness
    user.calculateProfileCompleteness();
    await user.save();

    res.status(200).json({
      success: true,
      data: user
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Update password
// @route   PUT /api/auth/password
exports.updatePassword = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id).select('+password');

    // Check current password
    if (!(await user.matchPassword(req.body.currentPassword))) {
      return res.status(401).json({
        success: false,
        error: 'Current password is incorrect'
      });
    }

    user.password = req.body.newPassword;
    await user.save();

    const token = user.getSignedJwtToken();

    res.status(200).json({
      success: true,
      token,
      message: 'Password updated successfully'
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Save/Unsave job
// @route   POST /api/auth/save-job/:jobId
exports.toggleSaveJob = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    const jobId = req.params.jobId;

    const savedIndex = user.savedJobs.indexOf(jobId);
    if (savedIndex > -1) {
      user.savedJobs.splice(savedIndex, 1);
    } else {
      user.savedJobs.push(jobId);
    }

    await user.save();

    res.status(200).json({
      success: true,
      data: user.savedJobs,
      message: savedIndex > -1 ? 'Job unsaved' : 'Job saved'
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Add application
// @route   POST /api/auth/apply/:jobId
exports.addApplication = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    const jobId = req.params.jobId;

    // Check if already applied
    const alreadyApplied = user.applications.find(
      app => app.job.toString() === jobId
    );

    if (alreadyApplied) {
      return res.status(400).json({
        success: false,
        error: 'Already applied to this job'
      });
    }

    user.applications.push({
      job: jobId,
      status: 'applied',
      notes: req.body.notes,
      resumeVersion: req.body.resumeVersion
    });

    // Add points for applying
    user.gamification.points += 10;
    await user.save();

    // Increment job application stats
    await Job.findByIdAndUpdate(jobId, { $inc: { 'stats.applications': 1 } });

    res.status(200).json({
      success: true,
      data: user.applications
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Update application status
// @route   PUT /api/auth/application/:jobId
exports.updateApplication = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    const jobId = req.params.jobId;

    const application = user.applications.find(
      app => app.job.toString() === jobId
    );

    if (!application) {
      return res.status(404).json({
        success: false,
        error: 'Application not found'
      });
    }

    // Update fields
    if (req.body.status) application.status = req.body.status;
    if (req.body.notes) application.notes = req.body.notes;
    if (req.body.nextStep) application.nextStep = req.body.nextStep;
    if (req.body.nextStepDate) application.nextStepDate = req.body.nextStepDate;

    // Add points for status updates
    user.gamification.points += 5;

    // Check for achievements
    if (req.body.status === 'offer') {
      user.gamification.points += 100;
      user.gamification.badges.push({
        name: 'Offer Received!',
        description: 'Received a job offer',
        icon: '🎉'
      });
    }

    await user.save();

    res.status(200).json({
      success: true,
      data: application
    });
  } catch (err) {
    next(err);
  }
};
