/**
 * Naukri.com Scraper
 * Scrapes job listings from Naukri.com
 */

const BaseScraper = require('./baseScraper');

class NaukriScraper extends BaseScraper {
  constructor() {
    super('Naukri', {
      baseUrl: 'https://www.naukri.com',
      enabled: true,
      priority: 'high',
      supportedTypes: ['full-time', 'internship', 'remote'],
      rateLimit: 3000
    });
  }

  async scrape(options = {}) {
    const { 
      categories = this.getDefaultCategories(),
      limit = 100 
    } = options;

    const allJobs = [];

    for (const category of categories) {
      try {
        const jobs = await this.scrapeCategory(category, limit);
        allJobs.push(...jobs);
        await this.sleep(this.rateLimit);
      } catch (error) {
        console.error(`Naukri: Error scraping "${category.query}":`, error.message);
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

  async scrapeCategory(category, limit) {
    const jobs = [];
    const maxPages = Math.ceil(limit / 20);

    for (let page = 1; page <= maxPages; page++) {
      try {
        const url = `${this.baseUrl}/${category.query}-jobs${page > 1 ? `-${page}` : ''}`;
        
        const response = await this.fetch(url, {
          headers: {
            'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
            'Accept-Language': 'en-US,en;q=0.5'
          }
        });

        const $ = this.parseHTML(response.data);

        // Parse Naukri job cards
        $('article.jobTuple, div.jobTupleBox, div[data-job-id]').each((index, element) => {
          try {
            const $el = $(element);

            const title = $el.find('a.title, h2 a, a[class*="title"]').first().text().trim();
            const company = $el.find('a.subTitle, a[class*="company"], h4 a').first().text().trim();
            const location = $el.find('li.location, span[class*="location"]').first().text().trim();
            const experience = $el.find('li.experience, span[class*="experience"]').first().text().trim();
            const salary = $el.find('li.salary, span[class*="salary"]').first().text().trim();
            const description = $el.find('div.job-description, span[class*="description"]').first().text().trim();
            const postedDate = $el.find('span.postDate, span[class*="date"]').first().text().trim();
            const tags = $el.find('ul.tags li, span[class*="tag"]').map((i, el) => $(el).text().trim()).get();

            // Get application link
            const link = $el.find('a.title, h2 a, a[class*="title"]').first().attr('href');
            const applicationLink = link ? (link.startsWith('http') ? link : `${this.baseUrl}${link}`) : '';

            if (title && company) {
              jobs.push({
                title,
                company,
                location: location || 'India',
                description: description || `${title} at ${company}`,
                type: category.type || 'full-time',
                salary: salary,
                // Do not guess eligibility for every Naukri listing. BaseScraper
                // extracts only criteria explicitly present in the source snippet.
                eligibility: this.extractEligibility(description),
                skills: tags.map(t => ({ name: t, required: false })),
                applicationLink,
                sourceUrl: url,
                tags: this.extractTags(title, description, tags),
                isVerified: false
              });
            }
          } catch (err) {
            // Skip individual parsing errors
          }
        });

        // Check if there are more pages
        const hasNextPage = $('a.fright, a[data-ga-track*="Pagination"]').last().text().includes('Next');
        if (!hasNextPage) break;

        await this.sleep(this.rateLimit);
      } catch (error) {
        console.error(`Naukri: Error on page ${page}:`, error.message);
        break;
      }
    }

    return jobs;
  }

  extractTags(title, description, tags = []) {
    const allTags = [...tags];
    const text = `${title} ${description}`.toLowerCase();

    if (text.includes('fresher') || text.includes('0 year')) allTags.push('fresher');
    if (text.includes('remote') || text.includes('wfh')) allTags.push('remote');
    if (text.includes('walk-in')) allTags.push('walk-in');
    if (text.includes('urgent')) allTags.push('urgent');

    return [...new Set(allTags)];
  }

  getDefaultCategories() {
    return [
      { query: 'fresher-software-developer', type: 'full-time', label: 'Software Developer' },
      { query: 'fresher-data-analyst', type: 'full-time', label: 'Data Analyst' },
      { query: 'fresher-frontend-developer', type: 'full-time', label: 'Frontend Developer' },
      { query: 'fresher-backend-developer', type: 'full-time', label: 'Backend Developer' },
      { query: 'fresher-java-developer', type: 'full-time', label: 'Java Developer' },
      { query: 'fresher-python-developer', type: 'full-time', label: 'Python Developer' },
      { query: 'internship-software', type: 'internship', label: 'Software Internship' },
      { query: 'internship-data-science', type: 'internship', label: 'Data Science Internship' },
      { query: 'remote-software-developer', type: 'remote', label: 'Remote Developer' }
    ];
  }
}

module.exports = new NaukriScraper();
