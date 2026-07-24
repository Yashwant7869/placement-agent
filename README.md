# 🚀 PlacementAI - AI-Powered Placement Agent

A complete AI-powered placement platform for students built with the MERN stack (MongoDB, Express, React, Node.js) and **Google Gemini AI**.

## 🌟 Features

### 📢 Job Discovery
- **Off-campus hiring** opportunities
- **Internship** listings
- **Hackathon** notifications
- **Referral opportunities**
- **Batch-wise & Branch-wise** filtering
- **Remote jobs** and **Government internships**
- **AI-powered job matching** based on your profile
- **Public contact discovery** for scraped jobs (HR, recruiters, CEO, CTO, managers and other emails found in job/company pages)

### 🤖 AI Agent (Powered by Google Gemini)
- Automatically scans company career pages
- Detects new hiring opportunities
- Checks eligibility automatically
- Resume matching with jobs
- Missing skills identification
- Personalized email drafts
- Follow-up email suggestions
- Career coaching advice
- Salary negotiation tips

### 📄 Resume Intelligence (Gemini AI)
- ATS (Applicant Tracking System) score
- AI-powered resume improvement suggestions
- Multiple resume versions (SDE, Data, IoT, Cyber)
- Auto resume selection based on job type
- **Cover letter generation**
- **LinkedIn profile optimization**
- **Portfolio review**

### 📧 Email Automation (Gemini AI)
- AI-generated email drafts
- **Multiple email variations**
- **Email improvement suggestions**
- Application emails
- Follow-up emails
- Thank you emails
- Email tracking (sent, scheduled, draft)
- Follow-up reminders

### 🎯 Interview Prep (Gemini AI)
- Company-specific OA patterns
- Previous interview questions
- LeetCode problem lists
- HR questions with tips
- **AI mock interviews**
- **Career advice**
- **Salary negotiation tips**

### 📊 Dashboard
- Application tracking pipeline
- Status tracking (Applied → OA → Interview → HR → Offer)
- Upcoming deadlines
- Daily challenges
- Activity feed

### 🔔 Smart Notifications
- New hiring alerts
- Deadline reminders
- OA schedule notifications
- Interview reminders
- Real-time Socket.IO notifications

### 👥 Community
- Share interview experiences
- Request referrals
- Resume reviews
- Placement discussions
- Upvote/Downvote system
- Comments

### 📈 Analytics
- Hiring trends
- Salary insights
- Skills in demand
- Competition analysis
- Company hiring data

### 🏆 Gamification
- Placement streak tracking
- Daily challenges
- Points and levels
- Badges and achievements
- Leaderboard

## 🛠️ Tech Stack

### Backend
- **Node.js** - Runtime environment
- **Express.js** - Web framework
- **MongoDB** - Database
- **Mongoose** - ODM
- **JWT** - Authentication
- **Socket.IO** - Real-time communication
- **Nodemailer** - Email service
- **Node-cron** - Scheduled tasks
- **Axios & Cheerio** - Web scraping
- **Google Gemini AI** - AI features

### Job Scraping Sources (9 Scrapers)
- **Google Jobs** - Direct from Google Search
- **Naukri.com** - India's #1 job portal
- **LinkedIn** - Professional network jobs
- **Internshala** - Internships & fresher jobs
- **Indeed** - Global job search
- **Unstop** - Hackathons & competitions
- **Company Pages** - 24+ company career pages
- **GeeksforGeeks** - Tech jobs portal
- **Wellfound** - Startup jobs (AngelList)

### Frontend
- **React 18** - UI library
- **React Router** - Navigation
- **Tailwind CSS** - Styling
- **Axios** - HTTP client
- **Socket.IO Client** - Real-time updates
- **Heroicons** - Icons
- **React Hot Toast** - Notifications
- **Chart.js** - Data visualization

## 🕷️ Job Scraping System

PlacementAI includes a comprehensive job scraping system that collects listings from **9+ sources**:

### Data Sources

| Source | Type | Priority |
|--------|------|----------|
| Google Jobs | Full-time, Internship, Remote | High |
| Naukri.com | Full-time, Internship | High |
| LinkedIn | Full-time, Internship, Remote | High |
| Internshala | Internship, Full-time | High |
| Indeed India | Full-time, Internship, Remote | Medium |
| Unstop | Hiring Challenges, Hackathons | High |
| Company Pages | Direct from 24+ companies | High |
| GeeksforGeeks | Tech jobs | Medium |
| Wellfound | Startup jobs | Medium |

### Company Career Pages (24+ Companies)

**FAANG:** Google, Microsoft, Amazon, Meta, Apple, Netflix

**Indian Unicorns:** Flipkart, Swiggy, Zomato, Razorpay, PhonePe, Paytm

**IT Services:** TCS, Infosys, Wipro, HCL, Cognizant, Accenture

