const Job = require('../models/Job');
const User = require('../models/User');

// @desc    Get all jobs with filters
// @route   GET /api/jobs
exports.getJobs = async (req, res, next) => {
  try {
    const {
      page = 1,
      limit = 20,
      type,
      category,
      isRemote,
      location,
      company,
      minSalary,
      maxSalary,
      graduationYear,
      branch,
      cgpa,
      search,
      source,
      sortBy = 'createdAt',
      sortOrder = 'desc',
      deadlineSoon
    } = req.query;

    const query = { isActive: true };

    // Apply filters
    if (type) query.type = type;
    if (category) query.category = category;
    if (isRemote === 'true') query.isRemote = true;
    if (location) query.location = new RegExp(location, 'i');
    if (company) query.company = new RegExp(company, 'i');

    // A source is the portal that supplied the listing (for example, Indeed,
    // Internshala, Google Jobs, or a company careers page). Keeping this
    // server-side lets the client show a real cross-portal feed rather than
    // making LinkedIn appear to be the only available source.
    if (source && source !== 'all') {
      query['source.platform'] = source;
    }

    // Salary filter
    if (minSalary || maxSalary) {
      query['salary.min'] = {};
      if (minSalary) query['salary.min'].$gte = parseInt(minSalary);
      if (maxSalary) query['salary.max'] = { $lte: parseInt(maxSalary) };
    }

    // Eligibility filters
    if (graduationYear) {
      query['eligibility.graduationYears'] = { $in: [parseInt(graduationYear)] };
    }
    if (branch) {
      query['eligibility.branches'] = { $in: [branch, 'All'] };
    }
    if (cgpa) {
      query['eligibility.minCGPA'] = { $lte: parseFloat(cgpa) };
    }

    // Text search
    if (search) {
      query.$text = { $search: search };
    }

    // Deadline filter
    if (deadlineSoon === 'true') {
      const nextWeek = new Date();
      nextWeek.setDate(nextWeek.getDate() + 7);
      query.applicationDeadline = { 
        $gte: new Date(),
        $lte: nextWeek 
      };
    }

    // Only show non-expired jobs
    query.$or = [
      { applicationDeadline: { $gte: new Date() } },
      { applicationDeadline: null }
    ];

    const sortOptions = {};
    sortOptions[sortBy] = sortOrder === 'desc' ? -1 : 1;

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const [jobs, total] = await Promise.all([
      Job.find(query)
        .sort(sortOptions)
        .skip(skip)
        .limit(parseInt(limit))
        .select('-interview.experiences -interview.questions'),
      Job.countDocuments(query)
    ]);

    // Calculate match score if user is authenticated
    let jobsWithScore = jobs;
    if (req.user) {
      const user = await User.findById(req.user.id);
      jobsWithScore = jobs.map(job => {
        const jobObj = job.toObject();
        jobObj.matchScore = job.calculateMatchScore(user);
        jobObj.isSaved = user.savedJobs.includes(job._id);
        jobObj.isApplied = user.applications.some(
          app => app.job.toString() === job._id.toString()
        );
        return jobObj;
      });

      // Sort by match score if requested
      if (sortBy === 'matchScore') {
        jobsWithScore.sort((a, b) => b.matchScore - a.matchScore);
      }
    }

    res.status(200).json({
      success: true,
      data: jobsWithScore,
      pagination: {
        total,
        page: parseInt(page),
        pages: Math.ceil(total / parseInt(limit)),
        limit: parseInt(limit)
      }
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get single job
// @route   GET /api/jobs/:id
exports.getJob = async (req, res, next) => {
  try {
    const job = await Job.findById(req.params.id);

    if (!job) {
      return res.status(404).json({
        success: false,
        error: 'Job not found'
      });
    }

    // Increment views
    job.stats.views += 1;
    await job.save();

    // Calculate match score if user is authenticated
    let jobData = job.toObject();
    if (req.user) {
      const user = await User.findById(req.user.id);
      jobData.matchScore = job.calculateMatchScore(user);
      jobData.isSaved = user.savedJobs.includes(job._id);
      jobData.isApplied = user.applications.some(
        app => app.job.toString() === job._id.toString()
      );

      // Get missing skills
      const userSkills = (user.skills || []).map(s => s.toLowerCase());
      jobData.missingSkills = job.skills
        .filter(s => !userSkills.includes(s.name.toLowerCase()))
        .map(s => s.name);

      // Get similar jobs
      jobData.similarJobs = await Job.find({
        _id: { $ne: job._id },
        isActive: true,
        $or: [
          { company: job.company },
          { category: job.category },
          { 'skills.name': { $in: job.skills.map(s => s.name) } }
        ]
      }).limit(5).select('title company type location salary');
    }

    res.status(200).json({
      success: true,
      data: jobData
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get recommended jobs for user
// @route   GET /api/jobs/recommended
exports.getRecommendedJobs = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);
    const { limit = 20 } = req.query;

    // Find matching jobs
    const jobs = await Job.findMatchingJobs(user);

    // Calculate and sort by match score
    const jobsWithScore = jobs.map(job => {
      const jobObj = job.toObject();
      jobObj.matchScore = job.calculateMatchScore(user);
      jobObj.isSaved = user.savedJobs.includes(job._id);
      jobObj.isApplied = user.applications.some(
        app => app.job.toString() === job._id.toString()
      );
      return jobObj;
    });

    jobsWithScore.sort((a, b) => b.matchScore - a.matchScore);

    res.status(200).json({
      success: true,
      data: jobsWithScore.slice(0, parseInt(limit))
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get trending jobs
// @route   GET /api/jobs/trending
exports.getTrendingJobs = async (req, res, next) => {
  try {
    const { limit = 10 } = req.query;

    const jobs = await Job.find({ isActive: true })
      .sort({ 'stats.views': -1, 'stats.applications': -1 })
      .limit(parseInt(limit))
      .select('title company type location salary stats.views stats.applications');

    res.status(200).json({
      success: true,
      data: jobs
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get deadline approaching jobs
// @route   GET /api/jobs/deadlines
exports.getUpcomingDeadlines = async (req, res, next) => {
  try {
    const { days = 7, limit = 20 } = req.query;
    const deadline = new Date();
    deadline.setDate(deadline.getDate() + parseInt(days));

    const jobs = await Job.find({
      isActive: true,
      applicationDeadline: {
        $gte: new Date(),
        $lte: deadline
      }
    })
      .sort({ applicationDeadline: 1 })
      .limit(parseInt(limit));

    res.status(200).json({
      success: true,
      data: jobs
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get companies hiring
// @route   GET /api/jobs/companies
exports.getCompaniesHiring = async (req, res, next) => {
  try {
    const companies = await Job.aggregate([
      { $match: { isActive: true } },
      {
        $group: {
          _id: '$company',
          count: { $sum: 1 },
          latestJob: { $max: '$createdAt' },
          types: { $addToSet: '$type' },
          logo: { $first: '$companyLogo' }
        }
      },
      { $sort: { count: -1 } },
      { $limit: 50 }
    ]);

    res.status(200).json({
      success: true,
      data: companies
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Create job (admin/recruiter)
// @route   POST /api/jobs
exports.createJob = async (req, res, next) => {
  try {
    req.body.postedBy = req.user.id;
    
    const job = await Job.create(req.body);

    res.status(201).json({
      success: true,
      data: job
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Update job
// @route   PUT /api/jobs/:id
exports.updateJob = async (req, res, next) => {
  try {
    let job = await Job.findById(req.params.id);

    if (!job) {
      return res.status(404).json({
        success: false,
        error: 'Job not found'
      });
    }

    // Make sure user is job poster or admin
    if (job.postedBy.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        error: 'Not authorized to update this job'
      });
    }

    job = await Job.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true
    });

    res.status(200).json({
      success: true,
      data: job
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get job stats for dashboard
// @route   GET /api/jobs/stats
exports.getJobStats = async (req, res, next) => {
  try {
    const today = new Date();
    const thisMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    const lastMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1);

    const [
      totalJobs,
      activeJobs,
      newThisMonth,
      byType,
      byCategory,
      topCompanies
    ] = await Promise.all([
      Job.countDocuments(),
      Job.countDocuments({ isActive: true }),
      Job.countDocuments({ createdAt: { $gte: thisMonth } }),
      Job.aggregate([
        { $match: { isActive: true } },
        { $group: { _id: '$type', count: { $sum: 1 } } },
        { $sort: { count: -1 } }
      ]),
      Job.aggregate([
        { $match: { isActive: true } },
        { $group: { _id: '$category', count: { $sum: 1 } } },
        { $sort: { count: -1 } }
      ]),
      Job.aggregate([
        { $match: { isActive: true } },
        { $group: { _id: '$company', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 10 }
      ])
    ]);

    res.status(200).json({
      success: true,
      data: {
        totalJobs,
        activeJobs,
        newThisMonth,
        byType,
        byCategory,
        topCompanies
      }
    });
  } catch (err) {
    next(err);
  }
};
