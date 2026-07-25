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

// Jobs are intentionally not seeded. Job records must be imported from an active
// employer/portal posting through the scraper so that JD, compensation and
// eligibility are source-backed rather than demo data.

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

    // Jobs are populated by the scraper from live source postings.
    console.log('💼 Skipping demo jobs — run a scraper to import source-backed postings.');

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

    // Applications are not seeded because demo job records are never created.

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
