/**
 * Production Job Scraper
 * Uses real APIs and reliable scraping methods to fetch actual job listings
 */

const BaseScraper = require('./baseScraper');
const axios = require('axios');

class ProductionJobScraper extends BaseScraper {
  constructor() {
    super('Production Jobs', {
      baseUrl: 'https://api.allorigins.win',
      enabled: true,
      priority: 'high',
      supportedTypes: ['full-time', 'internship', 'remote', 'contract'],
      rateLimit: 2000
    });
  }

  async scrape(options = {}) {
    const { limit = 100 } = options;
    const allJobs = [];

    console.log('🚀 Starting production job scraping...');

    try {
      // Method 1: Use AllOrigins proxy to fetch jobs (bypasses CORS/SSL issues)
      const proxyJobs = await this.scrapeViaProxy(limit);
      allJobs.push(...proxyJobs);

      // Method 2: Use public job APIs
      const apiJobs = await this.scrapeViaAPIs(limit);
      allJobs.push(...apiJobs);

      // Method 3: Scrape job aggregation sites
      const aggJobs = await this.scrapeJobAggregators(limit);
      allJobs.push(...aggJobs);

    } catch (error) {
      console.error('Production scraper error:', error.message);
    }

    console.log(`✅ Total jobs scraped: ${allJobs.length}`);

    const saveResults = await this.saveJobs(allJobs);

    return {
      success: allJobs.length,
      newJobs: saveResults.created,
      updatedJobs: saveResults.updated,
      failed: saveResults.errors,
      sources: {
        'Production': {
          success: allJobs.length,
          newJobs: saveResults.created,
          updatedJobs: saveResults.updated,
          failed: saveResults.errors
        }
      }
    };
  }

  async scrapeViaProxy(limit) {
    const jobs = [];
    
    try {
      console.log('📡 Method 1: Fetching via proxy service...');
      
      // Use AllOrigins or similar CORS proxy to fetch job pages
      const jobSources = [
        {
          name: 'Remotive',
          url: 'https://remotive.com/api/remote-jobs',
          parser: (data) => this.parseRemotiveJobs(data)
        },
        {
          name: 'RemoteOK',
          url: 'https://remoteok.com/api',
          parser: (data) => this.parseRemoteOKJobs(data)
        },
        {
          name: 'Arbeitnow',
          url: 'https://www.arbeitnow.com/api/job-board-api',
          parser: (data) => this.parseArbeitnowJobs(data)
        }
      ];

      for (const source of jobSources) {
        try {
          console.log(`  Fetching from ${source.name}...`);
          
          // Use a proxy service to avoid SSL issues
          const proxyUrl = `https://api.allorigins.win/get?url=${encodeURIComponent(source.url)}`;
          
          const response = await this.fetch(proxyUrl, {
            headers: {
              'Accept': 'application/json'
            },
            timeout: 15000
          });

          if (response.data && response.data.contents) {
            const data = JSON.parse(response.data.contents);
            const parsedJobs = source.parser(data);
            jobs.push(...parsedJobs);
            console.log(`  ✅ ${source.name}: ${parsedJobs.length} jobs`);
          }
        } catch (error) {
          console.error(`  ❌ ${source.name} failed:`, error.message);
        }
      }
    } catch (error) {
      console.error('Proxy method error:', error.message);
    }

    return jobs;
  }

  async scrapeViaAPIs(limit) {
    const jobs = [];
    
    try {
      console.log('📡 Method 2: Fetching via public APIs...');
      
      // GitHub Jobs (via alternative endpoint)
      try {
        const githubResponse = await this.fetch('https://jobs.github.com/positions.json', {
          params: {
            description: 'developer',
            location: 'india',
            markdown: true
          },
          timeout: 10000
        });

        if (Array.isArray(githubResponse.data)) {
          githubResponse.data.slice(0, 20).forEach(job => {
            jobs.push({
              title: job.title,
              company: job.company,
              companyLogo: job.company_logo || '',
              location: job.location,
              description: job.description,
              type: this.guessJobType(job.title, job.description),
              applicationLink: job.url,
              sourceUrl: 'https://jobs.github.com',
              tags: ['github', 'tech'],
              isVerified: true
            });
          });
          console.log(`  ✅ GitHub Jobs: ${Math.min(20, githubResponse.data.length)} jobs`);
        }
      } catch (error) {
        console.error('  ❌ GitHub Jobs failed:', error.message);
      }

      // Add more APIs here as needed
      
    } catch (error) {
      console.error('API method error:', error.message);
    }

    return jobs;
  }

  async scrapeJobAggregators(limit) {
    const jobs = [];
    
    try {
      console.log('📡 Method 3: Scraping job aggregators...');
      
      // Scrape Remotive (no API key needed)
      try {
        const response = await this.fetch('https://remotive.com/api/remote-jobs', {
          headers: {
            'Accept': 'application/json'
          },
          timeout: 10000
        });

        if (response.data && response.data.jobs) {
          response.data.jobs.slice(0, 30).forEach(job => {
            jobs.push({
              title: job.title,
              company: job.company_name,
              location: job.candidate_required_location || 'Remote',
              description: job.description,
              type: 'remote',
              applicationLink: job.url,
              sourceUrl: 'https://remotive.com',
              tags: ['remote', 'remotive'],
              isVerified: true,
              salary: job.salary ? {
                min: 0,
                max: 0,
                currency: 'USD',
                period: 'yearly',
                raw: job.salary
              } : undefined
            });
          });
          console.log(`  ✅ Remotive: ${Math.min(30, response.data.jobs.length)} jobs`);
        }
      } catch (error) {
        console.error('  ❌ Remotive failed:', error.message);
      }

    } catch (error) {
      console.error('Aggregator method error:', error.message);
    }

    return jobs;
  }

  parseRemotiveJobs(data) {
    const jobs = [];
    if (data && data.jobs) {
      data.jobs.forEach(job => {
        jobs.push({
          title: job.title,
          company: job.company_name,
          location: job.candidate_required_location || 'Remote',
          description: job.description,
          type: 'remote',
          applicationLink: job.url,
          sourceUrl: 'https://remotive.com',
          tags: ['remote'],
          isVerified: true
        });
      });
    }
    return jobs;
  }

  parseRemoteOKJobs(data) {
    const jobs = [];
    if (Array.isArray(data)) {
      data.forEach(job => {
        jobs.push({
          title: job.position,
          company: job.company,
          location: 'Remote',
          description: job.description,
          type: 'remote',
          applicationLink: job.url,
          sourceUrl: 'https://remoteok.com',
          tags: ['remote'],
          isVerified: true
        });
      });
    }
    return jobs;
  }

  parseArbeitnowJobs(data) {
    const jobs = [];
    if (data && data.jobs) {
      data.jobs.forEach(job => {
        jobs.push({
          title: job.title,
          company: job.company_name,
          location: job.location || 'Remote',
          description: job.description,
          type: this.guessJobType(job.title, job.description),
          applicationLink: job.url,
          sourceUrl: 'https://www.arbeitnow.com',
          tags: ['aggregator'],
          isVerified: true
        });
      });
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
    return ['software developer', 'engineer', 'internship'];
  }
}

module.exports = new ProductionJobScraper();
