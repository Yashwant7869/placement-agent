const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const User = require('../models/User');
const Job = require('../models/Job');
const CommunityPost = require('../models/Community');
console.log("MONGODB_URI =", process.env.MONGODB_URI);
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/placement-agent';

// Sample users
const users = [
  {
    name: 'Rahul Sharma',
    email: 'rahul@example.com',
    password: 'password123',
    college: 'IIT Bombay',
    branch: 'CSE',
    graduationYear: 2025,
    cgpa: 8.5,
    skills: ['JavaScript', 'React', 'Node.js', 'MongoDB', 'Python', 'Data Structures'],
    links: {
      linkedin: 'https://linkedin.com/in/rahulsharma',
      github: 'https://github.com/rahulsharma',
      leetcode: 'https://leetcode.com/rahulsharma'
    },
    gamification: { points: 250, level: 3, streak: 15 }
  },
  {
    name: 'Priya Patel',
    email: 'priya@example.com',
    password: 'password123',
    college: 'NIT Trichy',
    branch: 'IT',
    graduationYear: 2025,
    cgpa: 9.1,
    skills: ['Java', 'Spring Boot', 'AWS', 'Docker', 'Kubernetes', 'SQL'],
    links: {
      linkedin: 'https://linkedin.com/in/priyapatel',
      github: 'https://github.com/priyapatel'
    },
    gamification: { points: 180, level: 2, streak: 8 }
  },
  {
    name: 'Amit Kumar',
    email: 'amit@example.com',
    password: 'password123',
    college: 'BITS Pilani',
    branch: 'CSE',
    graduationYear: 2026,
    cgpa: 7.8,
    skills: ['Python', 'Machine Learning', 'TensorFlow', 'PyTorch', 'SQL', 'Pandas'],
    links: {
      github: 'https://github.com/amitkumar'
    },
    gamification: { points: 120, level: 2, streak: 5 }
  }
];

