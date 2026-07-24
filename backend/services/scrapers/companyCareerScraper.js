/**
 * Company Career Pages Scraper
 * Scrapes directly from major company career pages
 */

const BaseScraper = require('./baseScraper');

class CompanyCareerScraper extends BaseScraper {
  constructor() {
    super('Company Pages', {
      enabled: true,
      priority: 'high',
      supportedTypes: ['full-time', 'internship'],
      rateLimit: 3000
    });
    
    // Major company career page configurations
    this.companies = [
      {
        name: 'Google',
        careersUrl: 'https://careers.google.com/jobs/results/',
        logo: 'https://logo.clearbit.com/google.com',
        parseMethod: 'google'
      },
      {
        name: 'Microsoft',
        careersUrl: 'https://careers.microsoft.com/global/en/search',
        logo: 'https://logo.clearbit.com/microsoft.com',
        parseMethod: 'microsoft'
      },
      {
        name: 'Amazon',
        careersUrl: 'https://www.amazon.jobs/en/search',
        logo: 'https://logo.clearbit.com/amazon.com',
        parseMethod: 'amazon'
      },
      {
        name: 'Meta',
        careersUrl: 'https://www.metacareers.com/jobs',
        logo: 'https://logo.clearbit.com/meta.com',
        parseMethod: 'meta'
      },
      {
        name: 'Apple',
        careersUrl: 'https://jobs.apple.com/en-us/search',
        logo: 'https://logo.clearbit.com/apple.com',
        parseMethod: 'apple'
      },
      {
        name: 'Netflix',
        careersUrl: 'https://jobs.netflix.com/search',
        logo: 'https://logo.clearbit.com/netflix.com',
        parseMethod: 'netflix'
      },
      {
        name: 'Flipkart',
        careersUrl: 'https://www.flipkartcareers.com',
        logo: 'https://logo.clearbit.com/flipkart.com',
        parseMethod: 'flipkart'
      },
      {
        name: 'Swiggy',
        careersUrl: 'https://careers.swiggy.com',
        logo: 'https://logo.clearbit.com/swiggy.com',
        parseMethod: 'swiggy'
      },
      {
        name: 'Zomato',
        careersUrl: 'https://www.zomato.com/careers',
        logo: 'https://logo.clearbit.com/zomato.com',
        parseMethod: 'zomato'
      },
      {
        name: 'Razorpay',
        careersUrl: 'https://razorpay.com/careers',
        logo: 'https://logo.clearbit.com/razorpay.com',
        parseMethod: 'razorpay'
      },
      {
        name: 'PhonePe',
        careersUrl: 'https://www.phonepe.com/careers',
        logo: 'https://logo.clearbit.com/phonepe.com',
        parseMethod: 'phonepe'
      },
      {
        name: 'Paytm',
        careersUrl: 'https://paytm.com/careers',
        logo: 'https://logo.clearbit.com/paytm.com',
        parseMethod: 'paytm'
      },
      {
        name: 'TCS',
        careersUrl: 'https://www.tcs.com/careers',
        logo: 'https://logo.clearbit.com/tcs.com',
        parseMethod: 'tcs'
      },
      {
        name: 'Infosys',
        careersUrl: 'https://www.infosys.com/careers.html',
        logo: 'https://logo.clearbit.com/infosys.com',
        parseMethod: 'infosys'
      },
      {
        name: 'Wipro',
        careersUrl: 'https://careers.wipro.com',
        logo: 'https://logo.clearbit.com/wipro.com',
        parseMethod: 'wipro'
      },
      {
        name: 'Accenture',
        careersUrl: 'https://www.accenture.com/in-en/careers',
        logo: 'https://logo.clearbit.com/accenture.com',
        parseMethod: 'accenture'
      },
      {
        name: 'Cognizant',
        careersUrl: 'https://careers.cognizant.com/global-en',
        logo: 'https://logo.clearbit.com/cognizant.com',
        parseMethod: 'cognizant'
      },
      {
        name: 'HCL Technologies',
        careersUrl: 'https://www.hcltech.com/careers',
        logo: 'https://logo.clearbit.com/hcltech.com',
        parseMethod: 'hcl'
      },
      {
        name: 'Adobe',
        careersUrl: 'https://careers.adobe.com',
        logo: 'https://logo.clearbit.com/adobe.com',
        parseMethod: 'adobe'
      },
      {
        name: 'Salesforce',
        careersUrl: 'https://careers.salesforce.com',
        logo: 'https://logo.clearbit.com/salesforce.com',
        parseMethod: 'salesforce'
      },
      {
        name: 'Uber',
        careersUrl: 'https://www.uber.com/global/en/careers',
        logo: 'https://logo.clearbit.com/uber.com',
        parseMethod: 'uber'
      },
      {
        name: 'Goldman Sachs',
        careersUrl: 'https://goldmansachs.com/careers',
        logo: 'https://logo.clearbit.com/goldmansachs.com',
        parseMethod: 'goldmansachs'
      },
      {
        name: 'Morgan Stanley',
        careersUrl: 'https://morganstanley.tal.net/vdc/lang/en-GB/w/home',
        logo: 'https://logo.clearbit.com/morganstanley.com',
        parseMethod: 'morganstanley'
      },
      {
        name: 'JP Morgan',
        careersUrl: 'https://jpmorgan.fa.oraclecloud.com/hcmUI/CandidateExperience/en/sites/CX_1001/requisitions',
        logo: 'https://logo.clearbit.com/jpmorgan.com',
        parseMethod: 'jpmorgan'
      }
    ];
  }

