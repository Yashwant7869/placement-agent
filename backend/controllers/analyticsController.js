const Job = require('../models/Job');
const User = require('../models/User');

// @desc    Get hiring trends
// @route   GET /api/analytics/trends
exports.getHiringTrends = async (req, res, next) => {
  try {
    const { period = 'month' } = req.query;

    let dateRange = new Date();
    if (period === 'week') dateRange.setDate(dateRange.getDate() - 7);
    else if (period === 'month') dateRange.setMonth(dateRange.getMonth() - 1);
    else if (period === 'quarter') dateRange.setMonth(dateRange.getMonth() - 3);
    else dateRange.setFullYear(dateRange.getFullYear() - 1);

    // Jobs posted over time
    const jobsOverTime = await Job.aggregate([
      { $match: { createdAt: { $gte: dateRange } } },
      {
        $group: {
          _id: {
            $dateToString: { format: '%Y-%m-%d', date: '$createdAt' }
          },
          count: { $sum: 1 }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    // Hiring by category
    const byCategory = await Job.aggregate([
      { $match: { isActive: true, createdAt: { $gte: dateRange } } },
      { $group: { _id: '$category', count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]);

    // Hiring by type
    const byType = await Job.aggregate([
      { $match: { isActive: true, createdAt: { $gte: dateRange } } },
      { $group: { _id: '$type', count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]);

    // Remote vs On-site
    const remoteStats = await Job.aggregate([
      { $match: { isActive: true } },
      {
        $group: {
          _id: '$isRemote',
          count: { $sum: 1 }
        }
      }
    ]);

    res.status(200).json({
      success: true,
      data: {
        jobsOverTime,
        byCategory,
        byType,
        remoteStats: {
          remote: remoteStats.find(r => r._id === true)?.count || 0,
          onsite: remoteStats.find(r => r._id === false)?.count || 0
        }
      }
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get salary analytics
// @route   GET /api/analytics/salary
exports.getSalaryAnalytics = async (req, res, next) => {
  try {
    // Average salary by category
    const salaryByCategory = await Job.aggregate([
      { $match: { isActive: true, 'salary.min': { $gt: 0 } } },
      {
        $group: {
          _id: '$category',
          avgMin: { $avg: '$salary.min' },
          avgMax: { $avg: '$salary.max' },
          maxSalary: { $max: '$salary.max' },
          count: { $sum: 1 }
        }
      },
      { $sort: { avgMax: -1 } }
    ]);

    // Highest packages
    const highestPackages = await Job.find({ isActive: true, 'salary.max': { $gt: 0 } })
      .sort({ 'salary.max': -1 })
      .limit(10)
      .select('title company salary type location');

    // Salary by company
    const salaryByCompany = await Job.aggregate([
      { $match: { isActive: true, 'salary.max': { $gt: 0 } } },
      {
        $group: {
          _id: '$company',
          avgSalary: { $avg: '$salary.max' },
          maxSalary: { $max: '$salary.max' },
          jobs: { $sum: 1 }
        }
      },
      { $sort: { maxSalary: -1 } },
      { $limit: 20 }
    ]);

    res.status(200).json({
      success: true,
      data: {
        salaryByCategory,
        highestPackages,
        salaryByCompany
      }
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get skills in demand
// @route   GET /api/analytics/skills
exports.getSkillsInDemand = async (req, res, next) => {
  try {
    // Most demanded skills
    const skillsDemand = await Job.aggregate([
      { $match: { isActive: true } },
      { $unwind: '$skills' },
      {
        $group: {
          _id: '$skills.name',
          count: { $sum: 1 },
          required: {
            $sum: { $cond: ['$skills.required', 1, 0] }
          }
        }
      },
      { $sort: { count: -1 } },
      { $limit: 30 }
    ]);

    // Skills by category
    const skillsByCategory = await Job.aggregate([
      { $match: { isActive: true } },
      { $unwind: '$skills' },
      {
        $group: {
          _id: {
            category: '$category',
            skill: '$skills.name'
          },
          count: { $sum: 1 }
        }
      },
      { $sort: { count: -1 } },
      {
        $group: {
          _id: '$_id.category',
          skills: {
            $push: {
              name: '$_id.skill',
              count: '$count'
            }
          }
        }
      }
    ]);

    // Trending skills (newly popular)
    const lastMonth = new Date();
    lastMonth.setMonth(lastMonth.getMonth() - 1);

    const trendingSkills = await Job.aggregate([
      { $match: { createdAt: { $gte: lastMonth }, isActive: true } },
      { $unwind: '$skills' },
      {
        $group: {
          _id: '$skills.name',
          recentCount: { $sum: 1 }
        }
      },
      { $sort: { recentCount: -1 } },
      { $limit: 10 }
    ]);

    res.status(200).json({
      success: true,
      data: {
        overall: skillsDemand,
        byCategory: skillsByCategory,
        trending: trendingSkills
      }
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get competition analytics
// @route   GET /api/analytics/competition
exports.getCompetitionAnalytics = async (req, res, next) => {
  try {
    // Total active users
    const totalUsers = await User.countDocuments({ role: 'student' });

    // Users by branch
    const usersByBranch = await User.aggregate([
      { $match: { role: 'student' } },
      { $group: { _id: '$branch', count: { $sum: 1 } } },
      { $sort: { count: -1 } }
    ]);

    // Users by graduation year
    const usersByYear = await User.aggregate([
      { $match: { role: 'student', graduationYear: { $exists: true } } },
      { $group: { _id: '$graduationYear', count: { $sum: 1 } } },
      { $sort: { _id: 1 } }
    ]);

    // Average profile completeness
    const avgCompleteness = await User.aggregate([
      { $match: { role: 'student' } },
      { $group: { _id: null, avg: { $avg: '$profileCompleteness' } } }
    ]);

    // Most common skills among students
    const commonStudentSkills = await User.aggregate([
      { $match: { role: 'student' } },
      { $unwind: '$skills' },
      { $group: { _id: '$skills', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 20 }
    ]);

    // Competition level per job
    const jobCompetition = await Job.aggregate([
      { $match: { isActive: true } },
      {
        $lookup: {
          from: 'users',
          let: { jobId: '$_id' },
          pipeline: [
            { $unwind: '$applications' },
            { $match: { $expr: { $eq: ['$applications.job', '$$jobId'] } } },
            { $count: 'applicants' }
          ],
          as: 'applicantData'
        }
      },
      {
        $project: {
          title: 1,
          company: 1,
          type: 1,
          applicants: { $arrayElemAt: ['$applicantData.applicants', 0] }
        }
      },
      { $sort: { applicants: -1 } },
      { $limit: 10 }
    ]);

    res.status(200).json({
      success: true,
      data: {
        totalUsers,
        usersByBranch,
        usersByYear,
        avgProfileCompleteness: avgCompleteness[0]?.avg || 0,
        commonStudentSkills,
        jobCompetition
      }
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get companies analytics
// @route   GET /api/analytics/companies
exports.getCompaniesAnalytics = async (req, res, next) => {
  try {
    const { period = 'month' } = req.query;

    let dateRange = new Date();
    if (period === 'week') dateRange.setDate(dateRange.getDate() - 7);
    else if (period === 'month') dateRange.setMonth(dateRange.getMonth() - 1);
    else dateRange.setMonth(dateRange.getMonth() - 3);

    // Companies hiring this month
    const companiesThisMonth = await Job.aggregate([
      { $match: { createdAt: { $gte: dateRange }, isActive: true } },
      {
        $group: {
          _id: '$company',
          jobs: { $sum: 1 },
          types: { $addToSet: '$type' },
          maxSalary: { $max: '$salary.max' },
          latestPost: { $max: '$createdAt' }
        }
      },
      { $sort: { jobs: -1 } },
      { $limit: 50 }
    ]);

    // New companies
    const firstOfMonth = new Date();
    firstOfMonth.setDate(1);
    firstOfMonth.setHours(0, 0, 0, 0);

    const newCompanies = await Job.aggregate([
      { $match: { createdAt: { $gte: firstOfMonth } } },
      {
        $group: {
          _id: '$company',
          firstSeen: { $min: '$createdAt' }
        }
      },
      {
        $lookup: {
          from: 'jobs',
          let: { company: '$_id' },
          pipeline: [
            { $match: { $expr: { $eq: ['$company', '$$company'] } } },
            { $match: { createdAt: { $lt: firstOfMonth } } },
            { $limit: 1 }
          ],
          as: 'previousJobs'
        }
      },
      { $match: { previousJobs: { $size: 0 } } },
      { $limit: 20 }
    ]);

    res.status(200).json({
      success: true,
      data: {
        companiesThisMonth,
        newCompanies: newCompanies.map(c => c._id),
        totalActiveCompanies: companiesThisMonth.length
      }
    });
  } catch (err) {
    next(err);
  }
};
