/**
 * Google Jobs Scraper
 * Scrapes job listings from Google Jobs search results
 */

const BaseScraper = require('./baseScraper');

class GoogleJobsScraper extends BaseScraper {
  constructor() {
    super('Google Jobs', {
      baseUrl: 'https://www.google.com/search',
      enabled: true,
      priority: 'high',
      supportedTypes: ['full-time', 'internship', 'remote', 'contract'],
      rateLimit: 2000 // Be respectful with rate limiting
    });
  }

  async scrape(options = {}) {
    const { 
      queries = this.getDefaultQueries(),
      location = 'India',
      limit = 50 
    } = options;

    const allJobs = [];
    let totalSuccess = 0;

    for (const query of queries) {
      try {
        const jobs = await this.scrapeQuery(query, location, limit);
        allJobs.push(...jobs);
        totalSuccess += jobs.length;
        
        // Rate limiting between queries
        await this.sleep(this.rateLimit);
      } catch (error) {
        console.error(`Google Jobs: Error scraping "${query}":`, error.message);
      }
    }

    // Save to database
    const saveResults = await this.saveJobs(allJobs);

    return {
      success: totalSuccess,
      newJobs: saveResults.created,
      updatedJobs: saveResults.updated,
      failed: saveResults.errors
    };
  }

  async scrapeQuery(query, location, limit) {
    const jobs = [];

    try {
      // Google Jobs search URL
      const url = `${this.baseUrl}?q=${encodeURIComponent(query + ' jobs ' + location)}&ibp=htl;jobs`;
      
      const response = await this.fetch(url, {
        headers: {
          'Accept-Language': 'en-US,en;q=0.9',
        }
      });

      const $ = this.parseHTML(response.data);

      // Parse Google Jobs results
      // Note: Google's actual DOM structure may vary
      $('div.iFjolb, div.pMhGee, li.iFjolb').each((index, element) => {
        if (index >= limit) return false;

        try {
          const $el = $(element);
          
          const title = $el.find('div.BjJfJf, h3, [role="heading"]').first().text().trim();
          const company = $el.find('div.vNEEBe, div.nJlQNd, [class*="company"]').first().text().trim();
          const location = $el.find('div.Qk80Jf, div[class*="location"]').first().text().trim();
          const description = $el.find('div.HBvzkd, div[class*="description"]').first().text().trim();
          const postedDate = $el.find('div.k9kXgf, span[class*="date"]').first().text().trim();
          
          // Try to get application link
          const linkElement = $el.find('a[href*="apply"], a[href*="careers"], a[data-redirect-url]').first();
          const applicationLink = linkElement.attr('href') || linkElement.attr('data-redirect-url') || '';

          if (title && company) {
            jobs.push({
              title,
              company,
              location: location || 'India',
              description: description || `${title} position at ${company}`,
              shortDescription: description?.substring(0, 200) || '',
              type: this.guessJobType(title, query),
              applicationLink: applicationLink || `https://www.google.com/search?q=${encodeURIComponent(company + ' careers')}`,
              sourceUrl: url,
              isVerified: false,
              tags: this.extractTags(title, description)
            });
          }
        } catch (err) {
          // Skip individual parsing errors
        }
      });

      // Also try JSON-LD structured data
      const jsonLdJobs = this.extractJsonLd($);
      jobs.push(...jsonLdJobs);

    } catch (error) {
      console.error(`Google Jobs: Error fetching "${query}":`, error.message);
    }

    return jobs;
  }

  // Extract JSON-LD structured data
  extractJsonLd($) {
    const jobs = [];

    $('script[type="application/ld+json"]').each((i, el) => {
      try {
        const data = JSON.parse($(el).html());
        
        if (data['@type'] === 'JobPosting' || data['@type']?.includes?.('JobPosting')) {
          jobs.push({
            title: data.title || data.name,
            company: data.hiringOrganization?.name || '',
            location: data.jobLocation?.address?.addressLocality || data.jobLocation?.address?.addressRegion || '',
            description: data.description?.replace(/<[^>]*>/g, '').substring(0, 1000) || '',
            type: data.employmentType?.[0] || 'full-time',
            salary: data.baseSalary?.value ? {
              min: data.baseSalary.value.minValue || data.baseSalary.value,
              max: data.baseSalary.value.maxValue || data.baseSalary.value,
              currency: data.baseSalary.currency || 'INR'
            } : null,
            applicationLink: data.url || data.directApplyUrl || '',
            applicationDeadline: data.validThrough || null,
            isVerified: true,
            tags: data.skills?.split(',').map(s => s.trim()) || []
          });
        }
      } catch (e) {
        // Invalid JSON, skip
      }
    });

    return jobs;
  }

  guessJobType(title, query) {
    const text = `${title} ${query}`.toLowerCase();
    if (text.includes('intern')) return 'internship';
    if (text.includes('remote')) return 'remote';
    if (text.includes('contract') || text.includes('freelance')) return 'contract';
    return 'full-time';
  }

  extractTags(title, description) {
    const tags = [];
    const text = `${title} ${description}`.toLowerCase();
    
    const tagKeywords = [
      'fresher', 'remote', 'hybrid', 'wfh', 'urgent', 'walk-in',
      'campus', 'off-campus', 'government', 'startup', 'mnc'
    ];

    tagKeywords.forEach(keyword => {
      if (text.includes(keyword)) tags.push(keyword);
    });

    return tags;
  }

  getDefaultQueries() {
    // Target the current hiring season; the year is never pinned to a
    // fixed value that would go stale.
    const hiringYear = new Date().getFullYear();
    return [
      `software developer fresher ${hiringYear}`,
      'software engineer campus placement',
      'SDE fresher hiring',
      'data analyst fresher',
      'frontend developer fresher',
      'backend developer fresher',
      'full stack developer fresher',
      'machine learning engineer fresher',
      'internship software development',
      'internship data science',
      'remote developer India',
      'tech startup hiring India',
      `MNC bulk hiring ${hiringYear}`
    ];
  }
}

module.exports = new GoogleJobsScraper();
