const User = require('../models/User');
const Job = require('../models/Job');
const Email = require('../models/Email');

// @desc    Get dashboard overview
// @route   GET /api/dashboard
exports.getDashboard = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id)
      .populate('applications.job', 'title company type location salary applicationDeadline')
      .populate('savedJobs', 'title company type location applicationDeadline');

    // Application stats
    const applicationStats = {
      total: user.applications.length,
      applied: user.applications.filter(a => a.status === 'applied').length,
      oa: user.applications.filter(a => a.status === 'oa').length,
      interview: user.applications.filter(a => a.status === 'interview').length,
      hrRound: user.applications.filter(a => a.status === 'hr-round').length,
      offer: user.applications.filter(a => a.status === 'offer').length,
      rejected: user.applications.filter(a => a.status === 'rejected').length
    };

    // Upcoming deadlines
    const upcomingDeadlines = user.applications
      .filter(a => a.job?.applicationDeadline && new Date(a.job.applicationDeadline) > new Date())
      .sort((a, b) => new Date(a.job.applicationDeadline) - new Date(b.job.applicationDeadline))
      .slice(0, 5);

    // Next steps
    const nextSteps = user.applications
      .filter(a => a.nextStepDate && new Date(a.nextStepDate) > new Date())
      .sort((a, b) => new Date(a.nextStepDate) - new Date(b.nextStepDate))
      .slice(0, 5);

    // Email stats
    const emailStats = await Email.aggregate([
      { $match: { user: user._id } },
      { $group: { _id: '$status', count: { $sum: 1 } } }
    ]);

    // Recent activity
    const recentActivity = user.applications
      .sort((a, b) => new Date(b.appliedAt) - new Date(a.appliedAt))
      .slice(0, 10);

    // Weekly progress
    const oneWeekAgo = new Date();
    oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
    const weeklyApplications = user.applications.filter(
      a => new Date(a.appliedAt) >= oneWeekAgo
    ).length;

    res.status(200).json({
      success: true,
      data: {
        user: {
          name: user.name,
          email: user.email,
          college: user.college,
          branch: user.branch,
          profileCompleteness: user.profileCompleteness,
          gamification: user.gamification
        },
        applicationStats,
        upcomingDeadlines,
        nextSteps,
        emailStats: emailStats.reduce((acc, stat) => {
          acc[stat._id] = stat.count;
          return acc;
        }, {}),
        recentActivity,
        savedJobsCount: user.savedJobs.length,
        weeklyProgress: {
          applications: weeklyApplications,
          target: user.preferences?.dailyJobLimit ? user.preferences.dailyJobLimit * 5 : 25
        }
      }
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get application pipeline
// @route   GET /api/dashboard/pipeline
exports.getPipeline = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id)
      .populate('applications.job', 'title company type location salary');

    const pipeline = {
      applied: [],
      oa: [],
      interview: [],
      hrRound: [],
      offer: [],
      rejected: []
    };

    user.applications.forEach(app => {
      if (pipeline[app.status]) {
        pipeline[app.status].push({
          job: app.job,
          appliedAt: app.appliedAt,
          notes: app.notes,
          nextStep: app.nextStep,
          nextStepDate: app.nextStepDate
        });
      }
    });

    res.status(200).json({
      success: true,
      data: pipeline
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get daily challenges
// @route   GET /api/dashboard/challenges
exports.getChallenges = async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id);

    // Generate daily challenges based on user activity
    const challenges = [
      {
        id: 1,
        title: 'Apply to 3 Jobs',
        description: 'Submit applications to at least 3 relevant positions',
        points: 30,
        progress: Math.min(user.applications.filter(a => {
          const today = new Date();
          return new Date(a.appliedAt).toDateString() === today.toDateString();
        }).length, 3),
        target: 3,
        icon: '📝'
      },
      {
        id: 2,
        title: 'Update Resume',
        description: 'Review and update your resume with new skills or projects',
        points: 20,
        progress: 0,
        target: 1,
        icon: '📄'
      },
      {
        id: 3,
        title: 'Solve 5 DSA Problems',
        description: 'Practice Data Structures and Algorithms on LeetCode',
        points: 25,
        progress: 0,
        target: 5,
        icon: '💻'
      },
      {
        id: 4,
        title: 'Complete Profile',
        description: 'Ensure your profile is 100% complete',
        points: 50,
        progress: user.profileCompleteness,
        target: 100,
        icon: '👤'
      },
      {
        id: 5,
        title: 'Network on Community',
        description: 'Share an experience or help someone in the community',
        points: 15,
        progress: 0,
        target: 1,
        icon: '🤝'
      }
    ];

    res.status(200).json({
      success: true,
      data: challenges
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get leaderboard
// @route   GET /api/dashboard/leaderboard
exports.getLeaderboard = async (req, res, next) => {
  try {
    const { period = 'all-time', limit = 20 } = req.query;

    let dateFilter = {};
    if (period === 'weekly') {
      const weekAgo = new Date();
      weekAgo.setDate(weekAgo.getDate() - 7);
      dateFilter = { 'gamification.lastActive': { $gte: weekAgo } };
    } else if (period === 'monthly') {
      const monthAgo = new Date();
      monthAgo.setMonth(monthAgo.getMonth() - 1);
      dateFilter = { 'gamification.lastActive': { $gte: monthAgo } };
    }

    const leaderboard = await User.find(dateFilter)
      .select('name college branch gamification.points gamification.level gamification.streak gamification.badges avatar')
      .sort({ 'gamification.points': -1 })
      .limit(parseInt(limit));

    // Find current user's rank
    const userRank = await User.countDocuments({
      'gamification.points': { $gt: req.user.gamification?.points || 0 }
    }) + 1;

    res.status(200).json({
      success: true,
      data: {
        leaderboard,
        userRank,
        userPoints: req.user.gamification?.points || 0
      }
    });
  } catch (err) {
    next(err);
  }
};
