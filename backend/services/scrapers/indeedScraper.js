/**
 * Indeed Scraper
 * Scrapes job listings from Indeed India
 */

const BaseScraper = require('./baseScraper');

class IndeedScraper extends BaseScraper {
  constructor() {
    super('Indeed', {
      baseUrl: 'https://in.indeed.com',
      enabled: true,
      priority: 'medium',
      supportedTypes: ['full-time', 'internship', 'remote', 'contract'],
      rateLimit: 3000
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
        console.error(`Indeed: Error scraping "${query}":`, error.message);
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
    const maxPages = 3; // Limit pages to avoid rate limiting

    for (let page = 0; page < maxPages; page++) {
      try {
        const start = page * 10;
        const url = `${this.baseUrl}/jobs?q=${encodeURIComponent(query)}&l=${encodeURIComponent(location)}&start=${start}`;
        
        const response = await this.fetch(url);
        const $ = this.parseHTML(response.data);

        $('div.job_seen_beacon, div.jobsearch-ResultsList div.result, div.cardOutline').each((index, element) => {
          if (jobs.length >= limit) return false;

          try {
            const $el = $(element);

            const title = $el.find('h2.jobTitle a, a[data-jk] span, h2.jobTitle span').first().text().trim();
            const company = $el.find('span.companyName, span[data-testid="company-name"]').first().text().trim();
            const location = $el.find('div.companyLocation, div[data-testid="text-location"]').first().text().trim();
            const salary = $el.find('div.salary-snippet, div.metadata.salary-snippet-container').first().text().trim();
            const description = $el.find('div.job-snippet, table.jobCardShelfContainer').first().text().trim();
            const postedDate = $el.find('span.date, span.new').first().text().trim();

            // Application link
            const link = $el.find('h2.jobTitle a, a[data-jk]').first().attr('href');
            const applicationLink = link ? (link.startsWith('http') ? link : `${this.baseUrl}${link}`) : '';

            if (title && company) {
              jobs.push({
                title,
                company,
                location: location || 'India',
                description: description || `${title} at ${company}`,
                type: this.guessJobType(title, query),
                salary: salary,
                applicationLink,
                sourceUrl: url,
                tags: this.extractTags(title, description, salary),
                isVerified: false
              });
            }
          } catch (err) {
            // Skip
          }
        });

        // Check for next page
        const hasNextPage = $('a[data-testid="pagination-page-next"], a[aria-label="Next Page"]').length > 0;
        if (!hasNextPage || jobs.length >= limit) break;

        await this.sleep(this.rateLimit);
      } catch (error) {
        console.error(`Indeed: Error on page ${page}:`, error.message);
        break;
      }
    }

    return jobs;
  }

  guessJobType(title, query) {
    const text = `${title} ${query}`.toLowerCase();
    if (text.includes('intern')) return 'internship';
    if (text.includes('remote') || text.includes('work from home')) return 'remote';
    if (text.includes('contract') || text.includes('freelance')) return 'contract';
    return 'full-time';
  }

  extractTags(title, description, salary) {
    const tags = [];
    const text = `${title} ${description}`.toLowerCase();

    if (text.includes('fresher') || text.includes('entry level')) tags.push('fresher');
    if (text.includes('remote') || text.includes('wfh')) tags.push('remote');
    if (text.includes('walk-in')) tags.push('walk-in');
    if (text.includes('urgent')) tags.push('urgent');
    if (salary && salary.includes('₹')) tags.push('salary-disclosed');

    return tags;
  }

  getDefaultQueries() {
    return [
      'software developer fresher',
      'software engineer entry level',
      'data analyst fresher',
      'web developer fresher',
      'python developer fresher',
      'java developer fresher',
      'internship software development',
      'internship data science',
      'remote developer'
    ];
  }
}

module.exports = new IndeedScraper();