**Global Tech:** Adobe, Salesforce, Uber

**Finance:** Goldman Sachs, Morgan Stanley, JP Morgan

### Scraping Schedule
- **Full Scrape:** Every 6 hours (all sources)
- **Cleanup:** Daily at midnight (remove expired)
- **Manual:** Admin can trigger anytime

See [backend/services/scrapers/README.md](backend/services/scrapers/README.md) for detailed documentation.

## 🤖 AI Features (Google Gemini)

This platform uses **Google Gemini API** for all AI-powered features:

1. **Resume Analysis** - Detailed ATS scoring with improvement suggestions
2. **Email Generation** - Professional email drafts with multiple variations
3. **Interview Prep** - Company-specific questions and mock interviews
4. **Career Coaching** - Personalized career advice
5. **Salary Negotiation** - Market data and negotiation strategies
6. **LinkedIn Optimization** - Profile improvement suggestions
7. **Cover Letter Generation** - Tailored cover letters for each job
8. **Portfolio Review** - Design and content feedback

### Why Gemini?
- **Fast responses** - Gemini 1.5 Flash for quick operations
- **Better context handling** - Large context window
- **Cost-effective** - Generous free tier
- **JSON mode** - Structured responses for consistent data

## 📁 Project Structure

```
placement-agent/
├── backend/
│   ├── config/
│   ├── controllers/
│   │   ├── authController.js
│   │   ├── jobController.js
│   │   ├── resumeController.js    # Gemini AI integration
│   │   ├── emailController.js     # Gemini AI integration
│   │   ├── dashboardController.js
│   │   ├── communityController.js
│   │   ├── interviewController.js # Gemini AI integration
│   │   ├── analyticsController.js
│   │   └── notificationController.js
│   ├── middleware/
│   │   ├── auth.js
│   │   └── errorHandler.js
│   ├── models/
│   │   ├── User.js
│   │   ├── Job.js
│   │   ├── Community.js
│   │   ├── Email.js
│   │   └── Notification.js
│   ├── routes/
│   │   ├── auth.js
│   │   ├── jobs.js
│   │   ├── resume.js
│   │   ├── email.js
│   │   ├── dashboard.js
│   │   ├── community.js
│   │   ├── interview.js
│   │   ├── analytics.js
│   │   └── notifications.js
│   ├── services/
│   │   ├── geminiAI.js           # Gemini AI service
│   │   ├── jobScraper.js
│   │   └── notificationService.js
│   ├── seeders/
│   │   └── seed.js
│   ├── .env
│   ├── package.json
│   └── server.js
├── frontend/
│   ├── public/
│   │   └── index.html
│   ├── src/
│   │   ├── components/
│   │   │   └── common/
│   │   │       ├── Navbar.js
│   │   │       ├── Sidebar.js
│   │   │       └── Footer.js
│   │   ├── context/
│   │   │   ├── AuthContext.js
│   │   │   └── SocketContext.js
│   │   ├── pages/
│   │   │   ├── Landing.js
│   │   │   ├── Login.js
│   │   │   ├── Register.js
│   │   │   ├── Dashboard.js
│   │   │   ├── Jobs.js
│   │   │   ├── JobDetail.js
│   │   │   ├── Resume.js
│   │   │   ├── EmailAutomation.js
│   │   │   ├── InterviewPrep.js
│   │   │   ├── Community.js
│   │   │   ├── Analytics.js
│   │   │   ├── Profile.js
│   │   │   └── NotFound.js
│   │   ├── services/
│   │   │   └── api.js
│   │   ├── App.js
│   │   ├── index.js
│   │   └── index.css
│   ├── tailwind.config.js
│   └── package.json
├── package.json
└── README.md
```

## 🚀 Getting Started

