# 🕷️ Job Scrapers

This directory contains all the job scrapers used by PlacementAI to collect job listings from various sources.

## 📦 Registered Scrapers

| # | Scraper | Source | Type | Priority |
|---|---------|--------|------|----------|
| 1 | **Google Jobs** | Google Search Jobs | Full-time, Internship, Remote | High |
| 2 | **Naukri** | Naukri.com | Full-time, Internship | High |
| 3 | **LinkedIn** | LinkedIn Jobs | Full-time, Internship, Remote | High |
| 4 | **Internshala** | Internshala.com | Internship, Full-time | High |
| 5 | **Indeed** | Indeed India | Full-time, Internship, Remote | Medium |
| 6 | **Unstop** | Unstop (Dare2Compete) | Hiring Challenges, Hackathons | High |
| 7 | **Company Pages** | 24+ Company Career Pages | Full-time, Internship | High |
| 8 | **GeeksforGeeks** | GFG Jobs | Full-time, Internship | Medium |
| 9 | **Wellfound** | Wellfound (AngelList) | Startup Jobs, Remote | Medium |

## 🏢 Company Career Pages Scraped

The Company Pages scraper covers **24+ major companies**:

### FAANG/MAANG
- Google
- Microsoft
- Amazon
- Meta (Facebook)
- Apple
- Netflix

### Indian Startups (Unicorns)
- Flipkart
- Swiggy
- Zomato
- Razorpay
- PhonePe
- Paytm

### IT Services (Indian MNCs)
- TCS
- Infosys
- Wipro
- HCL Technologies
- Cognizant
- Accenture

### Global Tech
- Adobe
- Salesforce
- Uber

### Investment Banks
- Goldman Sachs
- Morgan Stanley
- JP Morgan

## 🔄 Scraping Schedule

| Task | Schedule | Description |
|------|----------|-------------|
| Full Scrape | Every 6 hours | Runs all scrapers |
| Cleanup | Daily at midnight | Removes expired jobs |
| Manual Trigger | On demand | Admin can trigger anytime |

## 📡 API Endpoints

### Public
- `GET /api/scraper/search?q=react` - Search jobs
- `GET /api/scraper/recent` - Get recent jobs
- `GET /api/scraper/source/:source` - Get jobs by source

### Protected (Authenticated)
- `GET /api/scraper` - Get all scrapers
- `GET /api/scraper/stats` - Get scraping stats
- `GET /api/scraper/trends` - Get hiring trends

### Admin Only
- `POST /api/scraper/run` - Run all scrapers
- `POST /api/scraper/run/:name` - Run specific scraper
- `POST /api/scraper/manual` - Add manual job
- `POST /api/scraper/import` - Bulk import jobs
- `POST /api/scraper/cleanup` - Cleanup expired jobs

## 🛠️ Adding a New Scraper

1. Create a new file in this directory (e.g., `newScraper.js`)

2. Extend the `BaseScraper` class:

```javascript
const BaseScraper = require('./baseScraper');

class NewScraper extends BaseScraper {
  constructor() {
    super('New Source', {
      baseUrl: 'https://example.com',
      enabled: true,
      priority: 'medium',
      supportedTypes: ['full-time', 'internship'],
      rateLimit: 2000
    });
  }

  async scrape(options = {}) {
    const { limit = 100 } = options;
    const jobs = [];
    
    // Your scraping logic here
    // ...
    
    const saveResults = await this.saveJobs(jobs);
    return {
      success: jobs.length,
      newJobs: saveResults.created,
      updatedJobs: saveResults.updated,
      failed: saveResults.errors
    };
  }
}

module.exports = new NewScraper();
```

3. Register the scraper in `jobScraper.js`:

```javascript
const newScraper = require('./scrapers/newScraper');
scraperManager.register('New Source', newScraper);
```

## ⚙️ Configuration

### Rate Limiting
Each scraper has its own rate limit to avoid being blocked:
- Google Jobs: 2000ms between requests
- LinkedIn: 5000ms (strict)
- Naukri: 3000ms
- Internshala: 2000ms
- Indeed: 3000ms

### Retry Logic
- Max retries: 3 (configurable per scraper)
- Exponential backoff on failures
- Logs errors but continues with other scrapers

### Data Validation & Contact Discovery
All scraped jobs go through validation and enrichment:
- Title and company are required
- Minimum length checks
- Duplicate detection
- Data normalization
- Email extraction from the hiring post
- Public company-page discovery for additional HR, recruiter, CEO, CTO, manager and general contact emails when available

## 📊 Output Format

All scrapers normalize data to this format:

```json
{
  "title": "Software Developer",
  "company": "Google",
  "companyLogo": "https://logo.clearbit.com/google.com",
  "description": "Job description...",
  "type": "full-time",
  "category": "sde",
  "location": "Bangalore",
  "isRemote": false,
  "salary": {
    "min": 2500000,
    "max": 4500000,
    "currency": "INR",
    "period": "yearly"
  },
  "eligibility": {
    "branches": ["CSE", "IT"],
    "graduationYears": [2025, 2026],
    "minCGPA": 7.0
  },
  "skills": [
    { "name": "Java", "required": true },
    { "name": "Python", "required": false }
  ],
  "applicationLink": "https://...",
  "applicationEmail": "careers@company.com",
  "contactEmails": [
    {
      "email": "careers@company.com",
      "role": "Hiring / HR",
      "sourceType": "job-post",
      "confidence": "high"
    },
    {
      "email": "cto@company.com",
      "role": "CTO",
      "sourceType": "company-site",
      "confidence": "medium"
    }
  ],
  "source": {
    "platform": "Google Jobs",
    "url": "https://...",
    "scrapedAt": "2024-01-01T00:00:00.000Z"
  },
  "tags": ["fresher", "bangalore"],
  "isActive": true,
  "isVerified": false
}
```

## ⚠️ Important Notes

1. **Rate Limiting**: Be respectful with scraping. Don't set rate limits too low.

2. **Terms of Service**: Some websites may prohibit scraping. Always check and comply with their ToS.

3. **Data Quality**: The success of the platform depends on data quality. Always validate and clean scraped data.

4. **Error Handling**: Scrapers should gracefully handle errors and continue with remaining items.

5. **Updates**: Website structures change frequently. Scrapers may need periodic updates.

## 🔧 Troubleshooting

### Scraper not returning results
- Check if the website structure has changed
- Verify rate limiting isn't causing blocks
- Check for CAPTCHA or anti-bot measures

### Jobs not saving
- Verify MongoDB connection
- Check data validation rules
- Look for duplicate detection conflicts

### High error rates
- Increase rate limit between requests
- Check for IP blocking
- Consider using proxy rotation
