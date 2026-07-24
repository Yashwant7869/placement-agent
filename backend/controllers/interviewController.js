const Job = require('../models/Job');
const User = require('../models/User');
const geminiAI = require('../services/geminiAI');

// @desc    Get interview prep for a company/job
// @route   GET /api/interview/:jobId
exports.getInterviewPrep = async (req, res, next) => {
  try {
    const job = await Job.findById(req.params.jobId);

    if (!job) {
      return res.status(404).json({
        success: false,
        error: 'Job not found'
      });
    }

    // Use Gemini AI to generate interview questions
    const aiQuestions = await geminiAI.generateInterviewQuestions(
      job.company,
      job.title,
      job.category,
      'medium'
    );

    // Build interview prep data
    const interviewPrep = {
      company: job.company,
      role: job.title,
      category: job.category,
      oaPattern: job.process?.oaPattern || aiQuestions.oaPattern,
      interviewQuestions: job.interview?.questions?.length > 0 
        ? job.interview.questions 
        : aiQuestions.technical,
      hrQuestions: aiQuestions.hr || [],
      codingProblems: aiQuestions.coding || [],
      experiences: job.interview?.experiences || [],
      tips: job.interview?.tips?.length > 0 
        ? job.interview.tips 
        : aiQuestions.tips,
      leetcodeList: generateLeetcodeList(job.category),
      resources: generateResources(job.category),
      aiPowered: geminiAI.isAvailable()
    };

    res.status(200).json({
      success: true,
      data: interviewPrep
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Add interview experience
// @route   POST /api/interview/:jobId/experience
exports.addExperience = async (req, res, next) => {
  try {
    const job = await Job.findById(req.params.jobId);

    if (!job) {
      return res.status(404).json({
        success: false,
        error: 'Job not found'
      });
    }

    job.interview.experiences.push({
      user: req.user.id,
      content: req.body.content,
      rating: req.body.rating,
      round: req.body.round,
      questions: req.body.questions
    });

    await job.save();

    // Award points
    const user = await User.findById(req.user.id);
    user.gamification.points += 25;
    await user.save();

    res.status(201).json({
      success: true,
      data: job.interview.experiences[job.interview.experiences.length - 1]
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get mock interview questions using Gemini AI
// @route   POST /api/interview/mock
exports.getMockInterview = async (req, res, next) => {
  try {
    const { jobId, topic, difficulty = 'medium' } = req.body;
    const user = await User.findById(req.user.id);

    let category = 'sde';
    let company = '';
    let role = '';

    if (jobId) {
      const job = await Job.findById(jobId);
      if (job) {
        category = job.category;
        company = job.company;
        role = job.title;
      }
    }

    // Use Gemini AI for mock interview
    const mockInterview = await geminiAI.generateMockInterview(
      category,
      difficulty,
      {
        name: user.name,
        skills: user.skills
      }
    );

    res.status(200).json({
      success: true,
      data: mockInterview,
      aiPowered: geminiAI.isAvailable()
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get company-specific resources
// @route   GET /api/interview/company/:company
exports.getCompanyResources = async (req, res, next) => {
  try {
    const company = req.params.company;

    // Find all jobs from this company
    const jobs = await Job.find({ 
      company: new RegExp(company, 'i'),
      isActive: true 
    }).select('title type location salary process interview');

    // Aggregate interview experiences
    const allExperiences = jobs.reduce((acc, job) => {
      return [...acc, ...(job.interview?.experiences || [])];
    }, []);

    // Aggregate questions
    const allQuestions = jobs.reduce((acc, job) => {
      return [...acc, ...(job.interview?.questions || [])];
    }, []);

    // Get AI-generated questions if not enough data
    let aiQuestions = [];
    if (allQuestions.length < 5) {
      const aiData = await geminiAI.generateInterviewQuestions(
        company,
        jobs[0]?.title || 'Software Engineer',
        jobs[0]?.category || 'sde',
        'medium'
      );
      aiQuestions = aiData.technical || [];
    }

    const resources = {
      company,
      jobs: jobs.map(j => ({
        title: j.title,
        type: j.type,
        location: j.location,
        salary: j.salary
      })),
      interviewExperiences: allExperiences,
      commonQuestions: [...allQuestions, ...aiQuestions],
      oaPatterns: jobs.map(j => j.process?.oaPattern).filter(Boolean),
      tips: jobs[0]?.interview?.tips || [],
      aiPowered: geminiAI.isAvailable()
    };

    res.status(200).json({
      success: true,
      data: resources
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get career advice using Gemini AI
// @route   POST /api/interview/career-advice
exports.getCareerAdvice = async (req, res, next) => {
  try {
    const { question } = req.body;
    const user = await User.findById(req.user.id);

    const advice = await geminiAI.getCareerAdvice(
      {
        name: user.name,
        college: user.college,
        branch: user.branch,
        graduationYear: user.graduationYear,
        cgpa: user.cgpa,
        skills: user.skills
      },
      question
    );

    res.status(200).json({
      success: true,
      data: {
        question,
        advice,
        aiPowered: geminiAI.isAvailable()
      }
    });
  } catch (err) {
    next(err);
  }
};

// @desc    Get salary negotiation tips using Gemini AI
// @route   POST /api/interview/salary-negotiation
exports.getSalaryNegotiation = async (req, res, next) => {
  try {
    const { company, role, offeredSalary } = req.body;
    const user = await User.findById(req.user.id);

    const tips = await geminiAI.getSalaryNegotiationTips(
      company,
      role,
      offeredSalary,
      {
        name: user.name,
        skills: user.skills,
        college: user.college
      }
    );

    res.status(200).json({
      success: true,
      data: tips,
      aiPowered: geminiAI.isAvailable()
    });
  } catch (err) {
    next(err);
  }
};

// Helper functions for generating default data
function generateLeetcodeList(category) {
  const lists = {
    'sde': [
      { id: 1, title: 'Two Sum', difficulty: 'Easy', link: 'https://leetcode.com/problems/two-sum/' },
      { id: 15, title: '3Sum', difficulty: 'Medium', link: 'https://leetcode.com/problems/3sum/' },
      { id: 20, title: 'Valid Parentheses', difficulty: 'Easy', link: 'https://leetcode.com/problems/valid-parentheses/' },
      { id: 21, title: 'Merge Two Sorted Lists', difficulty: 'Easy', link: 'https://leetcode.com/problems/merge-two-sorted-lists/' },
      { id: 53, title: 'Maximum Subarray', difficulty: 'Medium', link: 'https://leetcode.com/problems/maximum-subarray/' },
      { id: 70, title: 'Climbing Stairs', difficulty: 'Easy', link: 'https://leetcode.com/problems/climbing-stairs/' },
      { id: 121, title: 'Best Time to Buy and Sell Stock', difficulty: 'Easy', link: 'https://leetcode.com/problems/best-time-to-buy-and-sell-stock/' },
      { id: 146, title: 'LRU Cache', difficulty: 'Medium', link: 'https://leetcode.com/problems/lru-cache/' },
      { id: 200, title: 'Number of Islands', difficulty: 'Medium', link: 'https://leetcode.com/problems/number-of-islands/' },
      { id: 206, title: 'Reverse Linked List', difficulty: 'Easy', link: 'https://leetcode.com/problems/reverse-linked-list/' },
      { id: 215, title: 'Kth Largest Element', difficulty: 'Medium', link: 'https://leetcode.com/problems/kth-largest-element-in-an-array/' },
      { id: 236, title: 'Lowest Common Ancestor', difficulty: 'Medium', link: 'https://leetcode.com/problems/lowest-common-ancestor-of-a-binary-tree/' },
      { id: 322, title: 'Coin Change', difficulty: 'Medium', link: 'https://leetcode.com/problems/coin-change/' },
      { id: 416, title: 'Partition Equal Subset Sum', difficulty: 'Medium', link: 'https://leetcode.com/problems/partition-equal-subset-sum/' },
      { id: 560, title: 'Subarray Sum Equals K', difficulty: 'Medium', link: 'https://leetcode.com/problems/subarray-sum-equals-k/' }
    ],
    'data-science': [
      { id: 1, title: 'Data Cleaning Practice', difficulty: 'Easy', link: 'https://www.kaggle.com/learn/data-cleaning', type: 'kaggle' },
      { id: 2, title: 'Linear Regression Implementation', difficulty: 'Medium', link: '#', type: 'ml' },
      { id: 3, title: 'Classification with Decision Trees', difficulty: 'Medium', link: '#', type: 'ml' },
      { id: 4, title: 'NLP Text Classification', difficulty: 'Hard', link: '#', type: 'nlp' },
      { id: 5, title: 'CNN Image Classification', difficulty: 'Hard', link: '#', type: 'dl' },
      { id: 6, title: 'SQL Practice - HackerRank', difficulty: 'Medium', link: 'https://www.hackerrank.com/domains/sql', type: 'sql' },
      { id: 7, title: 'Pandas Exercises', difficulty: 'Easy', link: 'https://github.com/guipsamora/pandas_exercises', type: 'python' }
    ],
    'web-dev': [
      { id: 1, title: 'Build a Todo App', difficulty: 'Easy', link: '#', type: 'project' },
      { id: 2, title: 'E-commerce Frontend', difficulty: 'Medium', link: '#', type: 'project' },
      { id: 3, title: 'REST API Design', difficulty: 'Medium', link: '#', type: 'backend' },
      { id: 4, title: 'Authentication System', difficulty: 'Medium', link: '#', type: 'fullstack' },
      { id: 5, title: 'Real-time Chat App', difficulty: 'Hard', link: '#', type: 'fullstack' }
    ],
    'ml-ai': [
      { id: 1, title: 'Implement Neural Network from Scratch', difficulty: 'Hard', link: '#', type: 'dl' },
      { id: 2, title: 'Image Classification with CNN', difficulty: 'Medium', link: '#', type: 'cv' },
      { id: 3, title: 'Sentiment Analysis', difficulty: 'Medium', link: '#', type: 'nlp' },
      { id: 4, title: 'Time Series Forecasting', difficulty: 'Hard', link: '#', type: 'ml' },
      { id: 5, title: 'Recommendation System', difficulty: 'Hard', link: '#', type: 'ml' }
    ]
  };
  
  return lists[category] || lists['sde'];
}

function generateResources(category) {
  const resources = {
    'sde': {
      youtube: [
        { title: 'Striver SDE Sheet', url: 'https://youtube.com/@takeUforward' },
        { title: 'NeetCode', url: 'https://neetcode.io' },
        { title: 'Abdul Bari (Algorithms)', url: 'https://youtube.com/@AbdulBari' },
        { title: 'CodeHelp by Babbar', url: 'https://youtube.com/@CodeHelp' }
      ],
      articles: [
        { title: 'System Design Primer', url: 'https://github.com/donnemartin/system-design-primer' },
        { title: 'Tech Interview Handbook', url: 'https://www.techinterviewhandbook.org' },
        { title: 'Coding Interview University', url: 'https://github.com/jwasham/coding-interview-university' }
      ],
      practice: [
        { title: 'LeetCode', url: 'https://leetcode.com' },
        { title: 'GeeksforGeeks', url: 'https://geeksforgeeks.org' },
        { title: 'HackerRank', url: 'https://hackerrank.com' },
        { title: 'InterviewBit', url: 'https://interviewbit.com' }
      ]
    },
    'data-science': {
      youtube: [
        { title: 'StatQuest', url: 'https://youtube.com/@statquest' },
        { title: '3Blue1Brown', url: 'https://youtube.com/@3blue1brown' },
        { title: 'Krish Naik', url: 'https://youtube.com/@krishnaik06' }
      ],
      articles: [
        { title: 'ML Mastery', url: 'https://machinelearningmastery.com' },
        { title: 'Towards Data Science', url: 'https://towardsdatascience.com' }
      ],
      practice: [
        { title: 'Kaggle', url: 'https://kaggle.com' },
        { title: 'Analytics Vidhya', url: 'https://analyticsvidhya.com' }
      ]
    },
    'web-dev': {
      youtube: [
        { title: 'Traversy Media', url: 'https://youtube.com/@TraversyMedia' },
        { title: 'Fireship', url: 'https://youtube.com/@Fireship' },
        { title: 'The Net Ninja', url: 'https://youtube.com/@NetNinja' }
      ],
      articles: [
        { title: 'MDN Web Docs', url: 'https://developer.mozilla.org' },
        { title: 'CSS Tricks', url: 'https://css-tricks.com' }
      ],
      practice: [
        { title: 'Frontend Mentor', url: 'https://frontendmentor.io' },
        { title: 'freeCodeCamp', url: 'https://freecodecamp.org' }
      ]
    }
  };
  
  return resources[category] || resources['sde'];
}
