/**
 * Wellfound (AngelList) Scraper
 * Scrapes startup job listings from Wellfound
 */

const BaseScraper = require('./baseScraper');

class WellfoundScraper extends BaseScraper {
  constructor() {
    super('Wellfound', {
      baseUrl: 'https://wellfound.com',
      enabled: true,
      priority: 'medium',
      supportedTypes: ['full-time', 'internship', 'remote', 'contract'],
      rateLimit: 3000
    });
  }

  async scrape(options = {}) {
    const { limit = 100 } = options;
    const allJobs = [];

    try {
      // Scrape startup jobs
      const jobs = await this.scrapeStartupJobs(limit);
      allJobs.push(...jobs);

      // Scrape remote jobs
      const remoteJobs = await this.scrapeRemoteJobs(limit);
      allJobs.push(...remoteJobs);

    } catch (error) {
      console.error('Wellfound: Error scraping:', error.message);
    }

    const saveResults = await this.saveJobs(allJobs);

    return {
      success: allJobs.length,
      newJobs: saveResults.created,
      updatedJobs: saveResults.updated,
      failed: saveResults.errors
    };
  }

  async scrapeStartupJobs(limit) {
    const jobs = [];

    try {
      const url = `${this.baseUrl}/startups/l/india`;
      
      const response = await this.fetch(url);
      const $ = this.parseHTML(response.data);

      // Parse job cards
      $('div[class*="job"], div[class*="StartupJob"], div[class*="styles_job"]').each((index, element) => {
        if (index >= limit) return false;

        try {
          const $el = $(element);

          const title = $el.find('h2, h3, a[class*="title"], div[class*="title"]').first().text().trim();
          const company = $el.find('div[class*="company"], h4, span[class*="startup"]').first().text().trim();
          const location = $el.find('div[class*="location"], span[class*="location"]').first().text().trim();
          const salary = $el.find('div[class*="salary"], span[class*="compensation"]').first().text().trim();
          const skills = $el.find('span[class*="skill"], div[class*="tag"]').map((i, el) => $(el).text().trim()).get();

          const link = $el.find('a').first().attr('href');
          const applicationLink = link ? (link.startsWith('http') ? link : `${this.baseUrl}${link}`) : '';

          if (title && company) {
            jobs.push({
              title,
              company,
              location: location || 'India',
              description: `${title} at ${company} (Startup)`,
              type: 'full-time',
              salary: salary,
              skills: skills.map(s => ({ name: s, required: false })),
              applicationLink,
              sourceUrl: url,
              tags: ['wellfound', 'startup', ...skills.slice(0, 3)],
              isVerified: false
            });
          }
        } catch (err) {
          // Skip
        }
      });

    } catch (error) {
      console.error('Wellfound: Error fetching startup jobs:', error.message);
    }

    return jobs;
  }

  async scrapeRemoteJobs(limit) {
    const jobs = [];

    try {
      const url = `${this.baseUrl}/remote/india`;
      
      const response = await this.fetch(url);
      const $ = this.parseHTML(response.data);

      $('div[class*="job"], div[class*="Job"]').each((index, element) => {
        if (index >= limit) return false;

        try {
          const $el = $(element);

          const title = $el.find('h2, h3, a[class*="title"]').first().text().trim();
          const company = $el.find('div[class*="company"], h4').first().text().trim();
          const salary = $el.find('div[class*="salary"], span[class*="compensation"]').first().text().trim();

          const link = $el.find('a').first().attr('href');
          const applicationLink = link ? (link.startsWith('http') ? link : `${this.baseUrl}${link}`) : '';

          if (title && company) {
            jobs.push({
              title,
              company,
              location: 'Remote',
              description: `Remote position: ${title} at ${company}`,
              type: 'remote',
              isRemote: true,
              salary: salary,
              applicationLink,
              sourceUrl: url,
              tags: ['wellfound', 'remote', 'startup'],
              isVerified: false
            });
          }
        } catch (err) {
          // Skip
        }
      });

    } catch (error) {
      console.error('Wellfound: Error fetching remote jobs:', error.message);
    }

    return jobs;
  }
}

module.exports = new WellfoundScraper();
