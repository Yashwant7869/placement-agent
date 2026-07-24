/**
 * GeeksforGeeks Jobs Scraper
 * Scrapes job listings from GeeksforGeeks Jobs portal
 */

const BaseScraper = require('./baseScraper');

class GeeksforGeeksScraper extends BaseScraper {
  constructor() {
    super('GeeksforGeeks', {
      baseUrl: 'https://practice.geeksforgeeks.org/jobs',
      enabled: true,
      priority: 'medium',
      supportedTypes: ['full-time', 'internship'],
      rateLimit: 2000
    });
  }

  async scrape(options = {}) {
    const { limit = 100 } = options;
    const allJobs = [];

    try {
      // Scrape job listings
      const jobs = await this.scrapeJobs(limit);
      allJobs.push(...jobs);

      // Scrape internship listings
      const internships = await this.scrapeInternships(limit);
      allJobs.push(...internships);

    } catch (error) {
      console.error('GeeksforGeeks: Error scraping:', error.message);
    }

    const saveResults = await this.saveJobs(allJobs);

    return {
      success: allJobs.length,
      newJobs: saveResults.created,
      updatedJobs: saveResults.updated,
      failed: saveResults.errors
    };
  }

  async scrapeJobs(limit) {
    const jobs = [];

    try {
      const url = `${this.baseUrl}?category=job`;
      
      const response = await this.fetch(url);
      const $ = this.parseHTML(response.data);

      // Parse job cards
      $('div.job_card, div[class*="job-listing"], div[class*="jobCard"]').each((index, element) => {
        if (index >= limit) return false;

        try {
          const $el = $(element);

          const title = $el.find('h2, h3, a[class*="title"]').first().text().trim();
          const company = $el.find('span[class*="company"], div[class*="company"]').first().text().trim();
          const location = $el.find('span[class*="location"]').first().text().trim();
          const experience = $el.find('span[class*="experience"]').first().text().trim();
          const salary = $el.find('span[class*="salary"], span[class*="package"]').first().text().trim();
          const skills = $el.find('span[class*="skill"], div[class*="skill"]').map((i, el) => $(el).text().trim()).get();
          const deadline = $el.find('span[class*="deadline"], span[class*="date"]').first().text().trim();

          const link = $el.find('a').first().attr('href');
          const applicationLink = link ? (link.startsWith('http') ? link : `https://practice.geeksforgeeks.org${link}`) : '';

          if (title && company) {
            jobs.push({
              title,
              company,
              location: location || 'India',
              description: `${title} at ${company}. ${experience ? 'Experience: ' + experience : 'Fresher position'}`,
              type: 'full-time',
              salary: salary,
              skills: skills.map(s => ({ name: s, required: false })),
              applicationDeadline: deadline || null,
              applicationLink,
              sourceUrl: url,
              tags: ['geeksforgeeks', 'fresher', ...skills.slice(0, 3)],
              isVerified: true
            });
          }
        } catch (err) {
          // Skip
        }
      });

    } catch (error) {
      console.error('GeeksforGeeks: Error fetching jobs:', error.message);
    }

    return jobs;
  }

  async scrapeInternships(limit) {
    const jobs = [];

    try {
      const url = `${this.baseUrl}?category=internship`;
      
      const response = await this.fetch(url);
      const $ = this.parseHTML(response.data);

      $('div.job_card, div[class*="job-listing"], div[class*="internship"]').each((index, element) => {
        if (index >= limit) return false;

        try {
          const $el = $(element);

          const title = $el.find('h2, h3, a[class*="title"]').first().text().trim();
          const company = $el.find('span[class*="company"], div[class*="company"]').first().text().trim();
          const location = $el.find('span[class*="location"]').first().text().trim();
          const stipend = $el.find('span[class*="stipend"], span[class*="salary"]').first().text().trim();
          const duration = $el.find('span[class*="duration"]').first().text().trim();

          const link = $el.find('a').first().attr('href');
          const applicationLink = link ? (link.startsWith('http') ? link : `https://practice.geeksforgeeks.org${link}`) : '';

          if (title && company) {
            jobs.push({
              title,
              company,
              location: location || 'Work from Home',
              description: `Internship: ${title} at ${company}. Duration: ${duration}. Stipend: ${stipend}`,
              type: 'internship',
              salary: stipend,
              applicationLink,
              sourceUrl: url,
              tags: ['geeksforgeeks', 'internship'],
              isVerified: true
            });
          }
        } catch (err) {
          // Skip
        }
      });

    } catch (error) {
      console.error('GeeksforGeeks: Error fetching internships:', error.message);
    }

    return jobs;
  }
}

module.exports = new GeeksforGeeksScraper();
