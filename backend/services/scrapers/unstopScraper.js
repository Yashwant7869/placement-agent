/**
 * Unstop (formerly Dare2Compete) Scraper
 * Scrapes competitions, hackathons, and hiring challenges from Unstop
 */

const BaseScraper = require('./baseScraper');

class UnstopScraper extends BaseScraper {
  constructor() {
    super('Unstop', {
      baseUrl: 'https://unstop.com',
      enabled: true,
      priority: 'high',
      supportedTypes: ['full-time', 'internship', 'hackathon'],
      rateLimit: 2000
    });
  }

  async scrape(options = {}) {
    const { limit = 100 } = options;
    const allJobs = [];

    try {
      // Scrape hiring challenges
      const hiringChallenges = await this.scrapeHiringChallenges(limit);
      allJobs.push(...hiringChallenges);

      // Scrape internships
      const internships = await this.scrapeInternships(limit);
      allJobs.push(...internships);

      // Scrape hackathons with job opportunities
      const hackathons = await this.scrapeHackathons(limit);
      allJobs.push(...hackathons);

    } catch (error) {
      console.error('Unstop: Error scraping:', error.message);
    }

    const saveResults = await this.saveJobs(allJobs);

    return {
      success: allJobs.length,
      newJobs: saveResults.created,
      updatedJobs: saveResults.updated,
      failed: saveResults.errors
    };
  }

  async scrapeHiringChallenges(limit) {
    const jobs = [];

    try {
      const url = `${this.baseUrl}/opportunities/competitions?category=hiring`;
      
      const response = await this.fetch(url);
      const $ = this.parseHTML(response.data);

      // Parse opportunity cards
      $('div.opportunity-card, div.card, div[class*="opportunity"]').each((index, element) => {
        if (index >= limit) return false;

        try {
          const $el = $(element);

          const title = $el.find('h2, h3, a[class*="title"]').first().text().trim();
          const company = $el.find('span[class*="company"], div[class*="organizer"]').first().text().trim();
          const deadline = $el.find('span[class*="deadline"], div[class*="date"]').first().text().trim();
          const prizes = $el.find('span[class*="prize"], div[class*="reward"]').first().text().trim();
          
          const link = $el.find('a').first().attr('href');
          const applicationLink = link ? (link.startsWith('http') ? link : `${this.baseUrl}${link}`) : '';

          if (title && company) {
            jobs.push({
              title: title.includes('Hiring') ? title : `${title} - Hiring Challenge`,
              company,
              description: `Hiring challenge by ${company}. ${prizes ? 'Prizes: ' + prizes : ''}`,
              type: 'hackathon',
              applicationDeadline: deadline || null,
              applicationLink,
              sourceUrl: url,
              tags: ['unstop', 'hiring-challenge', 'hackathon'],
              isVerified: true
            });
          }
        } catch (err) {
          // Skip
        }
      });

    } catch (error) {
      console.error('Unstop: Error fetching hiring challenges:', error.message);
    }

    return jobs;
  }

  async scrapeInternships(limit) {
    const jobs = [];

    try {
      const url = `${this.baseUrl}/opportunities/internships`;
      
      const response = await this.fetch(url);
      const $ = this.parseHTML(response.data);

      $('div.opportunity-card, div.card, div[class*="opportunity"]').each((index, element) => {
        if (index >= limit) return false;

        try {
          const $el = $(element);

          const title = $el.find('h2, h3, a[class*="title"]').first().text().trim();
          const company = $el.find('span[class*="company"], div[class*="organizer"]').first().text().trim();
          const location = $el.find('span[class*="location"]').first().text().trim();
          const stipend = $el.find('span[class*="stipend"], span[class*="salary"]').first().text().trim();
          const deadline = $el.find('span[class*="deadline"]').first().text().trim();
          
          const link = $el.find('a').first().attr('href');
          const applicationLink = link ? (link.startsWith('http') ? link : `${this.baseUrl}${link}`) : '';

          if (title && company) {
            jobs.push({
              title,
              company,
              location: location || 'India',
              description: `Internship at ${company}. ${stipend ? 'Stipend: ' + stipend : ''}`,
              type: 'internship',
              salary: stipend,
              applicationDeadline: deadline || null,
              applicationLink,
              sourceUrl: url,
              tags: ['unstop', 'internship'],
              isVerified: true
            });
          }
        } catch (err) {
          // Skip
        }
      });

    } catch (error) {
      console.error('Unstop: Error fetching internships:', error.message);
    }

    return jobs;
  }

  async scrapeHackathons(limit) {
    const jobs = [];

    try {
      const url = `${this.baseUrl}/opportunities/hackathons`;
      
      const response = await this.fetch(url);
      const $ = this.parseHTML(response.data);

      $('div.opportunity-card, div.card, div[class*="opportunity"]').each((index, element) => {
        if (index >= limit) return false;

        try {
          const $el = $(element);

          const title = $el.find('h2, h3, a[class*="title"]').first().text().trim();
          const company = $el.find('span[class*="company"], div[class*="organizer"]').first().text().trim();
          const deadline = $el.find('span[class*="deadline"]').first().text().trim();
          
          const link = $el.find('a').first().attr('href');
          const applicationLink = link ? (link.startsWith('http') ? link : `${this.baseUrl}${link}`) : '';

          if (title) {
            jobs.push({
              title,
              company: company || 'Unstop',
              description: `Hackathon: ${title}`,
              type: 'hackathon',
              applicationDeadline: deadline || null,
              applicationLink,
              sourceUrl: url,
              tags: ['unstop', 'hackathon'],
              isVerified: true
            });
          }
        } catch (err) {
          // Skip
        }
      });

    } catch (error) {
      console.error('Unstop: Error fetching hackathons:', error.message);
    }

    return jobs;
  }
}

module.exports = new UnstopScraper();
