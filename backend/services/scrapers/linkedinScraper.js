/**
 * LinkedIn Jobs Scraper
 * Scrapes job listings from LinkedIn (public job postings)
 */

const BaseScraper = require('./baseScraper');

class LinkedInScraper extends BaseScraper {
  constructor() {
    super('LinkedIn', {
      baseUrl: 'https://www.linkedin.com/jobs',
      enabled: true,
      priority: 'high',
      supportedTypes: ['full-time', 'internship', 'remote', 'contract'],
      rateLimit: 5000 // LinkedIn is strict with rate limiting
    });
  }

  async scrape(options = {}) {
    const { 
      queries = this.getDefaultQueries(),
      location = 'India',
      limit = 50 
    } = options;

    const allJobs = [];

    for (const query of queries) {
      try {
        const jobs = await this.scrapeSearch(query, location, limit);
        allJobs.push(...jobs);
        await this.sleep(this.rateLimit);
      } catch (error) {
        console.error(`LinkedIn: Error scraping "${query}":`, error.message);
      }
    }

    const saveResults = await this.saveJobs(allJobs);

    return {
      success: allJobs.length,
      newJobs: saveResults.created,
      updatedJobs: saveResults.updated,
      failed: saveResults.errors
    };
  }

  async scrapeSearch(query, location, limit) {
    const jobs = [];

    try {
      // LinkedIn public job search URL
      const url = `${this.baseUrl}/search/?keywords=${encodeURIComponent(query)}&location=${encodeURIComponent(location)}&f_JT=F&f_E=2%2C3`;
      
      const response = await this.fetch(url, {
        headers: {
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.5',
          'Cache-Control': 'no-cache'
        }
      });

      const $ = this.parseHTML(response.data);

      // Parse LinkedIn job cards
      $('div.base-card, li.result-card, div.job-search-card').each((index, element) => {
        if (index >= limit) return false;

        try {
          const $el = $(element);

          const title = $el.find('h3.base-search-card__title, h3.result-card__title').first().text().trim();
          const company = $el.find('h4.base-search-card__subtitle a, h4.result-card__subtitle').first().text().trim();
          const location = $el.find('span.job-search-card__location, span.result-card__location').first().text().trim();
          const postedDate = $el.find('time').first().attr('datetime') || $el.find('time').first().text().trim();
          
          // Get application link
          const link = $el.find('a.base-card__full-link, a.result-card__full-card-link').first().attr('href');
          const applicationLink = link ? link.split('?')[0] : '';

          // Company logo
          const logo = $el.find('img.artdeco-entity-image, img.result-card__logo').first().attr('src') || '';

          if (title && company) {
            jobs.push({
              title,
              company,
              companyLogo: logo,
              location: location || 'India',
              description: `${title} position at ${company} in ${location || 'India'}`,
              type: this.guessJobType(query, title),
              applicationLink: applicationLink || `https://www.linkedin.com/jobs/search/?keywords=${encodeURIComponent(title + ' ' + company)}`,
              sourceUrl: url,
              tags: this.extractTags(title, query),
              isVerified: false
            });
          }
        } catch (err) {
          // Skip individual parsing errors
        }
      });

    } catch (error) {
      console.error(`LinkedIn: Error fetching "${query}":`, error.message);
    }

    return jobs;
  }

  guessJobType(query, title) {
    const text = `${query} ${title}`.toLowerCase();
    if (text.includes('intern')) return 'internship';
    if (text.includes('remote')) return 'remote';
    if (text.includes('contract')) return 'contract';
    return 'full-time';
  }

  extractTags(title, query) {
    const tags = [];
    const text = `${title} ${query}`.toLowerCase();

    if (text.includes('fresher') || text.includes('entry level')) tags.push('fresher');
    if (text.includes('remote')) tags.push('remote');
    if (text.includes('hybrid')) tags.push('hybrid');
    if (text.includes('urgent')) tags.push('urgent');

    return tags;
  }

  getDefaultQueries() {
    return [
      'software engineer fresher',
      'software developer entry level',
      'SDE 1',
      'frontend developer fresher',
      'backend developer fresher',
      'full stack developer',
      'data analyst fresher',
      'data scientist entry level',
      'machine learning engineer',
      'devops engineer fresher',
      'internship software engineering',
      'internship data science'
    ];
  }
}

module.exports = new LinkedInScraper();
