/**
 * Internshala Scraper
 * Scrapes internship and job listings from Internshala
 */

const BaseScraper = require('./baseScraper');

class InternshalaScraper extends BaseScraper {
  constructor() {
    super('Internshala', {
      baseUrl: 'https://internshala.com',
      enabled: true,
      priority: 'high',
      supportedTypes: ['internship', 'full-time'],
      rateLimit: 2000
    });
  }

  async scrape(options = {}) {
    const { 
      categories = ['software-development', 'data-science', 'web-development', 'machine-learning'],
      limit = 100 
    } = options;

    const allJobs = [];

    // Scrape internships
    for (const category of categories) {
      try {
        const internships = await this.scrapeCategory(category, 'internship', limit);
        allJobs.push(...internships);
        await this.sleep(this.rateLimit);
      } catch (error) {
        console.error(`Internshala: Error scraping ${category}:`, error.message);
      }
    }

    // Scrape freshers jobs
    try {
      const fresherJobs = await this.scrapeFresherJobs(limit);
      allJobs.push(...fresherJobs);
    } catch (error) {
      console.error('Internshala: Error scraping fresher jobs:', error.message);
    }

    const saveResults = await this.saveJobs(allJobs);

    return {
      success: allJobs.length,
      newJobs: saveResults.created,
      updatedJobs: saveResults.updated,
      failed: saveResults.errors
    };
  }

  async scrapeCategory(category, type, limit) {
    const jobs = [];

    try {
      const url = `${this.baseUrl}/internships/${category}-internship`;
      
      const response = await this.fetch(url);
      const $ = this.parseHTML(response.data);

      // Parse internship cards
      $('div.individual_internship, div.internship_meta, div[id*="individual_internship"]').each((index, element) => {
        if (index >= limit) return false;

        try {
          const $el = $(element);

          const title = $el.find('h3.job-internship-name, h3.heading_4_5, a.job_title').first().text().trim();
          const company = $el.find('p.company_name, h4.company_name, a.link_display_like_text').first().text().trim();
          const location = $el.find('div.location_link, span.location_link, a[href*="location"]').first().text().trim();
          const stipend = $el.find('span.stipend, div.stipend_container').first().text().trim();
          const duration = $el.find('div.other_detail_item_row span').first().text().trim();
          const startDate = $el.find('div.start_immediately_desktop, span.start-date').first().text().trim();
          const postedDate = $el.find('div.other_detail_item span, span.posted_by').last().text().trim();
          
          // Skills
          const skills = $el.find('span.round_tabs, span.skill_tag').map((i, el) => $(el).text().trim()).get();

          // Application link
          const link = $el.find('a.job-internship-name, a.view_detail_button, a[href*="internship/detail"]').first().attr('href');
          const applicationLink = link ? (link.startsWith('http') ? link : `${this.baseUrl}${link}`) : '';

          // Company logo
          const logo = $el.find('img.company_logo, img[src*="logo"]').first().attr('src') || '';

          if (title && company) {
            jobs.push({
              title,
              company,
              companyLogo: logo,
              location: location || 'Work from Home',
              description: `${title} at ${company}. Duration: ${duration}. Stipend: ${stipend}`,
              type: type,
              salary: this.parseStipend(stipend),
              isRemote: location.toLowerCase().includes('remote') || location.toLowerCase().includes('work from home'),
              skills: skills.map(s => ({ name: s, required: false })),
              applicationLink,
              sourceUrl: url,
              tags: ['internshala', 'internship', ...skills.slice(0, 3)],
              isVerified: true
            });
          }
        } catch (err) {
          // Skip individual parsing errors
        }
      });

    } catch (error) {
      console.error(`Internshala: Error fetching ${category}:`, error.message);
    }

    return jobs;
  }

  async scrapeFresherJobs(limit) {
    const jobs = [];

    try {
      const url = `${this.baseUrl}/fresher-jobs`;
      
      const response = await this.fetch(url);
      const $ = this.parseHTML(response.data);

      $('div.individual_internship, div.job_card').each((index, element) => {
        if (index >= limit) return false;

        try {
          const $el = $(element);

          const title = $el.find('h3.job-internship-name, h3.heading_4_5').first().text().trim();
          const company = $el.find('p.company_name, h4.company_name').first().text().trim();
          const location = $el.find('div.location_link, span.location_link').first().text().trim();
          const salary = $el.find('span.stipend, div.salary').first().text().trim();
          
          const link = $el.find('a.job-internship-name, a[href*="job/detail"]').first().attr('href');
          const applicationLink = link ? (link.startsWith('http') ? link : `${this.baseUrl}${link}`) : '';

          if (title && company) {
            jobs.push({
              title,
              company,
              location: location || 'India',
              description: `${title} at ${company} - Fresher position`,
              type: 'full-time',
              salary: salary,
              applicationLink,
              sourceUrl: url,
              tags: ['internshala', 'fresher'],
              isVerified: true
            });
          }
        } catch (err) {
          // Skip
        }
      });

    } catch (error) {
      console.error('Internshala: Error fetching fresher jobs:', error.message);
    }

    return jobs;
  }

  parseStipend(stipend) {
    if (!stipend) return { min: 0, max: 0, currency: 'INR', period: 'monthly' };
    
    const numbers = stipend.match(/\d+/g);
    if (numbers && numbers.length > 0) {
      const amount = parseInt(numbers[0]);
      return {
        min: amount,
        max: numbers.length > 1 ? parseInt(numbers[1]) : amount,
        currency: stipend.includes('₹') ? 'INR' : 'USD',
        period: 'monthly'
      };
    }
    
    return { min: 0, max: 0, currency: 'INR', period: 'monthly' };
  }
}

module.exports = new InternshalaScraper();
