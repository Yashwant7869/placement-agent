/**
 * Alternative Job Sources Scraper
 * Scrapes jobs from alternative sources that might be more accessible
 * Includes RSS feeds, public APIs, and government portals
 */

const BaseScraper = require('./baseScraper');
const axios = require('axios');

class AlternativeJobsScraper extends BaseScraper {
  constructor() {
    super('Alternative Sources', {
      baseUrl: 'https://api.adzuna.com',
      enabled: true,
      priority: 'medium',
      supportedTypes: ['full-time', 'internship', 'remote'],
      rateLimit: 2000
    });
  }

  async scrape(options = {}) {
    const { 
      limit = 100 
    } = options;

    const allJobs = [];
    
    try {
      // Try multiple alternative sources
      const githubJobs = await this.scrapeGitHubJobs(limit);
      allJobs.push(...githubJobs);
      
      const adzunaJobs = await this.scrapeAdzuna(limit);
      allJobs.push(...adzunaJobs);
      
      const freshersWorld = await this.scrapeFreshersWorld(limit);
      allJobs.push(...freshersWorld);
      
    } catch (error) {
      console.error(`Alternative Sources: Error scraping:`, error.message);
    }

    const saveResults = await this.saveJobs(allJobs);

    return {
      success: allJobs.length,
      newJobs: saveResults.created,
      updatedJobs: saveResults.updated,
      failed: saveResults.errors
    };
  }

  async scrapeGitHubJobs(limit) {
    const jobs = [];
    
    try {
      console.log('🔄 Fetching jobs from GitHub Jobs (via API)...');
      
      // Note: GitHub Jobs API was deprecated, but we can use alternative GitHub-based job boards
      // For now, return empty as GitHub Jobs is no longer available
      // TODO: Integrate with GitHub's job board alternatives
      
    } catch (error) {
      console.error('GitHub Jobs: Error:', error.message);
    }
    
    return jobs;
  }

  async scrapeAdzuna(limit) {
    const jobs = [];
    
    try {
      console.log('🔄 Fetching jobs from Adzuna API...');
      
      // Adzuna has a free API - requires registration but offers 1000 calls/month free
      // https://developer.adzuna.com/
      const ADZUNA_APP_ID = process.env.ADZUNA_APP_ID || '';
      const ADZUNA_API_KEY = process.env.ADZUNA_API_KEY || '';
      
      if (!ADZUNA_APP_ID || !ADZUNA_API_KEY) {
        console.log('⚠️ Adzuna API credentials not configured. Skipping...');
        return jobs;
      }
      
      const response = await this.fetch(
        `https://api.adzuna.com/v1/api/jobs/in/search/1`,
        {
          params: {
            app_id: ADZUNA_APP_ID,
            app_key: ADZUNA_API_KEY,
            results_per_page: Math.min(limit, 50),
            what: 'software developer',
            where: 'India',
            content_type: 'application/json'
          }
        }
      );
      
      if (response.data && response.data.results) {
        response.data.results.forEach(job => {
          jobs.push({
            title: job.title,
            company: job.company.display_name,
            location: job.location.display_name,
            description: job.description,
            type: this.guessJobType(job.title, job.description),
            applicationLink: job.redirect_url,
            sourceUrl: 'https://www.adzuna.com',
            salary: job.salary_min ? {
              min: job.salary_min,
              max: job.salary_max || job.salary_min,
              currency: 'INR',
              period: 'yearly'
            } : undefined,
            tags: ['api-source'],
            isVerified: false
          });
        });
      }
      
    } catch (error) {
      console.error('Adzuna: Error:', error.message);
    }
    
    return jobs;
  }

  async scrapeFreshersWorld(limit) {
    const jobs = [];
    
    try {
      console.log('🔄 Fetching jobs from FreshersWorld...');
      
      // FreshersWorld.com often has fresher jobs
      const response = await this.fetch('https://www.freshersworld.com/jobs', {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        }
      });
      
      // Parse the HTML (implementation depends on their page structure)
      // This is a placeholder - actual implementation would need proper HTML parsing
      
    } catch (error) {
      console.error('FreshersWorld: Error:', error.message);
    }
    
    return jobs;
  }

  async scrapeRSSFeeds(limit) {
    const jobs = [];
    
    try {
      console.log('🔄 Fetching jobs from RSS feeds...');
      
      // Many job sites offer RSS feeds which are often more accessible than scraping
      const rssFeeds = [
        'https://stackoverflow.com/jobs/feed',
        'https://www.dice.com/rss',
        // Add more RSS feeds
      ];
      
      for (const feedUrl of rssFeeds) {
        try {
          const response = await this.fetch(feedUrl);
          // Parse RSS XML (would need an XML parser like xml2js)
          // This is a placeholder
        } catch (error) {
          console.error(`RSS ${feedUrl}: Error:`, error.message);
        }
      }
      
    } catch (error) {
      console.error('RSS Feeds: Error:', error.message);
    }
    
    return jobs;
  }

  guessJobType(title, description) {
    const text = `${title} ${description}`.toLowerCase();
    if (text.includes('intern')) return 'internship';
    if (text.includes('remote') || text.includes('work from home')) return 'remote';
    if (text.includes('contract') || text.includes('freelance')) return 'contract';
    return 'full-time';
  }

  getDefaultQueries() {
    return [
      'software developer fresher',
      'entry level software engineer',
      'internship developer'
    ];
  }
}

module.exports = new AlternativeJobsScraper();