### Prerequisites
- Node.js (v16 or higher)
- MongoDB (local or Atlas)
- npm or yarn
- **Google Gemini API Key** (free at https://aistudio.google.com/app/apikey)

### Installation

1. **Clone the repository**
```bash
git clone <repository-url>
cd placement-agent
```

2. **Install dependencies**
```bash
npm run install-all
```

3. **Configure environment variables**

Edit `backend/.env`:
```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://localhost:27017/placement-agent
JWT_SECRET=your-super-secret-jwt-key

# Get your free API key from: https://aistudio.google.com/app/apikey
GEMINI_API_KEY=your-gemini-api-key-here

SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password
CLIENT_URL=http://localhost:3000
```

4. **Seed the database (optional)**
```bash
cd backend
npm run seed
```

5. **Start the application**
```bash
# From root directory
npm start
```

This will start both backend (port 5000) and frontend (port 3000).

### Sample Login Credentials
After seeding the database:
- **Email:** rahul@example.com
- **Password:** password123

Or:
- **Email:** priya@example.com
- **Password:** password123

## 📡 API Endpoints

### Authentication
- `POST /api/auth/register` - Register user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user
- `PUT /api/auth/profile` - Update profile
- `PUT /api/auth/password` - Update password
- `POST /api/auth/save-job/:jobId` - Save/Unsave job
- `POST /api/auth/apply/:jobId` - Apply to job
- `PUT /api/auth/application/:jobId` - Update application status

### Jobs
- `GET /api/jobs` - Get all jobs (with filters)
- `GET /api/jobs/:id` - Get single job
- `GET /api/jobs/recommended` - Get recommended jobs
- `GET /api/jobs/trending` - Get trending jobs
- `GET /api/jobs/deadlines` - Get upcoming deadlines
- `GET /api/jobs/companies` - Get companies hiring

### Scraper & Contact Discovery
- `POST /api/scraper/run` - Start scraping latest jobs
- `POST /api/scraper/enrich-emails` - Find public contact emails for scraped jobs (HR, recruiter, CEO, CTO, manager, etc.)
- `GET /api/scraper/recent` - Get recently scraped jobs

### Resume (Gemini AI Powered)
- `POST /api/resume/upload` - Upload resume
- `GET /api/resume` - Get all resumes
- `PUT /api/resume/:id/activate` - Set active resume
- `POST /api/resume/analyze/:id` - **AI: Analyze resume**
- `POST /api/resume/improve` - **AI: Get improvement suggestions**
- `POST /api/resume/auto-select/:jobId` - Auto-select best resume
- `POST /api/resume/cover-letter/:jobId` - **AI: Generate cover letter**
- `GET /api/resume/linkedin-optimize` - **AI: LinkedIn optimization**
- `POST /api/resume/portfolio-review` - **AI: Portfolio review**

### Email (Gemini AI Powered)
- `GET /api/email` - Get all emails
- `POST /api/email/draft` - **AI: Generate email draft**
- `POST /api/email/variations` - **AI: Generate multiple variations**
- `POST /api/email/improve/:id` - **AI: Improve existing email**
- `PUT /api/email/:id` - Update email
- `POST /api/email/:id/send` - Send email
- `POST /api/email/:id/follow-up` - Set follow-up reminder

### Dashboard
- `GET /api/dashboard` - Get dashboard overview
- `GET /api/dashboard/pipeline` - Get application pipeline
- `GET /api/dashboard/challenges` - Get daily challenges
- `GET /api/dashboard/leaderboard` - Get leaderboard

### Community
- `GET /api/community` - Get all posts
- `POST /api/community` - Create post
- `POST /api/community/:id/vote` - Vote on post
- `POST /api/community/:id/comment` - Add comment

### Interview (Gemini AI Powered)
- `GET /api/interview/:jobId` - Get interview prep
- `POST /api/interview/mock` - **AI: Start mock interview**
- `GET /api/interview/company/:company` - Get company resources
- `POST /api/interview/career-advice` - **AI: Get career advice**
- `POST /api/interview/salary-negotiation` - **AI: Salary negotiation tips**

### Analytics
- `GET /api/analytics/trends` - Get hiring trends
- `GET /api/analytics/salary` - Get salary insights
- `GET /api/analytics/skills` - Get skills in demand
- `GET /api/analytics/competition` - Get competition data
- `GET /api/analytics/companies` - Get companies analytics

### Notifications
- `GET /api/notifications` - Get notifications
- `PUT /api/notifications/:id/read` - Mark as read
- `PUT /api/notifications/read-all` - Mark all as read

## 💰 Revenue Model

### Free Plan
- Basic job listings
- Limited AI recommendations (5/day)
- Community access

### Premium Plan (₹199-499/month)
- Unlimited AI recommendations
- Resume analysis & improvement
- Mock interviews
- Email automation
- Priority notifications
- Company analytics

### Additional Services
- Resume review service
- Mock interview sessions
- College placement dashboard
- Recruiter subscriptions

## 🔒 Important Notes

1. **Data Quality:** The success of this platform depends on data quality. Jobs should be relevant and detected within 10-15 minutes.

2. **Automation Compliance:** Full automatic apply is NOT a core feature due to:
   - Company automation restrictions
   - CAPTCHA protections
   - Terms of Service limitations
   
   Instead, use:
   - Official APIs where available
   - Intelligent autofill with user-approved submission

3. **Gemini API:** Get your free API key from https://aistudio.google.com/app/apikey
   - Free tier includes generous limits
   - AI features gracefully degrade to fallback responses if API is unavailable

## 🤝 Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License.

## 🙏 Acknowledgments

- Google Gemini AI for powering the AI features
- React team for the amazing framework
- Tailwind CSS for the utility-first CSS framework
- MongoDB for the flexible database
- All the open-source contributors

---

**Built with ❤️ for students by students**