// Sample jobs
const jobs = [
  {
    title: 'Software Development Engineer',
    company: 'Amazon',
    companyLogo: 'https://logo.clearbit.com/amazon.com',
    description: 'Join Amazon as an SDE and work on large-scale distributed systems that power the world\'s largest e-commerce platform.',
    shortDescription: 'Build scalable systems for Amazon\'s e-commerce platform',
    type: 'full-time',
    category: 'sde',
    location: 'Bangalore',
    salary: { min: 2500000, max: 4500000, currency: 'INR', period: 'yearly' },
    eligibility: {
      branches: ['CSE', 'IT', 'ECE'],
      graduationYears: [2025, 2026],
      minCGPA: 7.0
    },
    skills: [
      { name: 'Java', required: true },
      { name: 'Data Structures', required: true },
      { name: 'Algorithms', required: true },
      { name: 'System Design', required: false },
      { name: 'AWS', required: false }
    ],
    applicationLink: 'https://amazon.jobs',
    applicationEmail: 'campus-hiring@amazon.com',
    applicationDeadline: new Date('2026-08-15'),
    process: {
      oaPattern: {
        sections: ['Coding', 'Work Style Assessment', 'Logical Reasoning'],
        duration: '3 hours',
        difficulty: 'Hard',
        platform: 'AMCAT'
      }
    },
    tags: ['sde', 'faang', 'bangalore', 'high-ctc']
  },
  {
    title: 'Frontend Developer Intern',
    company: 'Flipkart',
    companyLogo: 'https://logo.clearbit.com/flipkart.com',
    description: 'Exciting internship opportunity to work on Flipkart\'s customer-facing web applications using React and modern frontend technologies.',
    shortDescription: 'Build amazing user experiences at Flipkart',
    type: 'internship',
    category: 'web-dev',
    location: 'Bangalore',
    isRemote: false,
    salary: { min: 50000, max: 80000, currency: 'INR', period: 'monthly' },
    eligibility: {
      branches: ['CSE', 'IT', 'ECE', 'EEE'],
      graduationYears: [2026, 2027],
      minCGPA: 7.5
    },
    skills: [
      { name: 'React', required: true },
      { name: 'JavaScript', required: true },
      { name: 'HTML/CSS', required: true },
      { name: 'TypeScript', required: false },
      { name: 'Redux', required: false }
    ],
    applicationLink: 'https://careers.flipkart.com',
    applicationEmail: 'campus@flipkart.com',
    applicationDeadline: new Date('2026-08-01'),
    tags: ['internship', 'frontend', 'react', 'bangalore']
  },
  {
    title: 'Data Scientist',
    company: 'Google',
    companyLogo: 'https://logo.clearbit.com/google.com',
    description: 'Join Google\'s data science team to work on cutting-edge ML models and data-driven products that impact billions of users.',
    shortDescription: 'Work on ML models at Google scale',
    type: 'full-time',
    category: 'data-science',
    location: 'Hyderabad',
    salary: { min: 3000000, max: 6000000, currency: 'INR', period: 'yearly' },
    eligibility: {
      branches: ['CSE', 'IT', 'ECE'],
      graduationYears: [2025],
      minCGPA: 8.0
    },
    skills: [
      { name: 'Python', required: true },
      { name: 'Machine Learning', required: true },
      { name: 'TensorFlow', required: true },
      { name: 'SQL', required: true },
      { name: 'Statistics', required: true }
    ],
    applicationLink: 'https://careers.google.com',
    applicationEmail: 'student-hiring@google.com',
    applicationDeadline: new Date('2026-09-01'),
    tags: ['data-science', 'faang', 'ml', 'hyderabad']
  },
  {
    title: 'Full Stack Developer',
    company: 'Razorpay',
    companyLogo: 'https://logo.clearbit.com/razorpay.com',
    description: 'Build and scale payment infrastructure for India\'s fastest growing fintech company.',
    shortDescription: 'Build payment solutions at Razorpay',
    type: 'full-time',
    category: 'web-dev',
    location: 'Bangalore',
    salary: { min: 1800000, max: 3000000, currency: 'INR', period: 'yearly' },
    eligibility: {
      branches: ['CSE', 'IT'],
      graduationYears: [2025, 2026],
      minCGPA: 7.0
    },
    skills: [
      { name: 'Node.js', required: true },
      { name: 'React', required: true },
      { name: 'MongoDB', required: true },
      { name: 'TypeScript', required: false },
      { name: 'Redis', required: false }
    ],
    applicationLink: 'https://razorpay.com/careers',
    applicationEmail: 'hiring@razorpay.com',
    applicationDeadline: new Date('2026-08-20'),
    tags: ['fintech', 'fullstack', 'startup', 'bangalore']
  },
  {
    title: 'Machine Learning Engineer',
    company: 'Microsoft',
    companyLogo: 'https://logo.clearbit.com/microsoft.com',
    description: 'Work on Azure AI services and build ML models that power enterprise solutions worldwide.',
    shortDescription: 'Build AI solutions at Microsoft',
    type: 'full-time',
    category: 'ml-ai',
    location: 'Hyderabad',
    salary: { min: 2800000, max: 5000000, currency: 'INR', period: 'yearly' },
    eligibility: {
      branches: ['CSE', 'IT', 'ECE'],
      graduationYears: [2025],
      minCGPA: 8.0
    },
    skills: [
      { name: 'Python', required: true },
      { name: 'PyTorch', required: true },
      { name: 'Deep Learning', required: true },
      { name: 'NLP', required: false },
      { name: 'Azure', required: false }
    ],
    applicationLink: 'https://careers.microsoft.com',
    applicationEmail: 'universityrecruiting@microsoft.com',
    applicationDeadline: new Date('2026-08-30'),
    tags: ['ml', 'ai', 'faang', 'hyderabad']
  },
  {
    title: 'Backend Developer Intern',
    company: 'Swiggy',
    companyLogo: 'https://logo.clearbit.com/swiggy.com',
    description: 'Intern with Swiggy\'s backend team to build microservices handling millions of orders daily.',
    shortDescription: 'Build microservices at Swiggy',
    type: 'internship',
    category: 'sde',
    location: 'Bangalore',
    salary: { min: 40000, max: 60000, currency: 'INR', period: 'monthly' },
    eligibility: {
      branches: ['CSE', 'IT'],
      graduationYears: [2026, 2027],
      minCGPA: 7.0
    },
    skills: [
      { name: 'Java', required: true },
      { name: 'Spring Boot', required: false },
      { name: 'SQL', required: true },
      { name: 'Redis', required: false }
    ],
    applicationLink: 'https://careers.swiggy.com',
    applicationEmail: 'careers@swiggy.in',
    applicationDeadline: new Date('2026-07-30'),
    tags: ['internship', 'backend', 'startup', 'bangalore']
  },
  {
    title: 'Cybersecurity Analyst',
    company: 'TCS',
    companyLogo: 'https://logo.clearbit.com/tcs.com',
    description: 'Join TCS cybersecurity practice to protect enterprise clients from cyber threats.',
    shortDescription: 'Protect enterprises at TCS',
    type: 'full-time',
    category: 'cybersecurity',
    location: 'Pune',
    salary: { min: 700000, max: 1200000, currency: 'INR', period: 'yearly' },
    eligibility: {
      branches: ['CSE', 'IT', 'ECE', 'EEE'],
      graduationYears: [2025, 2026],
      minCGPA: 6.5
    },
    skills: [
      { name: 'Network Security', required: true },
      { name: 'Python', required: false },
      { name: 'Linux', required: true },
      { name: 'Cryptography', required: false }
    ],
    applicationLink: 'https://careers.tcs.com',
    applicationEmail: 'campus.recruitment@tcs.com',
    applicationDeadline: new Date('2026-09-15'),
    tags: ['cybersecurity', 'service-based', 'pune']
  },
  {
    title: 'Remote React Developer',
    company: 'GitLab',
    companyLogo: 'https://logo.clearbit.com/gitlab.com',
    description: 'Join GitLab\'s fully remote team and build the next generation DevOps platform.',
    shortDescription: 'Build DevOps tools at GitLab (Remote)',
    type: 'remote',
    category: 'web-dev',
    location: 'Remote',
    isRemote: true,
    salary: { min: 2000000, max: 3500000, currency: 'INR', period: 'yearly' },
    eligibility: {
      branches: ['CSE', 'IT', 'ECE', 'EEE', 'ME', 'CE'],
      graduationYears: [2025, 2026],
      minCGPA: 0
    },
    skills: [
      { name: 'React', required: true },
      { name: 'TypeScript', required: true },
      { name: 'GraphQL', required: false },
      { name: 'Ruby', required: false }
    ],
    applicationLink: 'https://about.gitlab.com/jobs',
    applicationEmail: 'recruiting@gitlab.com',
    applicationDeadline: new Date('2026-10-01'),
    tags: ['remote', 'frontend', 'devops', 'international']
  }
];