  async scrape(options = {}) {
    const { 
      companies = 'all',
      limit = 50 
    } = options;

    const allJobs = [];
    const companiesToScrape = companies === 'all' 
      ? this.companies 
      : this.companies.filter(c => companies.includes(c.name));

    for (const company of companiesToScrape) {
      try {
        console.log(`🏢 Scraping ${company.name} careers...`);
        const jobs = await this.scrapeCompany(company, limit);
        allJobs.push(...jobs);
        await this.sleep(this.rateLimit);
      } catch (error) {
        console.error(`Company Pages: Error scraping ${company.name}:`, error.message);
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

  async scrapeCompany(company, limit) {
    const jobs = [];

    try {
      const response = await this.fetch(company.careersUrl, {
        headers: {
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8'
        }
      });

      const $ = this.parseHTML(response.data);

      // Generic job card selectors (work for most career pages)
      const jobSelectors = [
        'div[class*="job"]', 'li[class*="job"]', 'div[class*="position"]',
        'div[class*="opening"]', 'div[class*="listing"]', 'div[class*="role"]',
        'article', 'div.card', 'tr', 'div.result'
      ];

      for (const selector of jobSelectors) {
        $(selector).each((index, element) => {
          if (jobs.length >= limit) return false;

          try {
            const $el = $(element);

            // Try to extract job title
            const title = $el.find('h2, h3, h4, a[class*="title"], span[class*="title"]').first().text().trim();
            
            // Skip if no title or title is too short
            if (!title || title.length < 3) return;

            // Extract other details
            const location = $el.find('[class*="location"], [class*="city"]').first().text().trim();
            const jobType = $el.find('[class*="type"], [class*="category"]').first().text().trim();
            const description = $el.find('[class*="description"], p').first().text().trim();

            // Application link
            const link = $el.find('a').first().attr('href');
            const applicationLink = link 
              ? (link.startsWith('http') ? link : new URL(link, company.careersUrl).href)
              : company.careersUrl;

            jobs.push({
              title,
              company: company.name,
              companyLogo: company.logo,
              location: location || 'India',
              description: description || `${title} at ${company.name}`,
              type: this.normalizeJobType(jobType),
              applicationLink,
              sourceUrl: company.careersUrl,
              tags: [company.name.toLowerCase(), 'company-page'],
              isVerified: true
            });
          } catch (err) {
            // Skip
          }
        });

        // If we found jobs with this selector, break
        if (jobs.length > 0) break;
      }

      // Try JSON-LD structured data
      $('script[type="application/ld+json"]').each((i, el) => {
        try {
          const data = JSON.parse($(el).html());
          const jobPostings = Array.isArray(data) ? data : [data];
          
          for (const item of jobPostings) {
            if (item['@type'] === 'JobPosting' && jobs.length < limit) {
              jobs.push({
                title: item.title || item.name,
                company: company.name,
                companyLogo: company.logo,
                location: item.jobLocation?.address?.addressLocality || 'India',
                description: item.description?.replace(/<[^>]*>/g, '').substring(0, 500) || '',
                type: this.normalizeJobType(item.employmentType),
                salary: item.baseSalary ? {
                  min: item.baseSalary.value?.minValue || 0,
                  max: item.baseSalary.value?.maxValue || 0
                } : null,
                applicationLink: item.url || item.directApplyUrl || company.careersUrl,
                applicationDeadline: item.validThrough || null,
                sourceUrl: company.careersUrl,
                tags: [company.name.toLowerCase(), 'company-page'],
                isVerified: true
              });
            }
          }
        } catch (e) {
          // Invalid JSON
        }
      });

    } catch (error) {
      console.error(`Company Pages: Error fetching ${company.name}:`, error.message);
    }

    return jobs;
  }
}

module.exports = new CompanyCareerScraper();
