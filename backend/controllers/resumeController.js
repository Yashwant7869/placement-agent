const User = require('../models/User');
const multer = require('multer');
const path = require('path');
const geminiAI = require('../services/geminiAI');

// Configure multer for file upload
const path = require('path');
const fs = require('fs');

// Ensure upload directory exists
const uploadDir = path.join(__dirname, '../uploads/resumes');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: function(req, file, cb) {
    cb(null, uploadDir);
  },
  filename: function(req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, `resume-${req.user.id}-${uniqueSuffix}${path.extname(file.originalname)}`);
  }
});

const fileFilter = (req, file, cb) => {
  const allowedTypes = ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Invalid file type. Only PDF and DOC/DOCX are allowed.'), false);
  }
};

exports.upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 } // 5MB limit
});

// @desc    Upload resume
// @route   POST /api/resume/upload
exports.uploadResume = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        error: 'Please upload a file'
      });
    }

    const user = await User.findById(req.user.id);

    const resumeVersion = {
      name: req.body.name || `Resume ${user.resumeVersions.length + 1}`,
      fileUrl: `/uploads/resumes/${req.file.filename}`,
      fileType: req.file.mimetype === 'application/pdf' ? 'pdf' : 'docx',
      targetRole: req.body.targetRole,
      isActive: req.body.isActive === 'true' || user.resumeVersions.length === 0
    };

    // If this is set as active, deactivate others
    if (resumeVersion.isActive) {
      user.resumeVersions.forEach(rv => rv.isActive = false);
    }

    user.resumeVersions.push(resumeVersion);
    user.calculateProfileCompleteness();
    await user.save();

    // Award points
    user.gamification.points += 20;
    await user.save();

    res.status(200).json({
      success: true,
      data: resumeVersion,
      message: 'Resume uploaded successfully'
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get all resume versions
// @route   GET /api/resume
exports.getResumes = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);

    res.status(200).json({
      success: true,
      data: user.resumeVersions
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Set active resume
// @route   PUT /api/resume/:resumeId/activate
exports.setActiveResume = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);

    user.resumeVersions.forEach(rv => {
      rv.isActive = rv._id.toString() === req.params.resumeId;
    });

    await user.save();

    res.status(200).json({
      success: true,
      data: user.resumeVersions
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Delete resume
// @route   DELETE /api/resume/:resumeId
exports.deleteResume = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);

    user.resumeVersions = user.resumeVersions.filter(
      rv => rv._id.toString() !== req.params.resumeId
    );

    await user.save();

    res.status(200).json({
      success: true,
      data: user.resumeVersions
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Analyze resume with Gemini AI (ATS Score)
// @route   POST /api/resume/analyze/:resumeId
exports.analyzeResume = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    const resume = user.resumeVersions.id(req.params.resumeId);

    if (!resume) {
      return res.status(404).json({
        success: false,
        error: 'Resume not found'
      });
    }

    // Use Gemini AI for analysis
    const analysis = await geminiAI.analyzeResume(
      req.body.resumeText || '', // In production, extract from uploaded file
      {
        name: user.name,
        college: user.college,
        branch: user.branch,
        cgpa: user.cgpa,
        skills: user.skills,
        targetRole: resume.targetRole
      }
    );

    // Update resume ATS score
    resume.atsScore = analysis.atsScore;
    await user.save();

    res.status(200).json({
      success: true,
      data: analysis,
      aiPowered: geminiAI.isAvailable()
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get resume improvement suggestions using Gemini AI
// @route   POST /api/resume/improve
exports.improveResume = async (req, res, next) => {
  try {
    const { targetRole, targetCompany } = req.body;
    const user = await User.findById(req.user.id);

    // Use Gemini AI for improvements
    const suggestions = await geminiAI.getResumeImprovements(
      {
        name: user.name,
        college: user.college,
        branch: user.branch,
        cgpa: user.cgpa,
        skills: user.skills,
        experience: req.body.experience
      },
      targetRole,
      targetCompany
    );

    res.status(200).json({
      success: true,
      data: suggestions,
      aiPowered: geminiAI.isAvailable()
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Auto-select best resume for a job
// @route   POST /api/resume/auto-select/:jobId
exports.autoSelectResume = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    const Job = require('../models/Job');
    const job = await Job.findById(req.params.jobId);

    if (!job) {
      return res.status(404).json({
        success: false,
        error: 'Job not found'
      });
    }

    if (user.resumeVersions.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'No resumes found. Please upload a resume first.'
      });
    }

    // Simple matching based on target role
    let bestResume = user.resumeVersions[0];
    let bestScore = 0;

    user.resumeVersions.forEach(resume => {
      let score = 0;
      
      if (resume.targetRole && job.title.toLowerCase().includes(resume.targetRole.toLowerCase())) {
        score += 50;
      }
      
      if (resume.targetRole && job.category) {
        const roleCategoryMap = {
          'sde': ['software', 'developer', 'engineer', 'sde'],
          'data-science': ['data', 'analytics', 'machine learning'],
          'web-dev': ['web', 'frontend', 'fullstack', 'full-stack'],
          'ml-ai': ['ml', 'ai', 'machine learning', 'artificial intelligence']
        };
        
        const keywords = roleCategoryMap[job.category] || [];
        if (keywords.some(k => resume.targetRole.toLowerCase().includes(k))) {
          score += 30;
        }
      }

      if (resume.atsScore) {
        score += (resume.atsScore / 100) * 20;
      }

      if (score > bestScore) {
        bestScore = score;
        bestResume = resume;
      }
    });

    res.status(200).json({
      success: true,
      data: {
        resume: bestResume,
        matchScore: bestScore,
        reason: `Best match for ${job.title} at ${job.company}`
      }
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Generate cover letter using Gemini AI
// @route   POST /api/resume/cover-letter/:jobId
exports.generateCoverLetter = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    const Job = require('../models/Job');
    const job = await Job.findById(req.params.jobId);

    if (!job) {
      return res.status(404).json({
        success: false,
        error: 'Job not found'
      });
    }

    const coverLetter = await geminiAI.generateCoverLetter(
      {
        name: user.name,
        college: user.college,
        branch: user.branch,
        skills: user.skills
      },
      {
        title: job.title,
        company: job.company,
        description: job.description
      }
    );

    res.status(200).json({
      success: true,
      data: coverLetter,
      aiPowered: geminiAI.isAvailable()
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get LinkedIn optimization suggestions
// @route   GET /api/resume/linkedin-optimize
exports.optimizeLinkedIn = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);

    const suggestions = await geminiAI.optimizeLinkedIn({
      name: user.name,
      college: user.college,
      branch: user.branch,
      skills: user.skills,
      experience: req.query.experience
    });

    res.status(200).json({
      success: true,
      data: suggestions,
      aiPowered: geminiAI.isAvailable()
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get portfolio review
// @route   POST /api/resume/portfolio-review
exports.reviewPortfolio = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    const { portfolioUrl } = req.body;

    const review = await geminiAI.reviewPortfolio(portfolioUrl, {
      name: user.name,
      skills: user.skills
    });

    res.status(200).json({
      success: true,
      data: review,
      aiPowered: geminiAI.isAvailable()
    });
  } catch (err) {
    next(err);
  }
};