// Sample community posts
const posts = [
  {
    type: 'interview-experience',
    title: 'My Amazon SDE Interview Experience - 2026 Batch',
    content: `I recently got placed at Amazon as SDE-1. Here's my complete interview experience:

**Online Assessment (OA):**
- 2 coding questions (1 medium, 1 hard)
- Work style assessment
- Duration: 3 hours

**Technical Round 1:**
- Asked about my project in detail
- DSA: Given a binary tree, find the diameter
- Discussion about time and space complexity

**Technical Round 2:**
- System Design: Design a URL shortener
- DSA: Merge K sorted lists
- Questions about OOP concepts

**Bar Raiser Round:**
- Behavioral questions using STAR method
- Technical: Design a parking lot system

**Tips:**
1. Practice LeetCode medium/hard problems daily
2. Study System Design thoroughly
3. Prepare behavioral questions well
4. Be confident and think aloud

Resources I used: Striver SDE Sheet, NeetCode, System Design Primer`,
    company: 'Amazon',
    tags: ['amazon', 'sde', 'interview', '2026-batch', 'faang']
  },
  {
    type: 'referral-request',
    title: 'Looking for referral at Google/Microsoft for SDE role',
    content: `Hi everyone! I'm a 2025 batch CSE student from NIT Trichy with 9.1 CGPA.

**Skills:** Java, Python, System Design, AWS
**Experience:** 2 internships (startup + MNC)
**LeetCode:** 500+ problems solved, Knight badge

I'm looking for referrals at Google or Microsoft for SDE roles. Would really appreciate any help!

Resume: [Link]
LinkedIn: [Link]`,
    tags: ['referral', 'google', 'microsoft', 'sde', '2025-batch']
  },
  {
    type: 'discussion',
    title: 'Best resources for System Design preparation?',
    content: `Hey everyone! I'm preparing for SDE interviews and want to learn System Design properly.

What are the best resources for System Design preparation? I've heard about:
1. System Design Primer (GitHub)
2. Designing Data-Intensive Applications (Book)
3. Grokking the System Design Interview
4. Alex Xu's System Design books

Which ones would you recommend for a beginner? Also, any YouTube channels for System Design?`,
    tags: ['system-design', 'resources', 'discussion']
  }
];

async function seedDatabase() {
  try {
    console.log('🔄 Connecting to MongoDB...');
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // Clear existing data
    console.log('🗑️ Clearing existing data...');
    await User.deleteMany({});
    await Job.deleteMany({});
    await CommunityPost.deleteMany({});

    // Seed users
    console.log('👤 Seeding users...');
    const createdUsers = await User.create(users);
    console.log(`✅ Created ${createdUsers.length} users`);

    // Seed jobs
    console.log('💼 Seeding jobs...');
    const createdJobs = await Job.create(jobs);
    console.log(`✅ Created ${createdJobs.length} jobs`);

    // Seed community posts
    console.log('💬 Seeding community posts...');
    const postsWithAuthors = posts.map((post, index) => ({
      ...post,
      author: createdUsers[index % createdUsers.length]._id,
      upvotes: [createdUsers[(index + 1) % createdUsers.length]._id],
      views: Math.floor(Math.random() * 500) + 50
    }));
    const createdPosts = await CommunityPost.create(postsWithAuthors);
    console.log(`✅ Created ${createdPosts.length} posts`);

    // Add some applications to users
    console.log('📝 Adding sample applications...');
    createdUsers[0].applications = [
      { job: createdJobs[0]._id, status: 'interview' },
      { job: createdJobs[3]._id, status: 'applied' }
    ];
    createdUsers[0].savedJobs = [createdJobs[1]._id, createdJobs[4]._id];
    await createdUsers[0].save();

    createdUsers[1].applications = [
      { job: createdJobs[0]._id, status: 'oa' },
      { job: createdJobs[4]._id, status: 'applied' }
    ];
    await createdUsers[1].save();

    console.log('\n🎉 Database seeded successfully!');
    console.log('\n📧 Sample Login Credentials:');
    console.log('   Email: rahul@example.com');
    console.log('   Password: password123');
    console.log('\n   Email: priya@example.com');
    console.log('   Password: password123');

    process.exit(0);
  } catch (err) {
    console.error('❌ Error seeding database:', err);
    process.exit(1);
  }
}

seedDatabase();
